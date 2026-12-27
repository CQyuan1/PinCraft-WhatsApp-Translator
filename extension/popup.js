const q=id=>document.getElementById(id);
const info={deepl:["使用 Free API 专用地址，需申请免费 API Key。","https://developers.deepl.com/docs/getting-started/quickstart"],google:["官方每月首 50 万字符折抵额度；需启用 Cloud Translation，绑定计费项目。超额可能收费。","https://cloud.google.com/products/translate/pricing"],baidu:["标准版每月 5 万字符，个人认证高级版一般 100 万字符；超额可能收费。需要 APP ID 和密钥。","https://fanyi-api.baidu.com/access/0"],doubao:["新版豆包语音控制台 Seed-X 机器翻译 API Key；有条件试用额度，不是永久免费，超额可能收费。","https://docs.volcengine.com/docs/doubao-voice/machine-translation-large-model-api-access-documentation?lang=zh"]};
let status={};
async function api(path,data={}){try{return await chrome.runtime.sendMessage({path,data})}catch{return {error:"本地服务未连接"}}}
function show(){const p=q("provider").value,i=info[p],r=status[p]||{};q("details").textContent=i[0];q("official").href=i[1];q("app-row").hidden=p!=="baidu";q("state").textContent=(r.configured?"已配置（密钥已加密）":"未配置")+" · 插件保守计数 "+(r.used||0)+" / "+(r.limit||"待连接");q("key").value="";q("appid").value="";q("consent").checked=false}
async function check(){const r=await api("/health");q("status").textContent=r.error||("本地服务在线 · "+r.pairs.length+" 个离线方向");status=r.providers||{};show()}
q("provider").onchange=show;q("check").onclick=check;
q("save").onclick=async()=>{const key=q("key").value.trim(),appid=q("appid").value.trim(),provider=q("provider").value;if(!key||!q("consent").checked){q("notice").textContent="请输入密钥，并确认在线传输与计费风险。";return}const r=await api("/provider-settings",{provider,key,appid,consent:true});q("key").value="";q("notice").textContent=r.error||"已保存。未验证可用额度；返回 WhatsApp，手动选择该引擎即可。";if(!r.error){status=r;show()}};
q("delete").onclick=async()=>{const r=await api("/provider-settings",{provider:q("provider").value,remove:true});q("notice").textContent=r.error||"已清除密钥，停用在线引擎。";if(!r.error){status=r;show()}};
check();
