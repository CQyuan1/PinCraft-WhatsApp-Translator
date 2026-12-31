import SwiftUI
import Foundation
import Security
import CryptoKit

enum PhoneEngine: String, CaseIterable, Identifiable {
    case apple, deepl, google, baidu, doubao
    var id: String { rawValue }
    var title: String {
        switch self {
        case .apple: return "Apple 本地翻译"
        case .deepl: return "DeepL API Free"
        case .google: return "Google Cloud Translation"
        case .baidu: return "百度通用翻译"
        case .doubao: return "豆包 Seed-X 机器翻译"
        }
    }
    var limit: Int {
        switch self { case .apple: return 0; case .deepl: return 450000; case .google: return 400000; case .baidu: return 45000; case .doubao: return 10000 }
    }
}
struct ProviderCredential: Codable {
    let key: String
    let appid: String
}
enum ProviderError: Error { case invalid, unconfigured, limit, response }

enum ProviderVault {
    private static let service = "com.pincraft.phone.translation"
    private static func query(_ engine: PhoneEngine) -> [String: Any] {
        [kSecClass as String:kSecClassGenericPassword, kSecAttrService as String:service, kSecAttrAccount as String:engine.rawValue]
    }
    static func read(_ engine: PhoneEngine) -> ProviderCredential? {
        var q = query(engine); q[kSecReturnData as String] = true; q[kSecMatchLimit as String] = kSecMatchLimitOne
        var item: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &item) == errSecSuccess, let data = item as? Data else { return nil }
        return try? JSONDecoder().decode(ProviderCredential.self, from: data)
    }
    static func write(_ engine: PhoneEngine, _ credential: ProviderCredential) throws {
        let data = try JSONEncoder().encode(credential)
        let q = query(engine)
        let status = SecItemUpdate(q as CFDictionary, [kSecValueData as String:data] as CFDictionary)
        if status == errSecItemNotFound {
            var item = q; item[kSecValueData as String] = data; item[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
            guard SecItemAdd(item as CFDictionary,nil) == errSecSuccess else { throw ProviderError.invalid }
        } else if status != errSecSuccess { throw ProviderError.invalid }
    }
    static func remove(_ engine: PhoneEngine) throws {
        let status = SecItemDelete(query(engine) as CFDictionary)
        guard status == errSecSuccess || status == errSecItemNotFound else { throw ProviderError.invalid }
    }
}

@MainActor final class EngineStore: ObservableObject {
    // Every app session starts offline. Online mode requires a fresh explicit choice/consent.
    @Published private(set) var current: PhoneEngine = .apple
    private(set) var revision = 0
    func activate(_ engine: PhoneEngine, consent: Bool) throws {
        guard engine == .apple || (consent && ProviderVault.read(engine) != nil) else { throw ProviderError.unconfigured }
        if current != engine { current = engine; revision += 1 }
    }
    func remove(_ engine: PhoneEngine) throws {
        if current == engine { try activate(.apple, consent: false) }
        try ProviderVault.remove(engine)
    }
}
struct EngineSettings: View {
    @ObservedObject var store: EngineStore
    @Environment(\.dismiss) private var dismiss
    @State private var choice: PhoneEngine = .apple
    @State private var key = ""
    @State private var appid = ""
    @State private var consent = false
    @State private var note = ""
    var body: some View {
        NavigationStack {
            Form {
                Section("当前引擎：\(store.current.title)") {
                    Picker("选择翻译引擎", selection: $choice) {
                        ForEach(PhoneEngine.allCases) { e in Text(e.title).tag(e) }
                    }
                    if choice != .apple {
                        Text(ProviderVault.read(choice) == nil ? "尚未配置" : "已保存密钥（不显示）")
                        SecureField("API Key（留空使用已保存密钥）", text: $key).textInputAutocapitalization(.never).autocorrectionDisabled()
                        if choice == .baidu { TextField("百度 APP ID（新配置时填写）",text:$appid).keyboardType(.numberPad) }
                        Toggle("允许将待翻译消息发送给此服务；可能产生费用",isOn:$consent)
                        Button("移除本机密钥",role:.destructive) { do { try store.remove(choice); note = "已移除"; key = ""; appid = ""; consent = false } catch { note = "移除失败" } }
                        Text("仅使用官方 HTTPS 固定地址，不上传联系人、账号或聊天记录。自动翻译开启后，待翻译的消息文字也会发送给所选服务。按本机计数限制调用；不保证服务免费。").font(.footnote)
                    }
                    Button(choice == .apple ? "使用本地翻译" : "保存并启用") {
                        do {
                            if choice != .apple {
                                guard consent else { note = "请先确认传输及计费风险"; return }
                                let k=key.trimmingCharacters(in:.whitespacesAndNewlines)
                                if !k.isEmpty {
                                    guard k.count <= 2048, !k.contains(where: { $0.isWhitespace }),
                                          choice != .baidu || (!appid.isEmpty && appid.count <= 64 && appid.allSatisfy({ $0.isASCII && $0.isNumber }))
                                    else { note = "密钥或 APP ID 格式不正确"; return }
                                    try ProviderVault.write(choice, ProviderCredential(key:k,appid:appid))
                                    key=""; appid=""
                                }
                            }
                            try store.activate(choice,consent:consent); dismiss()
                        } catch { note = "未启用，请检查配置；不会自动切换到在线服务" }
                    }
                    Text(note).font(.footnote)
                }
            }
            .navigationTitle("翻译引擎设置")
            .toolbar { ToolbarItem(placement:.cancellationAction){ Button("关闭"){ dismiss() } } }
            .onAppear { choice=store.current }
            .onChange(of:choice) { _,_ in key=""; appid=""; consent=false; note="" }
        }
    }
}
final class NoProviderRedirect: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) { completionHandler(nil) }
}
@MainActor final class OnlineTranslation {
    private let session: URLSession
    private var baiduLast = Date.distantPast
    init() {
        let config = URLSessionConfiguration.ephemeral
        config.urlCache=nil; config.httpCookieStorage=nil; config.urlCredentialStorage=nil
        config.timeoutIntervalForRequest=18; config.timeoutIntervalForResource=20
        session=URLSession(configuration:config,delegate:NoProviderRedirect(),delegateQueue:nil)
    }
    private static let baidu = ["zh-Hans":"zh","en":"en","ar":"ara","es":"spa","fr":"fra","pt":"pt","hi":"hi","id":"id","de":"de","ja":"jp","ko":"kor","ru":"ru","it":"it","tr":"tr","vi":"vie","th":"th","pl":"pl"]
    private static func code(_ language:String) -> String { language == "zh-Hans" ? "zh" : language }
    private func reserve(_ p:PhoneEngine, count:Int) throws {
        let month = Calendar.current.dateComponents([.year,.month],from:Date())
        let period = p == .doubao ? "trial" : "\(month.year ?? 0)-\(month.month ?? 0)"
        let id="provider-count-\(p.rawValue)-\(period)"
        let used=UserDefaults.standard.integer(forKey:id)
        guard used <= p.limit-count else { throw ProviderError.limit }
        UserDefaults.standard.set(used+count,forKey:id)
    }
    static func normalized(_ s:String) -> String {
        let lower=s.lowercased()
        let token=lower.split(separator:"-").first.map(String.init) ?? lower
        let map=["zh":"zh-Hans","ara":"ar","spa":"es","fra":"fr","jp":"ja","kor":"ko","vie":"vi"]
        return map[token] ?? token
    }
    private static func form(_ fields:[String:String]) -> Data {
        let allowed=CharacterSet.alphanumerics.union(CharacterSet(charactersIn:"-._~"))
        let parts=fields.sorted(by:{$0.key<$1.key}).map { pair in
            "\(pair.key)=\(pair.value.addingPercentEncoding(withAllowedCharacters:allowed) ?? "")"
        }
        return Data(parts.joined(separator:"&").utf8)
    }
    func translate(_ p:PhoneEngine,text:String,source:String,target:String,stillSelected:()->Bool) async throws -> (String,String) {
        guard p != .apple, let credential=ProviderVault.read(p), stillSelected() else { throw ProviderError.unconfigured }
        if source == target { return (text,source) }
        if p == .baidu && text.count>1000 || p == .doubao && text.count>500 { throw ProviderError.limit }
        if p == .baidu {
            let delay=max(0,1.05-Date().timeIntervalSince(baiduLast))
            if delay>0 { try await Task.sleep(nanoseconds:UInt64(delay*1e9)) }
            guard stillSelected() else { throw ProviderError.unconfigured }
            baiduLast=Date()
        }
        let request=try Self.makeRequest(p,text:text,source:source,target:target,credential:credential)
        guard stillSelected() else { throw ProviderError.unconfigured }
        try reserve(p,count:text.unicodeScalars.count)
        let (data,response)=try await session.data(for:request)
        guard stillSelected(), let http=response as? HTTPURLResponse, (200..<300).contains(http.statusCode),
              let json=try JSONSerialization.jsonObject(with:data) as? [String:Any]
        else { throw ProviderError.response }
        return try Self.parse(p,json:json,source:source)
    }
    static func makeRequest(_ p:PhoneEngine,text:String,source:String,target:String,credential:ProviderCredential,saltValue:String=String(UInt64.random(in:0..<1_000_000_000_000))) throws -> URLRequest {
        var request:URLRequest
        var payload:[String:Any]=[:]
        switch p {
        case .apple: throw ProviderError.invalid
        case .deepl:
            request=URLRequest(url:URL(string:"https://api-free.deepl.com/v2/translate")!)
            request.setValue("DeepL-Auth-Key "+credential.key,forHTTPHeaderField:"Authorization")
            payload=["text":[text],"target_lang":["zh-Hans":"ZH-HANS","en":"EN-US","pt":"PT-PT"][target] ?? target.uppercased(),"source_lang":code(source).uppercased()]
        case .google:
            request=URLRequest(url:URL(string:"https://translation.googleapis.com/language/translate/v2")!)
            request.setValue(credential.key,forHTTPHeaderField:"X-Goog-Api-Key")
            payload=["q":text,"target":code(target),"source":code(source),"format":"text","model":"nmt"]
        case .baidu:
            request=URLRequest(url:URL(string:"https://fanyi-api.baidu.com/api/trans/vip/translate")!)
            let salt=saltValue
            let digest=Insecure.MD5.hash(data:Data((credential.appid+text+salt+credential.key).utf8)).map{String(format:"%02x",$0)}.joined()
            request.httpBody=form(["q":text,"from":baidu[source] ?? "auto","to":baidu[target] ?? code(target),"appid":credential.appid,"salt":salt,"sign":digest])
            request.setValue("application/x-www-form-urlencoded",forHTTPHeaderField:"Content-Type")
        case .doubao:
            request=URLRequest(url:URL(string:"https://openspeech.bytedance.com/api/v3/machine_translation/matx_translate")!)
            request.setValue(credential.key,forHTTPHeaderField:"X-Api-Key")
            request.setValue("volc.speech.mt",forHTTPHeaderField:"X-Api-Resource-Id")
            request.setValue(UUID().uuidString,forHTTPHeaderField:"X-Api-Request-Id")
            payload=["text_list":[text],"target_language":code(target),"source_language":code(source)]
        }
        request.httpMethod="POST"
        if p != .baidu {
            request.setValue("application/json",forHTTPHeaderField:"Content-Type")
            request.httpBody=try JSONSerialization.data(withJSONObject:payload)
        }
        return request
    }
    static func parse(_ p:PhoneEngine,json:[String:Any],source:String) throws -> (String,String) {
        var result:String?; var detected=source
        switch p {
        case .deepl:
            if let item=(json["translations"] as? [[String:Any]])?.first { result=item["text"] as? String; detected=Self.normalized(item["detected_source_language"] as? String ?? source) }
        case .google:
            if let item=((json["data"] as? [String:Any])?["translations"] as? [[String:Any]])?.first { result=item["translatedText"] as? String; detected=Self.normalized(item["detectedSourceLanguage"] as? String ?? source) }
        case .baidu:
            if json["error_code"] == nil, let entries=json["trans_result"] as? [[String:String]] { result=entries.compactMap{$0["dst"]}.joined(separator:"\n"); detected=Self.normalized(json["from"] as? String ?? source) }
        case .doubao:
            if json["code"] as? Int == 20000000, let item=((json["data"] as? [String:Any])?["translation_list"] as? [[String:Any]])?.first { result=item["translation"] as? String; detected=Self.normalized(item["source_language"] as? String ?? source) }
        case .apple: break
        }
        guard let result=result, !result.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty else { throw ProviderError.response }
        return (result,detected)
    }
}
