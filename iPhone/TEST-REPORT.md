# 测试报告 · 原型 0.6

本机 Windows、现有 Chromium Headless Shell、320×844 离线模拟页面测试，390×844截图。测试只使用固定示例译文，不调用 Apple Translation，不连接真实账号，不发真实消息。

37项通过：
PASS 2 incoming translations
PASS original preserved
PASS tool row before composer
PASS UK clock recognized
PASS preview hidden has zero height
PASS no duplicate requests
PASS cancel pending does not reopen
PASS source remains after translation
PASS translated preview
PASS no automatic send
PASS only one preview action
PASS collapse no reserved space
PASS explicit fill replaces original
PASS fill does not send
PASS native manual send exactly once
PASS simulated translated message and blank input
PASS dated cached GBP reference
PASS five selectable engine options
PASS mock engine selectable DeepL API Free
PASS mock engine selectable Google Cloud Translation
PASS mock engine selectable 鐧惧害閫氱敤缈昏瘧
PASS mock engine selectable 璞嗗寘 Seed-X 鏈哄櫒缈昏瘧
PASS exactly two direction settings
PASS my sent independently translated
PASS customer toggle independent
PASS incoming only restored
PASS custom phrase safe append no send
PASS new incoming
PASS edited draft guarded
PASS target changed mid translation guarded
PASS changed draft after preview guarded
PASS target changed after preview guarded
PASS chat switch mid translation guarded
PASS chat switch after preview guarded
PASS verified named contact UK
PASS mismatched detail does not infer
PASS narrow width no overflow

- Node 对 Resources/mobile.js 语法检查通过。
- Tests/preview.html 是可在浏览器打开的交互式模拟界面，固定示例中英文；Tests/preview.png 是 390×844 实际渲染截图。Tests/test-dom.txt 保存验收结果。
- 原有网页和 Windows 文件未修改。
- Windows 无 Xcode/iOS SDK，无法编译 Swift 或生成可安装 IPA；WKWebView 真实账号关联、线上消息 DOM 兼容、Apple 翻译、键盘弹起、真机收发/后台提醒未实测。后台提醒未实现。
- 不可把此报告视为真机可用证据。

- 四个在线引擎仅源码实现；5组未运行的 XCTest mock 构造/解析测试（Windows 没有 Xcode/iOS SDK）。没有发送真实在线 API 请求。
- FX 来源：用户项目原有 cache/fx-cny.json，日期 2026-12-31，过滤公共币种数值，无联网请求。
