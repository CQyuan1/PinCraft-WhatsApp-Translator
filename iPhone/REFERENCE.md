技术核实：Apple TranslationSession 的 installedSource:target: 便利初始化器官方 SDK 文档确认 iOS26；已安装语言翻译，未安装语言由 translationTask.prepareTranslation() 触发用户授权下载。
https://developer.apple.com/documentation/translation/translationsession/init(installedsource:target:)
https://developer.apple.com/documentation/webkit/wkscriptmessagehandlerwithreply

公开路线参考（仅查看设计，未复制外部项目代码）：
https://github.com/Etelis/whatsapp-web-ios
https://github.com/schema-labs-ltd/babel-bridge
https://whatlingo.com/help
原项目 extension/content.js 中 DOM 识别逻辑与 Windows/regions.json 地区时区数据由用户原项目复用。
