import SwiftUI
import WebKit
import Translation
import NaturalLanguage

@main struct PinCraftPhoneApp: App {
    var body: some Scene { WindowGroup { RootView() } }
}

private let languages = ["zh-Hans":"简体中文","en":"英语","ar":"阿拉伯语","es":"西语","fr":"法语","pt":"葡语","de":"德语","ja":"日语","ko":"韩语","ru":"俄语","it":"意语","tr":"土耳其语","hi":"印地语","id":"印尼语","vi":"越南语","th":"泰语","pl":"波兰语"]
private let world = WKContentWorld.world(name: "PinCraftLocal")

struct RootView: View {
    @State private var linkedView = false
    @State private var showLanguages = false
    @State private var showEngine = false
    @StateObject private var engines = EngineStore()
    var body: some View {
        VStack(spacing: 0) {
            HStack {
                Text("PinCraft").font(.headline).foregroundStyle(.green)
                Text("独立关联设备 · "+engines.current.title).font(.caption2)
                Spacer()
                Button("引擎") { showEngine = true }.font(.caption)
                Button("下载语言") { showLanguages = true }.font(.caption)
            }.padding(.horizontal, 12).padding(.vertical, 5)
            Divider()
            if linkedView { WhatsAppView(engines:engines, engineSettings:{ showEngine = true }) }
            else {
                ScrollView {
                    VStack(alignment: .leading, spacing: 18) {
                        Text("用现有账号聊天").font(.title2.bold())
                        Text("这是独立关联设备原型，不是 WhatsApp 官方 App。使用 WhatsApp Web 官方页面；只有你主动关联设备后才能收发。")
                        Text("翻译在 iPhone 上运行，无需电脑或第三方翻译账号。先下载所需语言。")
                        Text("真机登录、收发、键盘布局与锁屏提醒尚未验收。建议仅用测试账号，暂勿连接正式客户账号。")
                            .font(.footnote)
                        Button("打开官方关联设备页面") { linkedView = true }
                            .buttonStyle(.borderedProminent).tint(.green)
                    }.padding(24)
                }
            }
        }.sheet(isPresented: $showLanguages) { PrepareLanguages() }
          .sheet(isPresented: $showEngine) { EngineSettings(store:engines) }
    }
}

struct PrepareLanguages: View {
    @State private var source = "en"
    @State private var target = "zh-Hans"
    @State private var configuration: TranslationSession.Configuration?
    @State private var status = "选择语言后点击准备。下载由系统管理。"
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        NavigationStack {
            Form {
                Picker("原文语言", selection: $source) { options }
                Picker("目标语言", selection: $target) { options }
                Button("准备语言") {
                    guard source != target else { status = "请选择不同语言"; return }
                    status = "正在准备…"
                    let next = TranslationSession.Configuration(source: Locale.Language(identifier: source), target: Locale.Language(identifier: target))
                    if configuration?.source == next.source && configuration?.target == next.target {
                        configuration?.invalidate()
                    } else { configuration = next }
                }
                Text(status).font(.footnote)
                Text("语言组合以系统实际支持为准。不支持或未下载时，聊天栏会明确提示，保持原文不变。")
            }.navigationTitle("离线翻译")
                .toolbar { ToolbarItem(placement: .confirmationAction) { Button("完成") { dismiss() } } }
                .translationTask(configuration) { session in
                    do { try await session.prepareTranslation(); status = "语言已准备，可以返回聊天。"}
                    catch { status = "无法准备此组合，请检查系统支持和网络后重试。" }
                }
        }
    }
    private var options: some View {
        ForEach(languages.keys.sorted(), id: \.self) { code in Text(languages[code] ?? code).tag(code) }
    }
}

struct WhatsAppView: UIViewRepresentable {
    @ObservedObject var engines: EngineStore
    var engineSettings: () -> Void
    func makeCoordinator() -> Bridge { Bridge(engines:engines, engineSettings:engineSettings) }
    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        configuration.defaultWebpagePreferences.preferredContentMode = .desktop
        let controller = configuration.userContentController
        controller.addScriptMessageHandler(context.coordinator, contentWorld: world, name: "pincraftTranslate")
        controller.addScriptMessageHandler(context.coordinator, contentWorld: world, name: "pincraftPrefs")
        controller.addScriptMessageHandler(context.coordinator, contentWorld: world, name: "pincraftEngineSettings")
        let prefs = UserDefaults.standard.dictionary(forKey: "PinCraftPrefs") ?? [:]
        let prefData = (try? JSONSerialization.data(withJSONObject: prefs)) ?? Data("{}".utf8)
        let prefJSON = String(decoding: prefData, as: UTF8.self)
        let engineTitle = engines.current.title
        let ratesURL = Bundle.main.url(forResource:"fx-reference",withExtension:"json")
        let rates = ratesURL.flatMap{try? String(contentsOf:$0,encoding:.utf8)} ?? "{}"
        if let url = Bundle.main.url(forResource: "mobile", withExtension: "js"),
           let code = try? String(contentsOf: url, encoding: .utf8),
           let regionsURL = Bundle.main.url(forResource: "regions", withExtension: "json"),
           let regions = try? String(contentsOf: regionsURL, encoding: .utf8) {
            controller.addUserScript(WKUserScript(source: "globalThis.__pcPrefs = " + prefJSON + ";\n globalThis.__pcEngineTitle = "+String(reflecting:engineTitle)+";\n globalThis.__pcFX = "+rates+";\n globalThis.__pcRegions = " + regions + ";\n" + code, injectionTime: .atDocumentEnd, forMainFrameOnly: true, in: world))
        }
        let view = WKWebView(frame: .zero, configuration: configuration)
        view.navigationDelegate = context.coordinator
        view.allowsBackForwardNavigationGestures = false
        view.load(URLRequest(url: URL(string:"https://web.whatsapp.com/")!))
        return view
    }
    func updateUIView(_ uiView: WKWebView, context: Context) {
        if context.coordinator.lastRevision != engines.revision {
            context.coordinator.lastRevision = engines.revision
            let title = engines.current.title
            uiView.callAsyncJavaScript("globalThis.__pcEngineChanged?.(title)", arguments:["title":title], in:nil, contentWorld:world, completionHandler:nil)
        }
    }
    static func dismantleUIView(_ uiView: WKWebView, coordinator: Bridge) {
        uiView.configuration.userContentController.removeScriptMessageHandler(forName: "pincraftTranslate", contentWorld: world)
        uiView.configuration.userContentController.removeScriptMessageHandler(forName: "pincraftPrefs", contentWorld: world)
        uiView.configuration.userContentController.removeScriptMessageHandler(forName:"pincraftEngineSettings",contentWorld:world)
    }
}

@MainActor final class Bridge: NSObject, WKNavigationDelegate, WKScriptMessageHandlerWithReply {
    private var active = 0
    private let engines: EngineStore
    private let engineSettings: () -> Void
    private let online=OnlineTranslation()
    var lastRevision = 0
    private var activeOnline = false
    init(engines:EngineStore, engineSettings:@escaping ()->Void) { self.engines=engines;self.engineSettings=engineSettings }
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let u = navigationAction.request.url,
              u.scheme == "https", u.host == "web.whatsapp.com",
              navigationAction.targetFrame?.isMainFrame == true
        else { decisionHandler(.cancel); return }
        decisionHandler(.allow)
    }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        let origin = message.frameInfo.securityOrigin
        if message.name == "pincraftEngineSettings" {
            guard message.frameInfo.isMainFrame,origin.protocol=="https",origin.host=="web.whatsapp.com" else { replyHandler(nil,"无效来源");return }
            engineSettings();replyHandler(engines.current.title,nil);return
        }
        if message.name == "pincraftPrefs" {
            guard message.frameInfo.isMainFrame, origin.protocol == "https", origin.host == "web.whatsapp.com",
                  let body = message.body as? [String: Any], let incoming = body["incoming"] as? Bool, let outgoing = body["outgoing"] as? Bool,
                  let phrases = body["phrases"] as? [String], phrases.count <= 30, phrases.allSatisfy({ $0.count <= 500 })
            else { replyHandler(nil, "无效设置"); return }
            UserDefaults.standard.set(["incoming": incoming, "outgoing": outgoing, "phrases": phrases], forKey: "PinCraftPrefs")
            replyHandler(true, nil); return
        }
        guard message.frameInfo.isMainFrame, origin.protocol == "https", origin.host == "web.whatsapp.com",
              let body = message.body as? [String: Any], let text = body["text"] as? String,
              !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty, text.count <= 2000,
              let requested = body["source"] as? String, let target = body["target"] as? String,
              languages[target] != nil, requested == "auto" || languages[requested] != nil,
              active < 3 else { replyHandler(nil, "无效请求或翻译繁忙"); return }
        let provider = engines.current, revision = engines.revision
        guard provider == .apple || !activeOnline else { replyHandler(nil,"在线翻译繁忙，稍后重试"); return }
        if provider != .apple { activeOnline=true }
        active += 1
        Task { @MainActor in
            defer { active -= 1; if provider != .apple { activeOnline=false } }
            guard revision==engines.revision else {replyHandler(nil,"引擎已改变");return}
            let recognizer = NLLanguageRecognizer()
            recognizer.processString(text)
            let detected = recognizer.dominantLanguage?.rawValue ?? ""
            let source = requested == "auto" ? (detected == "zh" || detected == "zh-Hant" ? "zh-Hans" : detected) : requested
            guard languages[source] != nil else { replyHandler(nil, "语种不确定或未支持，请手动选择"); return }
            if source == target { replyHandler(["translation": text, "source": source], nil); return }
            do {
                if provider != .apple {
                    let (result,language)=try await online.translate(provider,text:text,source:source,target:target,stillSelected:{ revision==self.engines.revision })
                    replyHandler(["translation":result,"source":language],nil);return
                }
                let session = TranslationSession(installedSource: Locale.Language(identifier: source), target: Locale.Language(identifier: target))
                let result = try await session.translate(text)
                replyHandler(["translation": result.targetText, "source": source], nil)
            } catch { replyHandler(nil,provider == .apple ? "离线语言未准备或该组合不支持，请用顶部下载语言按钮" : "在线翻译未完成，请检查授权、额度和网络；不会自动换引擎") }
        }
    }
}
