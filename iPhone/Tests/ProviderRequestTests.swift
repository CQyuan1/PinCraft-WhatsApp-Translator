import XCTest
@testable import PinCraftPhone

@MainActor final class ProviderRequestTests: XCTestCase {
    private let fake = ProviderCredential(key:"TEST-ONLY-NOT-A-REAL-KEY",appid:"12345")
    func testDeepLRequestAndResponse() throws {
        let req=try OnlineTranslation.makeRequest(.deepl,text:"Hello",source:"en",target:"zh-Hans",credential:fake)
        XCTAssertEqual(req.url?.absoluteString,"https://api-free.deepl.com/v2/translate")
        XCTAssertEqual(req.value(forHTTPHeaderField:"Authorization"),"DeepL-Auth-Key "+fake.key)
        let body=try XCTUnwrap(JSONSerialization.jsonObject(with:XCTUnwrap(req.httpBody)) as? [String:Any])
        XCTAssertEqual(body["target_lang"] as? String,"ZH-HANS")
        XCTAssertEqual(try OnlineTranslation.parse(.deepl,json:["translations":[["text":"你好","detected_source_language":"EN"]]],source:"en").0,"你好")
    }
    func testGoogleRequestAndResponse() throws {
        let req=try OnlineTranslation.makeRequest(.google,text:"Hello",source:"en",target:"zh-Hans",credential:fake)
        XCTAssertEqual(req.url?.absoluteString,"https://translation.googleapis.com/language/translate/v2")
        XCTAssertEqual(req.value(forHTTPHeaderField:"X-Goog-Api-Key"),fake.key)
        let body=try XCTUnwrap(JSONSerialization.jsonObject(with:XCTUnwrap(req.httpBody)) as? [String:Any])
        XCTAssertEqual(body["target"] as? String,"zh")
        XCTAssertEqual(try OnlineTranslation.parse(.google,json:["data":["translations":[["translatedText":"你好"]]]],source:"en").0,"你好")
    }
    func testBaiduRequestAndResponse() throws {
        let req=try OnlineTranslation.makeRequest(.baidu,text:"Hello",source:"en",target:"zh-Hans",credential:fake,saltValue:"999")
        XCTAssertEqual(req.url?.absoluteString,"https://fanyi-api.baidu.com/api/trans/vip/translate")
        XCTAssertEqual(req.value(forHTTPHeaderField:"Content-Type"),"application/x-www-form-urlencoded")
        let form=String(decoding:try XCTUnwrap(req.httpBody),as:UTF8.self)
        XCTAssertTrue(form.contains("appid=12345")&&form.contains("salt=999")&&form.contains("sign="))
        XCTAssertFalse(form.contains(fake.key))
        XCTAssertEqual(try OnlineTranslation.parse(.baidu,json:["from":"en","trans_result":[["dst":"你好"]]],source:"en").0,"你好")
    }
    func testDoubaoRequestAndResponse() throws {
        let req=try OnlineTranslation.makeRequest(.doubao,text:"Hello",source:"en",target:"zh-Hans",credential:fake)
        XCTAssertEqual(req.url?.absoluteString,"https://openspeech.bytedance.com/api/v3/machine_translation/matx_translate")
        XCTAssertEqual(req.value(forHTTPHeaderField:"X-Api-Key"),fake.key)
        XCTAssertEqual(req.value(forHTTPHeaderField:"X-Api-Resource-Id"),"volc.speech.mt")
        XCTAssertEqual(try OnlineTranslation.parse(.doubao,json:["code":20000000,"data":["translation_list":[["translation":"你好","source_language":"en"]]]],source:"en").0,"你好")
    }
    func testErrorsNeverProduceFakeTranslation() throws {
        for p in [PhoneEngine.deepl,.google,.baidu,.doubao] {
            XCTAssertThrowsError(try OnlineTranslation.parse(p,json:[:],source:"en"))
        }
    }
}
