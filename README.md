# PinCraft WhatsApp 外贸翻译助手 | WhatsApp Web Translator

**版本 0.2.4 · Windows 10/11 x64 · Edge / Chrome · 开源测试版**

免费本地翻译优先的 WhatsApp Web 浏览器扩展，帮助外贸从业者阅读多语种消息、撰写并预览回复。非 WhatsApp 官方产品。

## 功能
- 自动检测客户消息语言，翻译成中文或自选语言；可选翻译自己的消息，保留原文。
- 自选输入/目标语言；翻译、编辑、填入回复框，由你亲自发送。
- 根据国际号码辅助判断国家、时区、语言；支持手动选择，参考当地时间和每日汇率。
- 自定义常用语、可拖动面板；默认本地免费引擎，按需下载 Argos 模型。通过英语中转支持最多 20 种语言（38 个模型方向）。
- 可选 DeepL、Google、百度、豆包官方 API；需自行提供密钥并明确同意第三方传输。免费额度由供应商决定，可能收费。

## 安装（Windows）
1. 下载并解压完整项目到自己的可写目录（例如 D 盘）。**在线下载安装依赖及语言包需要网络**；首次下载中英双向模型可能较慢。
2. 打开此目录的 PowerShell，运行 ` .\Install.ps1 `。若 Windows 阻止来自网络的脚本，先检查代码和下载来源，再按本机安全策略解除该文件的阻止；不要关闭系统安全保护。安装完成后每台电脑会生成独立本地令牌。
3. 运行 ` .\Start.ps1 `。成功后可关闭 PowerShell 窗口，服务后台运行。关闭服务请运行 ` .\Stop.ps1 `；重启电脑后需要再次启动。
4. Edge 打开 `edge://extensions` 或 Chrome 打开 `chrome://extensions` → 开发者模式 → 加载解压缩的扩展 → 选择本项目的 `extension` 文件夹。
5. 登录并刷新 https://web.whatsapp.com/，在面板检查连接、启用自动翻译。原文不修改，发送由用户确认。
6. 添加更多语言：在项目目录执行 `.\.venv\Scripts\python.exe download_models.py --all`。完整模型较大，建议按需要下载；模型目录不随代码分发。如果已经运行另一份服务，先停止另一份服务（同一端口 18765 只能由一份运行）。

## 隐私与限制
默认模型在本机运行，服务仅监听 127.0.0.1，使用本地随机令牌。汇率接口会联网获取公开参考汇率，不发送聊天文本；选择在线翻译时会向所选服务商传输待译文本。用户密钥在 Windows 上通过 DPAPI 保护，常用语在浏览器扩展存储中。任何价格、数量、规格及低置信度译文请核对。WhatsApp 网页变化可能影响扩展，需要持续维护。此版本是公开测试版，并非承诺兼容所有浏览器或语种；不支持手机和原生桌面 WhatsApp。

## English
An unofficial, local-first WhatsApp Web translation assistant for international business. It detects languages, translates incoming and optionally outgoing messages, preserves the original, and previews editable replies before the user sends them. Includes movable panel, custom quick replies, country/time hints and reference exchange rates. Offline translation is free; optional online engines require user-supplied API keys and may charge.

**Install on Windows x64:** extract the repository, open PowerShell in the folder, inspect and run ` .\Install.ps1 `, then ` .\Start.ps1 `. In Edge/Chrome extension settings enable Developer Mode and load the unpacked `extension` directory. Refresh WhatsApp Web. Run ` .\Stop.ps1 ` to stop the background service. Install initially downloads English/Chinese models; run `.\.venv\Scripts\python.exe download_models.py --all` to download other supported directions. Network access and disk space are necessary for installation. This is a beta; verify all translations and do not use online providers unless you accept their privacy and billing terms.

## 许可证 / License
Project source: MIT. Third-party packages and language models are distributed by their respective owners under their own licenses; model weights and dependencies are not bundled. See THIRD_PARTY.md. No affiliation with WhatsApp or Meta.
