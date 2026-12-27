(()=>{
if(document.getElementById("pincraft-panel"))return;
const names={zh:"中文",en:"英语",ar:"阿拉伯语",es:"西班牙语",fr:"法语",pt:"葡萄牙语",hi:"印地语",ms:"马来语",id:"印尼语",de:"德语",ja:"日语",ko:"韩语",ru:"俄语",it:"意大利语",tr:"土耳其语",fa:"波斯语",bn:"孟加拉语",ur:"乌尔都语",vi:"越南语",th:"泰语"};
const regions={CN:["CNY","Asia/Shanghai"],US:["USD","America/New_York","America/Chicago","America/Denver","America/Los_Angeles","Pacific/Honolulu","America/Anchorage"],CA:["CAD","America/Toronto","America/Vancouver","America/Halifax"],GB:["GBP","Europe/London"],AU:["AUD","Australia/Sydney","Australia/Perth","Australia/Adelaide","Australia/Brisbane"],NZ:["NZD","Pacific/Auckland"],IN:["INR","Asia/Kolkata"],AE:["AED","Asia/Dubai"],SA:["SAR","Asia/Riyadh"],SY:["SYP","Asia/Damascus"],EG:["EGP","Africa/Cairo"],QA:["QAR","Asia/Qatar"],KW:["KWD","Asia/Kuwait"],BH:["BHD","Asia/Bahrain"],OM:["OMR","Asia/Muscat"],JO:["JOD","Asia/Amman"],LB:["LBP","Asia/Beirut"],IQ:["IQD","Asia/Baghdad"],IL:["ILS","Asia/Jerusalem"],MX:["MXN","America/Mexico_City"],ES:["EUR","Europe/Madrid"],AR:["ARS","America/Argentina/Buenos_Aires"],CL:["CLP","America/Santiago"],CO:["COP","America/Bogota"],PE:["PEN","America/Lima"],FR:["EUR","Europe/Paris"],BE:["EUR","Europe/Brussels"],BR:["BRL","America/Sao_Paulo","America/Manaus"],PT:["EUR","Europe/Lisbon"],MY:["MYR","Asia/Kuala_Lumpur"],SG:["SGD","Asia/Singapore"],ID:["IDR","Asia/Jakarta","Asia/Makassar","Asia/Jayapura"],DE:["EUR","Europe/Berlin"],NL:["EUR","Europe/Amsterdam"],IT:["EUR","Europe/Rome"],IE:["EUR","Europe/Dublin"],AT:["EUR","Europe/Vienna"],CH:["CHF","Europe/Zurich"],DK:["DKK","Europe/Copenhagen"],SE:["SEK","Europe/Stockholm"],NO:["NOK","Europe/Oslo"],FI:["EUR","Europe/Helsinki"],PL:["PLN","Europe/Warsaw"],CZ:["CZK","Europe/Prague"],GR:["EUR","Europe/Athens"],RO:["RON","Europe/Bucharest"],HU:["HUF","Europe/Budapest"],TR:["TRY","Europe/Istanbul"],JP:["JPY","Asia/Tokyo"],KR:["KRW","Asia/Seoul"],TW:["TWD","Asia/Taipei"],HK:["HKD","Asia/Hong_Kong"],RU:["RUB","Europe/Moscow","Asia/Yekaterinburg","Asia/Vladivostok"],PK:["PKR","Asia/Karachi"],BD:["BDT","Asia/Dhaka"],VN:["VND","Asia/Ho_Chi_Minh"],TH:["THB","Asia/Bangkok"],PH:["PHP","Asia/Manila"],NG:["NGN","Africa/Lagos"],GH:["GHS","Africa/Accra"],KE:["KES","Africa/Nairobi"],ZA:["ZAR","Africa/Johannesburg"],MA:["MAD","Africa/Casablanca"],DZ:["DZD","Africa/Algiers"],TN:["TND","Africa/Tunis"],UG:["UGX","Africa/Kampala"],TZ:["TZS","Africa/Dar_es_Salaam"],UA:["UAH","Europe/Kyiv"],IR:["IRR","Asia/Tehran"],LK:["LKR","Asia/Colombo"],NP:["NPR","Asia/Kathmandu"],MM:["MMK","Asia/Yangon"],KH:["KHR","Asia/Phnom_Penh"]};
const displayNames=new Intl.DisplayNames(["zh-CN"],{type:"region"}), countryName=c=>{try{return displayNames.of(c)||c}catch{return c}};
const api=async(path,data={})=>{try{return (await chrome.runtime.sendMessage({path,data}))||{error:"扩展未返回响应，请刷新 WhatsApp"}}catch{return {error:"扩展连接已更新，请刷新 WhatsApp 网页"}}};
const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text)x.textContent=text;return x};
const panel=el("aside","pc-panel");panel.id="pincraft-panel";
panel.innerHTML=`<div class="pc-head"><div><b>PinCraft</b><span>外贸翻译助手 · V2.4</span></div><div class="pc-head-actions"><button class="pc-home" title="恢复初始位置" aria-label="恢复初始位置">↗</button><button class="pc-close" aria-label="收起">−</button></div></div><div class="pc-body">
<div class="pc-status" role="status">正在连接本地引擎…</div><div class="pc-grid"><label>翻译引擎<select class="pc-engine"><option value="local">Argos 本地（免费）</option><option value="deepl">DeepL API Free（未配置）</option><option value="google">Google Cloud（未配置）</option><option value="baidu">百度翻译（未配置）</option><option value="doubao">豆包 Seed-X（未配置）</option></select></label><button class="pc-engine-settings pc-quiet">引擎设置</button></div><small class="pc-engine-note">本地：不上传聊天内容</small><div class="pc-meta"><div class="pc-grid"><label>客户国家/地区<select class="pc-region"><option value="">自动识别</option></select></label><label>手机号（选填）<input class="pc-phone" placeholder="+91…"></label></div><div class="pc-location">国家未确定</div><div class="pc-clock"></div><div class="pc-rate">汇率待获取</div><small class="pc-rate-credit">每日参考 · <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer" title="Rates by Exchange Rate API">Exchange Rate API</a></small></div>
<div class="pc-section"><b>聊天消息翻译</b><label class="pc-toggle"><input class="pc-auto" type="checkbox"> 自动翻译客户消息</label><label class="pc-toggle"><input class="pc-own" type="checkbox"> 翻译我发送的消息</label><div class="pc-grid"><label>原文语种<select class="pc-source"><option value="">自动识别（逐条）</option></select></label><label>翻译成<select class="pc-in-target"></select></label></div><div class="pc-suggestion"></div><button class="pc-retry pc-quiet">重新检测 / 翻译</button></div>
<div class="pc-section"><b>撰写回复</b><div class="pc-grid"><label>输入语种<select class="pc-out-source"></select></label><label>发送语种<select class="pc-target"><option value="">自动（客户语言）</option></select></label></div><textarea class="pc-input" placeholder="输入要回复客户的文字"></textarea><div class="pc-grid"><select class="pc-quick"><option value="">我的常用语</option></select><button class="pc-edit pc-quiet">管理常用语</button></div><div class="pc-quick-editor" hidden><div class="pc-template-list"></div><button class="pc-add pc-quiet">＋ 添加常用语</button><div class="pc-grid"><button class="pc-save">保存全部</button><button class="pc-cancel">取消</button></div></div><button class="pc-translate">翻译并预览</button><textarea class="pc-result" placeholder="翻译结果，可修改"></textarea><div class="pc-warning" role="status"></div><button class="pc-insert">填入 WhatsApp 聊天框</button><button class="pc-copy pc-quiet">复制备用</button></div><small>不会自动发送 · 在线引擎仅在主动配置后启用</small></div>`;
document.body.append(panel);
const q=s=>panel.querySelector(s), auto=q(".pc-auto"),own=q(".pc-own"),source=q(".pc-source"),inTarget=q(".pc-in-target"),outSource=q(".pc-out-source"), target=q(".pc-target"), phone=q(".pc-phone"),region=q(".pc-region"),draft=q(".pc-input"),output=q(".pc-result"),warning=q(".pc-warning");
for(const sel of [source,inTarget,outSource,target])for(const [code,name] of Object.entries(names)){const o=el("option","",name);o.value=code;sel.append(o)}
inTarget.value=outSource.value="zh";auto.checked=true;
for(const k of Object.keys(regions).sort((a,b)=>countryName(a).localeCompare(countryName(b),"zh"))){const o=el("option","",countryName(k)+" · "+k);o.value=k;region.append(o)}
let chat="",epoch=0,busy=false,ready=false,latest=null,hint=null,context={},fx={},fxRequested=false,fxPromise=null,healthPromise=null,lastHealth=0,timer=0,settingsReady=false,pairs=new Set(),templates=[],contextRequest=0,revision=0;
let done=new WeakMap(),cache=new Map(),replaceArmed=null,engine="local",providers={},templateDraft=[],phoneTimer=0;
const engines={local:"Argos 本地（免费）",deepl:"DeepL API Free",google:"Google Cloud",baidu:"百度翻译",doubao:"豆包 Seed-X"};
const engineSel=q(".pc-engine");
function engineOptions(){for(const o of engineSel.options){if(o.value==="local")continue;const configured=providers[o.value]?.configured;o.disabled=!configured;o.textContent=engines[o.value]+(configured?"":"（未配置）")};if(engine!=="local"&&!providers[engine]?.configured){engine="local";engineSel.value="local";chrome.storage.local.set({engine:"local"});refresh()}else engineSel.value=engine;
q(".pc-engine-note").textContent=engine==="local"?"本地：Argos 离线翻译，不上传聊天内容":"在线："+engines[engine]+" · 聊天文字会发送至该服务，可能计费";
for(const sel of [inTarget,outSource,target,source])for(const o of sel.options){if(!o.value||o.value==="en"||o.value==="zh")continue;const available=engine!=="local"||(sel===source||sel===outSource?pairs.has(o.value+"_en"):pairs.has("en_"+o.value));o.disabled=!available;o.textContent=names[o.value]+(available?"":"（下载中/未安装）");}
for(const sel of [source,inTarget,outSource,target])if(sel.selectedOptions[0]?.disabled)sel.value=(sel===source||sel===target)?"":"zh";
}
function translate(data){return api("/translate",{...data,engine})}

const header=()=>document.querySelector("#main header");
function currentChat(){const h=header();return h?.querySelector('[data-testid="conversation-info-header-chat-title"]')?.textContent?.trim()||h?.querySelector("span[dir=auto]")?.textContent?.trim()||h?.querySelector("span[title]")?.getAttribute("title")||""}
const visible=x=>!!x?.getClientRects().length;
function setStatus(t,ok){q(".pc-status").textContent=t;q(".pc-status").dataset.state=ok?"ok":"wait"}
function display(){q(".pc-suggestion").textContent=latest?"客户最近语言："+(names[latest]||latest):hint?"区号语言建议："+(names[hint]||hint)+"（仅供参考）":"等待客户语言识别或手动选择"}
function updateContext(){const c=region.value||context.region,info=regions[c],zones=(!region.value&&context.zones?.length)?context.zones:info?.slice(1)||[];
q(".pc-location").textContent=c?countryName(c)+(region.value?"（手选）":"（区号推测）"):"未识别号码所在地，可手选国家";
q(".pc-clock").textContent=zones.length?zones.slice(0,4).map(z=>{try{return Intl.DateTimeFormat("zh-CN",{timeZone:z,month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date())+" "+z.split("/").at(-1).replaceAll("_"," ")}catch{return ""}}).filter(Boolean).join(" · "):"当地时间待确定";
const cur=info?.[0],rate=fx.rates?.[cur];
q(".pc-rate").textContent=cur?(rate?"1 "+cur+" ≈ "+(1/rate).toPrecision(5)+" CNY · "+new Date(fx.updated*1000).toLocaleDateString("zh-CN")+(fx.stale?"（缓存）":""):"币种 "+cur+" · 暂无汇率"):"汇率：选择国家后显示";
}
async function getRates(){if(fxPromise)return fxPromise;if(fxRequested&&fx.next*1000>Date.now())return;fxRequested=true;fxPromise=api("/rates").then(r=>{if(!r.error)fx=r;updateContext()}).finally(()=>fxPromise=null);return fxPromise}
async function health(force=false){if(healthPromise)return healthPromise;if(!force&&Date.now()-lastHealth<8000)return ready;
healthPromise=(async()=>{const r=await api("/health");lastHealth=Date.now();ready=!r.error&&r.version==="0.2.0";if(ready){pairs=new Set(r.pairs);setStatus("",true);providers=r.providers||{};engineOptions();if(!fxRequested)getRates()}else setStatus(r.error||"引擎版本不匹配，等待恢复…",false);return ready})().finally(()=>healthPromise=null);return healthPromise}
async function checkHint(){const seq=epoch,req=++contextRequest,n=phone.value.trim()||currentChat().match(/\+\d[\d ()-]{6,20}/)?.[0]||"";if(!n){q(".pc-location").textContent="当前未显示号码，请填 +国际区号，或手选国家";return}
phone.value=n;const r=await api("/hint",{phone:n});if(seq!==epoch||req!==contextRequest)return;if(r.error){q(".pc-location").textContent=r.error;return}context=r;hint=r.language;display();updateContext();getRates()}
function clearTranslations(){document.querySelectorAll(".pc-inline").forEach(x=>x.remove());done=new WeakMap();revision++}
function resetChat(key){chat=key;epoch++;source.value="";latest=hint=null;context={};region.value="";phone.value=key.match(/\+\d[\d ()-]{6,20}/)?.[0]||"";draft.value=output.value=warning.textContent="";replaceArmed=null;clearTranslations();display();updateContext();if(phone.value&&ready)checkHint()}
const messageSelector='[data-testid="msg-container"]',excluded=".pc-inline,button,[data-testid*='quoted'],[data-testid*='replied'],[data-testid='msg-meta'],[data-testid*='reaction'],[data-testid*='link-preview'],[data-testid*='url-preview']";
function messageBody(row){
 const spans=[...row.querySelectorAll('.selectable-text.copyable-text,[data-testid="selectable-text"],[data-pre-plain-text] .selectable-text')].filter(x=>visible(x)&&!x.closest(excluded));
 const roots=spans.filter(x=>!spans.some(y=>y!==x&&y.contains(x)));
 if(!roots.length)return null;
 let anchor=roots[0];while(anchor!==row&&!roots.every(x=>anchor.contains(x)))anchor=anchor.parentElement;
 const marked=anchor.closest("[data-pre-plain-text]");
 if(marked&&marked!==row&&row.contains(marked)&&roots.every(x=>marked.contains(x)))anchor=marked;
 // A multi-segment body can have unmarked text between formatted spans. Use its common wrapper if it contains only message text.
 const safe=anchor!==row&&!anchor.querySelector(excluded);
 const text=(safe?anchor.innerText:roots.map(x=>x.innerText).join("\n"))?.trim();
 return text?{text,anchor}:null;
}
function rows(){const main=document.querySelector("#main");if(!main||!header())return [];const bound=main.getBoundingClientRect(),seen=new Set(),list=[];
for(const row of main.querySelectorAll('[data-testid="msg-container"],.message-in,.message-out')){
 if(row.closest(excluded)||!visible(row))continue;
 if(row.matches(messageSelector)?row.parentElement?.closest(messageSelector):row.closest(messageSelector)||row.querySelector(messageSelector)||row.parentElement?.closest(".message-in,.message-out"))continue;
 const meta=row.querySelector('[data-testid="msg-meta"]'),box=row.getBoundingClientRect();
 const outgoing=!!(row.closest(".message-out")||row.querySelector('.message-out,[data-testid="tail-out"]')||[...(meta?.querySelectorAll("[aria-label]")||[])].some(n=>/已送达|已读|已发送|发送中|read|deliver|sent|pending/i.test(n.getAttribute("aria-label")||"")));
 const incoming=!!(row.closest(".message-in")||row.querySelector('.message-in,[data-testid="tail-in"]'));
 const isOwn=outgoing||(!incoming&&((bound.right-box.right)+8<box.left-bound.left));
 if(!isOwn&&!incoming&&!((box.left-bound.left)+8<bound.right-box.right))continue;
 const body=messageBody(row);if(!body||seen.has(row))continue;seen.add(row);
 list.push({row,original:row,text:body.text,isOwn});
}const keep=new Set([...list.filter(x=>!x.isOwn).slice(-20),...list.filter(x=>x.isOwn).slice(-20)]);return list.filter(x=>keep.has(x))}
function show(x,res){
 if(!x.row.isConnected)return false;
 const body=messageBody(x.row);if(!body||body.text!==x.text)return false;
 x.row.querySelectorAll(".pc-inline").forEach(n=>n.remove());
 if(res.translation===x.text&&!res.warning)return true;
 const b=el("div","pc-inline");if(x.isOwn)b.dataset.own="true";
 b.append(el("small","",(names[inTarget.value]||inTarget.value)+"译文 · "+(res.languages||[]).map(a=>names[a]||a).join(" / ")),el("div","",res.translation||x.text));
 if(res.warning)b.append(el("small","pc-inline-warning",res.warning));
 if(body.anchor===x.row)x.row.append(b);else body.anchor.insertAdjacentElement("afterend",b);
 return b;
}
async function translateWhole(data,stillCurrent){
 const limit=engine==="doubao"?500:engine==="baidu"?1000:engine==="local"?900:3000;
 if(data.text.length<=limit)return translate(data);
 let rest=data.text,parts=[];
 while(rest.length>limit){
   let cut=Math.max(rest.lastIndexOf("\n",limit-1),rest.lastIndexOf(" ",limit-1));
   if(cut<limit/2)cut=limit;else cut++;
   if(/[\uD800-\uDBFF]/.test(rest[cut-1]))cut--;
   parts.push(rest.slice(0,cut));rest=rest.slice(cut);
 }
 if(rest)parts.push(rest);
 const translations=[],languages=new Set(),warnings=new Set();
 for(const part of parts){
   if(!stillCurrent())return {cancelled:true};
   if(!part.trim()){translations.push(part);continue}
   const r=await translate({...data,text:part});
   if(r.error)return r;
   translations.push(r.translation??part);for(const l of r.languages||[])languages.add(l);if(r.warning)warnings.add(r.warning);
 }
 return {translation:translations.join("\n"),languages:[...languages],warning:[...warnings].join("；")};
}
async function scan(){if(!settingsReady)return;const key=currentChat();if(key!==chat)resetChat(key);if(!ready||!key||busy)return;
const all=rows(),newest=all.filter(x=>!x.isOwn).at(-1),seq=epoch,rev=revision,dst=inTarget.value;
busy=true;try{
if(!auto.checked&&newest&&done.get(newest.original)?.text!==newest.text){const r=await api("/detect",{text:newest.text});if(seq===epoch&&rev===revision&&!r.error){if(r.language){latest=r.language;display()}done.set(newest.original,{text:newest.text})}}
if(seq!==epoch||rev!==revision||currentChat()!==chat)return;
const todo=all.filter(x=>{const d=done.get(x.original);return (x.isOwn?own.checked:auto.checked)&&(d?.text!==x.text||d.node&&!d.node.isConnected)}).reverse();if(!todo.length)return;
setStatus("",true);
let newestLanguage=latest;for(const x of todo){if(seq!==epoch||rev!==revision||currentChat()!==chat||!(x.isOwn?own.checked:auto.checked))break;
const src=x.isOwn?null:source.value||null,fallback=x.isOwn?null:newestLanguage||hint;
const ck=JSON.stringify([engine,x.text,src,dst,fallback]);let r=cache.get(ck);
if(!r){r=await translateWhole({text:x.text,source:src,target:dst,fallback},()=>seq===epoch&&rev===revision&&currentChat()===chat&&x.row.isConnected);if(seq!==epoch||rev!==revision||currentChat()!==chat||r.cancelled)break;if(r.error){if(engine==="local"){ready=false;setStatus(r.error+" · 自动重连中",false)}else{setStatus(r.error+" · 可切回本地",false);auto.checked=own.checked=false;saveSettings()}break}if(!r.warning){cache.set(ck,r);if(cache.size>250)cache.delete(cache.keys().next().value)}}
if(seq!==epoch||rev!==revision||currentChat()!==chat||!(x.isOwn?own.checked:auto.checked))break;
const detected=r.languages?.at(-1);
if(!x.isOwn&&detected&&(!newestLanguage||x.original===newest?.original)){newestLanguage=detected;latest=detected;display()}
const shown=show(x,r);if(shown)done.set(x.original,{text:x.text,language:detected,node:shown===true?null:shown});
}
}finally{busy=false;if(seq!==epoch||rev!==revision)schedule(0)}}
function schedule(ms=140){clearTimeout(timer);timer=setTimeout(scan,ms)}
function refresh(){clearTranslations();schedule(0)}
function saveSettings(){chrome.storage.local.set({enabled:auto.checked,translateOwn:own.checked,inTarget:inTarget.value,outSource:outSource.value,target:target.value,engine})}
function renderTemplates(){const sel=q(".pc-quick");sel.replaceChildren(el("option","","我的常用语"));sel.firstChild.value="";templates.forEach((t,i)=>{const o=el("option","",t.length>28?t.slice(0,28)+"…":t);o.value=String(i);sel.append(o)})}
q(".pc-quick").onchange=e=>{if(e.target.value!==""){draft.value=templates[Number(e.target.value)]||"";output.value="";replaceArmed=null}e.target.value=""};
function renderEditor(){const list=q(".pc-template-list");list.replaceChildren();if(!templateDraft.length)list.append(el("small","","暂无常用语，点击添加"));templateDraft.forEach((value,i)=>{const row=el("div","pc-template-row"),input=el("textarea","pc-template-input");input.value=value;input.placeholder="输入常用语";input.oninput=()=>templateDraft[i]=input.value;const del=el("button","pc-delete","删除");del.type="button";del.onclick=()=>{templateDraft.splice(i,1);renderEditor()};row.append(input,del);list.append(row)})}
q(".pc-edit").onclick=()=>{templateDraft=[...templates];renderEditor();q(".pc-quick-editor").hidden=false};
q(".pc-add").onclick=()=>{if(templateDraft.length<100){templateDraft.push("");renderEditor();q(".pc-template-list").querySelectorAll("textarea")[templateDraft.length-1]?.focus()}};
q(".pc-save").onclick=async()=>{templates=templateDraft.map(x=>x.trim()).filter(Boolean).slice(0,100);await chrome.storage.local.set({templates});renderTemplates();q(".pc-quick-editor").hidden=true;warning.textContent="常用语已保存（"+templates.length+" 条）"};
q(".pc-cancel").onclick=()=>q(".pc-quick-editor").hidden=true;
q(".pc-engine-settings").onclick=()=>api("/open-settings");
engineSel.onchange=()=>{engine=engineSel.value;engineOptions();saveSettings();output.value="";replaceArmed=null;refresh()};
q(".pc-close").onclick=()=>{q(".pc-body").hidden=!q(".pc-body").hidden;q(".pc-close").textContent=q(".pc-body").hidden?"+":"−"};
phone.oninput=()=>{clearTimeout(phoneTimer);phoneTimer=setTimeout(()=>{if(!phone.value.trim()){context={};hint=null;display();updateContext()}else checkHint()},500)};phone.onchange=()=>{clearTimeout(phoneTimer);if(phone.value.trim())checkHint()};region.onchange=()=>{updateContext();getRates()};
auto.onchange=()=>{saveSettings();refresh()};own.onchange=()=>{saveSettings();revision++;if(!own.checked){document.querySelectorAll('.pc-inline[data-own="true"]').forEach(x=>x.remove());for(const x of rows())if(x.isOwn)done.delete(x.original)}schedule(0)};source.onchange=inTarget.onchange=()=>{saveSettings();refresh()};outSource.onchange=target.onchange=()=>{saveSettings();output.value="";replaceArmed=null};
q(".pc-retry").onclick=async()=>{cache.clear();refresh();await health(true);if(phone.value)checkHint();schedule(0)};
q(".pc-translate").onclick=async()=>{warning.textContent="";output.value="";replaceArmed=null;const chosen=target.value||latest||hint;if(!chosen||!draft.value.trim()){warning.textContent="请输入内容并选择发送语种。";return}
const key=currentChat(),seq=epoch,text=draft.value,btn=q(".pc-translate");btn.disabled=true;btn.textContent="翻译中…";try{const selectedEngine=engine;const r=await translate({text,target:chosen,source:outSource.value});if(seq!==epoch||key!==currentChat()||text!==draft.value||selectedEngine!==engine)return;if(r.error){warning.textContent=r.error;if(engine==="local")ready=false;return}output.value=r.translation;warning.textContent=r.warning||"已生成译文，核对后点击填入；不会自动发送。"}finally{btn.disabled=false;btn.textContent="翻译并预览"}};
function composer(){return [...document.querySelectorAll('#main footer [contenteditable="true"],#main [contenteditable="true"][role="textbox"]')].filter(x=>visible(x)&&!x.closest("#pincraft-panel")&&!x.closest("header")).at(-1)}
q(".pc-insert").onclick=()=>{if(!output.value.trim())return;const box=composer(),key=currentChat();if(!box||key!==chat||!key){warning.textContent="请打开客户聊天，再点击填入。";return}
const initial=box.innerText.trim();if(initial&&!(replaceArmed?.box===box&&replaceArmed?.text===initial&&replaceArmed?.key===key)){replaceArmed={box,text:initial,key};warning.textContent="聊天框已有未发送内容。再次点击填入将替换该草稿。";return}
box.focus();const selection=getSelection(),range=document.createRange();range.selectNodeContents(box);selection.removeAllRanges();selection.addRange(range);
const ok=document.execCommand("insertText",false,output.value);replaceArmed=null;warning.textContent=box.innerText.trim()===output.value.trim()?"已填入聊天框，请核对并自行发送。":"填入结果需核对；可用复制备用。";
};
q(".pc-copy").onclick=async()=>{if(output.value)try{await navigator.clipboard.writeText(output.value);warning.textContent="译文已复制"}catch{output.select();warning.textContent="请按 Ctrl+C"}};
chrome.storage.local.get({enabled:true,translateOwn:false,source:"",inTarget:"zh",outSource:"zh",target:"",templates:[],engine:"local",panelPosition:null}).then(v=>{auto.checked=v.enabled;own.checked=!!v.translateOwn;source.value="";inTarget.value=v.inTarget||"zh";outSource.value=v.outSource||"zh";target.value=v.target;templates=Array.isArray(v.templates)?v.templates:[];engine=v.engine||"local";engineSel.value=engine;if(v.panelPosition)place(v.panelPosition.x,v.panelPosition.y);renderTemplates();settingsReady=true;health(true).then(()=>{if(phone.value)checkHint();schedule(0)})});
// Drag only from the heading (not header buttons). Clamp within the viewport.
function place(x,y){const r=panel.getBoundingClientRect();panel.style.right="auto";panel.style.left=Math.max(0,Math.min(x,innerWidth-r.width))+"px";panel.style.top=Math.max(0,Math.min(y,innerHeight-48))+"px";panel.style.maxHeight=Math.max(48,innerHeight-parseFloat(panel.style.top)-8)+"px"}
let drag=null;const head=q(".pc-head");
head.addEventListener("pointerdown",e=>{if(e.button!==0||e.target.closest("button"))return;const r=panel.getBoundingClientRect();drag={id:e.pointerId,dx:e.clientX-r.left,dy:e.clientY-r.top};head.setPointerCapture(e.pointerId);head.classList.add("pc-dragging");e.preventDefault()});
head.addEventListener("pointermove",e=>{if(drag?.id===e.pointerId)place(e.clientX-drag.dx,e.clientY-drag.dy)});
function endDrag(e){if(drag?.id!==e.pointerId)return;drag=null;head.classList.remove("pc-dragging");const r=panel.getBoundingClientRect();chrome.storage.local.set({panelPosition:{x:r.left,y:r.top}})}
head.addEventListener("pointerup",endDrag);head.addEventListener("pointercancel",endDrag);
q(".pc-home").onclick=()=>{panel.style.left="";panel.style.right="";panel.style.top="";panel.style.maxHeight="";chrome.storage.local.set({panelPosition:null})};
window.addEventListener("resize",()=>{if(panel.style.left){const r=panel.getBoundingClientRect();place(r.left,r.top)}});
new MutationObserver(m=>{if(m.some(x=>!x.target.closest?.("#pincraft-panel,.pc-inline")&&[...x.addedNodes,...x.removedNodes].some(n=>n.nodeType!==1||!n.matches?.(".pc-inline"))||x.type==="characterData"&&!x.target.parentElement?.closest("#pincraft-panel,.pc-inline")))schedule()}).observe(document.body,{childList:true,subtree:true,characterData:true});
setInterval(async()=>{const was=ready;await health();if(!was&&ready&&phone.value)checkHint();schedule(0)},5000);
setInterval(updateContext,30000);setInterval(()=>{if(ready)getRates()},3600000);
})();
