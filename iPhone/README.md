# PinCraft iPhone 独立版 · 原型 0.6

这是独立于原网页插件及 Windows 版的 iPhone 原型源代码，不是已签名安装包。使用普通 iPhone、无越狱；通过官方 WhatsApp Web 关联设备界面连接原有账号。不是 Meta 官方产品，使用独立客户端可能受 WhatsApp Web 兼容性与平台规则限制，尚未验证。

## 功能
- 原聊天框上方一行：发送语言自动/手选、客户国家/时区和当地时间、常用语快速追加、翻译展开/收起及齿轮设置。无预览时不留空白。
- 客户和已发消息的自动翻译各自独立开关，原文始终保留，启用该方向时译文在原文下方显示，关闭仅移除对应方向译文；DOM 更新触发本地翻译；聊天变化时清理旧结果。
- 直接原聊天框输入，点击翻译后原文仍保留；译文显示在工具栏上方，只有「填入输入框」一个按钮。先核对聊天、原草稿及目标语言再填入译文；此操作不会发送消息，发送始终由用户点击 WhatsApp 原发送按钮。
- 默认 Apple Translation 本地语言模型，无电脑服务；另可显式配置在线接口，不缓存聊天记录；仅临时处理屏幕可见文本。
- 客户区号只作提示：仅当当前已打开且联系人名称匹配的详情面板有唯一可见号码才尝试判断已保存联系人，+1、多时区不猜，支持手选。不主动打开详情。从原项目已存在的公开汇率缓存过滤币种及日期，存为 fx-reference.json；2026-12-31 的参考值以明确缓存日期标记，无对应币种才显示暂无参考值，不联网获取。
- 齿轮内可打开原生引擎设置，选择 Apple、DeepL API Free、Google Cloud、百度、豆包；提供常用语管理；常用语及自动翻译开关通过受限原生桥保存在手机应用设置中，不保存聊天原文。语言组合尚未安装/不支持则保留原文，需通过顶部“下载语言”准备。

## 构建和真机测试
需要 Mac、Xcode 26 或以上、XcodeGen（金标准的源代码工程生成器，Mac 上自行安装）、iOS 26 或以上、合法 Apple ID 签名。不要在 Windows 上尝试生成 IPA。
1. 在 Mac 复制整个 iPhone 文件夹，运行 xcodegen generate。
2. 用 Xcode 打开 PinCraftPhone.xcodeproj，选择自己的开发签名团队和设备。
3. 先下载英语和中文语言组合，再打开官方关联设备页面，用测试账号验证 QR/手机号关联设备流程。如果官方页面限制该环境，不尝试绕过。
4. 用另一测试账号发一条英文消息，查看原文和中文；输入中文翻译，确认原文仍在且预览正确，显式点击「填入输入框」再手动点击 WhatsApp 原发送按钮，对方验证收信。切换客户、编辑草稿、滚动、锁屏独立验收。
5. 需要撤销时在官方 WhatsApp 的关联设备退出对应设备。
6. Android、Mac、Windows 版本本次未动。

**尚未验证**：Mac SDK 编译、真实 iPhone WKWebView 是否被 WhatsApp Web 接受、真实账号关联、服务端同步及收发、原生键盘弹起后栏位置、语言模型准确性、通知及后台或锁屏收信。后台通知本原型没有实现；不能称为已可安装/商用。绝不连接当前客户账号测试。


## 在线引擎（可选）
- 每次启动默认 Apple 离线。点击齿轮→选择/配置，或顶部引擎按钮。配置 DeepL/Google/豆包 API Key，百度另外需 APP ID。
- 原生设置页通过 Keychain 保存密钥，不经过网页、JavaScript、输入框、聊天内容或截图；每次启用在线服务明确同意文本传输和计费风险，禁用/移除可恢复本地，绝不偷偷切换。
- 官方 HTTPS 固定地址、无跳转、临时 URLSession、不会主动调用服务验证密钥。延续网页设置里的保守本机字符计数；计费由服务方决定，不能保证免费，使用时请核对额度。在线翻译文字包括开启自动翻译方向后的待翻译消息。
- 已写入四种真实 API 请求和响应解析。没有任何真实密钥、未发起任何在线请求；离线示例只是模拟选择和固定翻译，不是 API 功能验证。Swift XCTest 五组构造/解析测试随源码提供，Windows 无 Xcode 尚未执行，需 Mac 编译并运行。
- 参考：[DeepL](https://developers.deepl.com/api-reference/translate/request-translation)、[Google](https://docs.cloud.google.com/translate/docs/reference/rest/v2/translate)、[百度](https://fanyi-api.baidu.com/product/11)、[豆包](https://docs.volcengine.com/docs/doubao-voice/machine-translation-large-model-api-access-documentation?lang=zh)。百度沿用原网页 providers.py 的签名，豆包沿用新控制台 X-Api-Key 方案。