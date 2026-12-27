importScripts("local-config.js");
const allowed=new Set(["/health","/hint","/translate","/detect","/rates","/provider-settings"]);
chrome.runtime.onMessage.addListener((request,sender,respond)=>{
 if(!sender.url?.startsWith("https://web.whatsapp.com/")&&!sender.url?.startsWith(chrome.runtime.getURL("")))return false;
 if(request?.path==="/open-settings"){chrome.tabs.create({url:chrome.runtime.getURL("popup.html")});respond({ok:true});return false;}
 if(!allowed.has(request?.path))return false;
 if(request.path==="/provider-settings"&&!sender.url?.startsWith(chrome.runtime.getURL("popup.html")))return false;
 const timeout=request.path==="/health"?3500:request.path==="/rates"?12000:90000;
 fetch("http://127.0.0.1:18765"+request.path,{method:"POST",headers:{"Content-Type":"application/json","X-PinCraft-Token":LOCAL_TOKEN},body:JSON.stringify(request.data||{}),signal:AbortSignal.timeout(timeout)})
 .then(async r=>{const out=await r.json();if(!r.ok)throw Error(out.error||"本地服务失败");return out;})
 .then(respond,e=>respond({error:/fetch|abort|timeout/i.test(e.message)?"本地引擎暂未连接":e.message}));
 return true;
});
