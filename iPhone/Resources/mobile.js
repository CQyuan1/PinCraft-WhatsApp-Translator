(() => {
"use strict";
const fixture = location.protocol === "file:" && typeof globalThis.__pcFixtureTranslate === "function";
if (!fixture && location.origin !== "https://web.whatsapp.com") return;
if (globalThis.__pcPhoneStarted) return; globalThis.__pcPhoneStarted = true;
const languages = {"zh-Hans":"中文",en:"英语",ar:"阿拉伯语",es:"西语",fr:"法语",pt:"葡语",de:"德语",ja:"日语",ko:"韩语",ru:"俄语",it:"意语",tr:"土耳其语",hi:"印地语",id:"印尼语",vi:"越南语",th:"泰语",pl:"波兰语"};
const regions = globalThis.__pcRegions || {}, fx=globalThis.__pcFX||{};
const excluded = ".pc-inline,button,[data-testid*='quoted'],[data-testid*='replied'],[data-testid='msg-meta'],[data-testid*='reaction'],[data-testid*='link-preview']";
const $ = s => document.querySelector(s), visible = n => !!n?.getClientRects().length;
const el = (t, cl, str) => {const n=document.createElement(t); if(cl)n.className=cl;if(str)n.textContent=str;return n;};
const style=el("style");style.textContent=`
#pc-phone-bar{box-sizing:border-box;display:flex;align-items:center;gap:5px;width:100%;min-width:0;padding:5px 7px;background:#f0f5f3;color:#153c2d;border-top:1px solid #cedbd4;font:12px -apple-system,BlinkMacSystemFont,sans-serif;z-index:9}
#pc-phone-bar select,#pc-phone-bar button{border:1px solid #bfcec6;border-radius:7px;background:white;color:#153c2d;font:inherit;height:30px;max-width:100%;padding:0 4px;min-width:0}
#pc-phone-bar select{flex:1}#pc-phone-bar .pc-context{flex:1.35;min-width:0;display:flex;flex-direction:column;overflow:hidden}#pc-phone-bar .pc-context select{height:19px;border:none;background:transparent}#pc-phone-bar .pc-time{font-size:11px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#pc-phone-bar .pc-action{background:#087d57;color:white;font-weight:700;padding:0 8px;flex:none}#pc-phone-bar .pc-action:disabled{opacity:.5}
#pc-phone-preview{display:flex;align-items:flex-start;gap:5px;padding:7px;background:#fff;color:#143d30;border-top:1px solid #d4e3d9;font:13px/1.4 -apple-system,sans-serif} #pc-phone-preview[hidden]{display:none!important} #pc-phone-preview .pc-preview-text{flex:1;min-width:0;white-space:pre-wrap;overflow-wrap:anywhere} #pc-phone-preview .pc-preview-actions{display:flex;flex-direction:column;gap:4px;flex:none} #pc-phone-preview button{background:#eef5f0;border:1px solid #bbd1c4;color:#153c2d;border-radius:7px;padding:5px 8px;font:12px -apple-system,sans-serif} #pc-phone-preview .pc-preview-actions button{background:#087d57;color:white} #pc-phone-preview button:disabled{opacity:.5}
#pc-phone-settings,#pc-phone-phrases{box-sizing:border-box;background:#fff;color:#153c2d;font:13px -apple-system,sans-serif;padding:8px;border-top:1px solid #cedbd4;max-height:210px;overflow:auto} #pc-phone-settings[hidden],#pc-phone-phrases[hidden],#pc-phone-status[hidden]{display:none!important} #pc-phone-settings label{display:block;margin:5px 0} #pc-phone-settings textarea{box-sizing:border-box;width:100%;height:64px;font:inherit} #pc-phone-settings button,#pc-phone-phrases button{font:inherit;border:1px solid #bfcec6;background:white;border-radius:6px;padding:5px;margin:2px;color:#153c2d} #pc-phone-phrases button{max-width:100%;word-break:break-word;text-align:left} #pc-phone-bar .pc-gear{flex:none;font-size:17px}
#pc-phone-status{font:11px -apple-system,sans-serif;color:#315c48;background:#eaf5f0;padding:2px 8px;max-height:30px;overflow:hidden}
.pc-inline{display:block;margin:4px 0 1px;padding:3px 4px 1px;border-top:1px solid #92c3ab;color:#096346;font:13px/1.45 -apple-system,sans-serif;white-space:pre-wrap;word-break:break-word}
.pc-inline[hidden]{display:none!important}
@media(max-width:600px){#pc-phone-bar{gap:3px;padding:4px}#pc-phone-bar button{padding:0 4px}body.pc-phone-chat #side{display:none!important}body.pc-phone-chat :is(#app, #app>div) #main{flex:1!important}body.pc-phone-list #main{visibility:hidden!important;position:absolute!important;pointer-events:none!important}body.pc-phone-chat #main{width:100%!important;max-width:100%!important}}
`;document.head.append(style); if(!fixture){let viewport=document.querySelector("meta[name=viewport]");if(!viewport){viewport=el("meta");viewport.name="viewport";document.head.append(viewport)}viewport.content="width=device-width, initial-scale=1";}
let scope=null, epoch=0, pending=false, recent="", busy=false, auto=(globalThis.__pcPrefs?.incoming!==false), myAuto=(globalThis.__pcPrefs?.outgoing===true), timer=0, done=new WeakMap();
let previewData=null, filling=false, request=0, scanVersion=0;
let phrases=Array.isArray(globalThis.__pcPrefs?.phrases)?globalThis.__pcPrefs.phrases:["你好，很高兴认识你。","请发一下设计图和数量。","谢谢，我会尽快回复。"];let regionManual=false;
let newestKey=null; // volatile, never persist chat content
const header=()=>$("#main header");
function identity(){const h=header(), main=$("#main");if(!h||!main||!visible(h))return null;
 const t=h.querySelector('[data-testid="conversation-info-header-chat-title"],span[dir=auto],span[title]');
 const title=(t?.textContent||t?.getAttribute("title")||"").trim();
 const id=main.getAttribute("data-chat-id")||h.getAttribute("data-chat-id")||h.getAttribute("data-id")||"";
 return title?{h,main,title,id}:null;}
function same(a,b){return !!(a&&b&&a.h===b.h&&a.main===b.main&&a.title===b.title&&a.id===b.id)}
function current(token){return token===epoch&&same(scope,identity())}
const bar=el("div");bar.id="pc-phone-bar";
const status=el("div");status.id="pc-phone-status";status.setAttribute("role","status");status.hidden=true;
const preview=el("div");preview.id="pc-phone-preview";preview.hidden=true;
const previewText=el("div","pc-preview-text");const previewActions=el("div","pc-preview-actions");
const fill=el("button","","填入输入框");fill.type="button";previewActions.append(fill);preview.append(previewText,previewActions);
function clearPreview(){previewData=null;preview.hidden=true;previewText.textContent="";action.textContent="翻译";action.setAttribute("aria-expanded","false")}
function cancelPreview(){request++;pending=false;clearPreview()}
function opt(s,v,l){const n=el("option","",l);n.value=v;s.append(n)}
const lang=el("select");lang.setAttribute("aria-label","发送语言");opt(lang,"auto","自动语种");Object.entries(languages).forEach(([k,v])=>opt(lang,k,v));
const context=el("span","pc-context"), region=el("select"), localTime=el("span","pc-time","地区未定");
region.setAttribute("aria-label","客户国家或地区");opt(region,"","选择地区");const displayNames=new Intl.DisplayNames(["zh-CN"],{type:"region"});
for(const [code,info] of Object.entries(regions)){for(const zone of info.slice(1)){opt(region,zone,displayNames.of(code)+" "+zone.split("/").at(-1).replaceAll("_"," "));region.lastElementChild.dataset.currency=info[0]}}
context.append(region,localTime);
const quick=el("button","","常用语"), gear=el("button","pc-gear","⚙"), action=el("button","pc-action","翻译");gear.setAttribute("aria-label","翻译设置");[quick,gear,action].forEach(b=>b.type="button");
const settings=el("div"), phrasesPanel=el("div");settings.id="pc-phone-settings";phrasesPanel.id="pc-phone-phrases";settings.hidden=phrasesPanel.hidden=true;
function switchRow(text,checked){const l=el("label");const x=el("input");x.type="checkbox";x.checked=checked;l.append(x,document.createTextNode(" "+text));settings.append(l);return x}
const incoming=switchRow("自动翻译客户消息",auto), outgoing=switchRow("翻译我已发出的消息",myAuto);
const fxRow=el("div","","汇率：暂无参考值");const engineRow=el("div","","翻译引擎："+(globalThis.__pcEngineTitle||"Apple 本地翻译"));const engineButton=el("button","","选择 / 配置");engineButton.type="button";engineRow.append(engineButton);settings.append(engineRow,fxRow,el("div","","常用语"));
const phraseEdit=el("textarea");phraseEdit.value=phrases.join("\n");phraseEdit.setAttribute("aria-label","编辑常用语");phraseEdit.placeholder="每行一条";const save=el("button","","保存常用语");save.className="pc-save-phrases";save.type="button";settings.append(phraseEdit,save);
function persist(){if(!fixture)window.webkit.messageHandlers.pincraftPrefs?.postMessage({incoming:auto,outgoing:myAuto,phrases});}
function renderPhrases(){phrasesPanel.replaceChildren();for(const text of phrases){const b=el("button","",text);b.type="button";b.onclick=()=>{if(!scope||!same(scope,identity()))return;const box=composer(), before=box?.innerText;if(!box)return;cancelPreview();const next=before?before+" "+text:text;if(insert(box,next)){phrasesPanel.hidden=true;say("已追加常用语，尚未发送")}else say("追加未确认，请核对原草稿")};phrasesPanel.append(b)}}
engineButton.onclick=async()=>{if(fixture){const old=settings.querySelector(".pc-demo-engine");if(old){old.remove();return}const p=el("div","pc-demo-engine");p.append(el("div","","预览模式：不保存密钥、不请求服务"));const select=el("select");for(const name of ["Apple 本地翻译","DeepL API Free","Google Cloud Translation","百度通用翻译","豆包 Seed-X 机器翻译"])opt(select,name,name);const details=el("div");const paint=()=>{details.replaceChildren();if(select.value==="Apple 本地翻译"){details.append(el("div","","离线语言请通过系统下载"));return}details.append(el("div","","未配置（预览）"));const k=el("input");k.type="password";k.disabled=true;k.placeholder="API Key（仅真机原生设置）";details.append(k);if(select.value==="百度通用翻译"){const id=el("input");id.disabled=true;id.placeholder="百度 APP ID";details.append(id)}details.append(el("div","","启用前需同意文本传输和计费风险"))};select.onchange=()=>{engineRow.firstChild.textContent="翻译引擎（模拟）："+select.value;cancelPreview();paint()};p.append(select,details);paint();engineRow.after(p);return}try{await window.webkit.messageHandlers.pincraftEngineSettings.postMessage({})}catch{say("请选择顶部引擎设置")}};
globalThis.__pcEngineChanged=title=>{if(typeof title!=="string")return;engineRow.firstChild.textContent="翻译引擎："+title;cancelPreview();scanVersion++;done=new WeakMap();newestKey=null;document.querySelectorAll(".pc-inline").forEach(n=>n.remove());say("已更换引擎");schedule()};
renderPhrases();save.onclick=()=>{phrases=phraseEdit.value.split("\n").map(x=>x.trim()).filter(Boolean).slice(0,30).map(x=>x.slice(0,500));phraseEdit.value=phrases.join("\n");renderPhrases();persist();say("常用语已保存")};
gear.onclick=()=>{settings.hidden=!settings.hidden;phrasesPanel.hidden=true};quick.onclick=()=>{phrasesPanel.hidden=!phrasesPanel.hidden;settings.hidden=true};
const listButton=el("button","","‹");listButton.type="button";listButton.setAttribute("aria-label","返回聊天列表");if(!fixture)bar.append(listButton);bar.append(lang,context,quick,action,gear);let listMode=false;listButton.onclick=()=>{listMode=true;document.body.classList.remove("pc-phone-chat");document.body.classList.add("pc-phone-list")};document.addEventListener("click",e=>{if(listMode&&e.target.closest?.("#side [role=row],#side [role=listitem],#pane-side [data-testid=cell-frame-container]")){listMode=false;document.body.classList.remove("pc-phone-list");schedule()}},true);
function say(s){status.textContent=s;status.hidden=!s}
function contextTime(){const z=region.value;localTime.textContent=z?new Intl.DateTimeFormat("zh-CN",{timeZone:z,hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date())+" 当地参考":"地区未定";const curr=region.selectedOptions[0]?.dataset.currency,rate=fx.rates?.[curr];fxRow.textContent=Number.isFinite(rate)&&rate>0&&/^\d{4}-\d{2}-\d{2}$/.test(fx.date)?"汇率：1 "+curr+" ≈ "+(1/rate).toFixed(4)+" CNY（"+fx.date+" 缓存参考）":"汇率：暂无参考值"}
function suggestRegion(title){if(regionManual)return;const panels=[...document.querySelectorAll('[data-testid="contact-info-drawer"],[data-testid="contact-info-panel"]')].filter(visible);if(!title.startsWith("+")&&panels.length===1){const pane=panels[0],name=pane.querySelector('[data-testid="contact-info-name"]')?.innerText.trim();if(name===title){const nums=[...pane.querySelectorAll('[data-testid="contact-info-phone-number"]')].filter(visible).map(x=>x.innerText.trim()).filter(x=>/^\+[\d ()-]+$/.test(x));if(new Set(nums).size===1)title=nums[0]}} const m=title.match(/^\+([\d ()-]+)$/);if(!m)return;
 const num=m[1].replace(/\D/g,""), map={"44":"Europe/London","33":"Europe/Paris","49":"Europe/Berlin","81":"Asia/Tokyo","82":"Asia/Seoul","86":"Asia/Shanghai","971":"Asia/Dubai","91":"Asia/Kolkata","65":"Asia/Singapore"};
 for (const p of Object.keys(map).sort((a,b)=>b.length-a.length)){if(num.startsWith(p)&&[...region.options].some(x=>x.value===map[p])) {region.value=map[p];contextTime();break}}
 // +1 and large multi-zone countries deliberately not guessed.
}
function mount(){const f=$("#main footer");if(!f||!visible(f))return false;
 if(preview.parentElement!==f.parentElement||preview.nextElementSibling!==settings||settings.nextElementSibling!==phrasesPanel||phrasesPanel.nextElementSibling!==bar||bar.nextElementSibling!==status){f.before(preview,settings,phrasesPanel,bar,status)}
 if(!listMode)document.body.classList.add("pc-phone-chat");return true}
function composer(){return [...document.querySelectorAll('#main footer [contenteditable="true"],#main [contenteditable="true"][role="textbox"]')].filter(x=>visible(x)&&!x.closest("#pc-phone-bar")&&!x.closest("header")).at(-1)}
function reset(){const next=identity();if(!same(scope,next)){epoch++;cancelPreview();settings.hidden=phrasesPanel.hidden=true;scope=next;regionManual=false;recent="";done=new WeakMap();newestKey=null;lang.value="auto";region.value="";document.querySelectorAll(".pc-inline").forEach(n=>n.remove());say("");if(next)suggestRegion(next.title);contextTime();action.disabled=pending}if(next&&!region.value)suggestRegion(next.title);if(!next&&!listMode){preview.remove();settings.remove();phrasesPanel.remove();bar.remove();status.remove();document.body.classList.remove("pc-phone-chat")}}
function getBody(row){const candidates=[...row.querySelectorAll('.selectable-text.copyable-text,[data-testid="selectable-text"],[data-pre-plain-text] .selectable-text')].filter(n=>visible(n)&&!n.closest(excluded));
 const roots=candidates.filter(x=>!candidates.some(y=>y!==x&&y.contains(x))); if(!roots.length)return null;
 const original=roots[0];const text=roots.map(n=>n.innerText).join("\n").trim();return text?{original,text}:null}
function direction(row){return row.closest(".message-out")||row.querySelector('[data-testid="tail-out"]')?"out":row.closest(".message-in")||row.querySelector('[data-testid="tail-in"]')?"in":null}
function rows(){return [...document.querySelectorAll('#main [data-testid="msg-container"],#main .message-in,#main .message-out')].filter(row=>visible(row)&&!row.closest(excluded)&&!row.parentElement?.closest('[data-testid="msg-container"]')&&(!row.matches(".message-in,.message-out")||!row.querySelector('[data-testid="msg-container"]'))&&!!direction(row))}
async function translate(text,source,target){if(text.length>2000)throw Error("长消息请分段译");const data={text,source,target};
 const r=fixture?await globalThis.__pcFixtureTranslate(data):await window.webkit.messageHandlers.pincraftTranslate.postMessage(data);
 if(typeof r?.translation!=="string"||!r.translation.trim()||typeof r.source!=="string")throw Error("翻译未返回有效结果");return r}
async function scan(){reset();if(!scope||!mount()||(!auto&&!myAuto))return;if(busy){schedule();return}busy=true;const token=epoch,version=scanVersion;
 try{const list=rows().slice(-20).reverse(), newest=list.find(x=>direction(x)==="in"), newestBody=newest&&getBody(newest);if(newestBody&&(!newestKey||newestKey.node!==newestBody.original||newestKey.text!==newestBody.text)){newestKey={node:newestBody.original,text:newestBody.text};recent="";}for(const row of list){if(!current(token)||version!==scanVersion)break;if(direction(row)==="in"?!auto:!myAuto)continue;const b=getBody(row);if(!b)continue;
  const previous=done.get(b.original);if(previous?.text===b.text&&(previous.node?.isConnected||previous.same||previous.failed))continue;
  row.querySelectorAll(".pc-inline").forEach(n=>n.remove());
  try{const r=await translate(b.text,"auto","zh-Hans");if(!current(token)||!row.isConnected||getBody(row)?.text!==b.text||version!==scanVersion||(direction(row)==="in"?!auto:!myAuto))continue;
   if(row===newest&&r.source!=="zh-Hans"){recent=r.source;invalidate()} // never reuse older customer language for a new uncertain message
   if(r.source==="zh-Hans"||r.translation===b.text){done.set(b.original,{text:b.text,same:true});continue}
   const e=el("div","pc-inline","中 · "+r.translation);e.dataset.direction=direction(row);b.original.after(e);done.set(b.original,{text:b.text,node:e});
  }catch(e){if(current(token)){done.set(b.original,{text:b.text,failed:true});say("译文未生成：请检查语言下载或重新开启自动翻译")}}
 }}finally{busy=false}}
 function schedule(){clearTimeout(timer);timer=setTimeout(scan,120)}
new MutationObserver(m=>{if(m.some(x=>!x.target.closest?.("#pc-phone-bar,#pc-phone-status,#pc-phone-preview,#pc-phone-settings,#pc-phone-phrases,.pc-inline")))schedule()}).observe(document.body,{childList:true,subtree:true,characterData:true});

function switchAutomatic(){auto=incoming.checked;myAuto=outgoing.checked;scanVersion++;document.querySelectorAll(".pc-inline").forEach(n=>{if(n.dataset.direction==="in"?!auto:!myAuto)n.remove()});done=new WeakMap();newestKey=null;persist();schedule()}
incoming.onchange=outgoing.onchange=switchAutomatic;
region.onchange=()=>{regionManual=true;contextTime()};setInterval(contextTime,30000);
const targetNow=()=>lang.value==="auto"?recent:lang.value;
const valid=p=>p&&current(p.token)&&composer()===p.box&&p.box.isConnected&&p.box.innerText===p.text&&lang.value===p.setting&&targetNow()===p.target;
function invalidate(){if(previewData&&!filling&&!valid(previewData)){cancelPreview();say("草稿、客户或语言已变，请重新翻译")}}
document.addEventListener("input",invalidate,true);
lang.onchange=invalidate;
function insert(box,text){
 box.focus();const sel=getSelection(),range=document.createRange();range.selectNodeContents(box);sel.removeAllRanges();sel.addRange(range);
 return document.execCommand("insertText",false,text)&&box.innerText===text
}
function apply(){
 if(filling||pending)return;
 const p=previewData;if(!valid(p)){clearPreview();say("草稿、客户或语言已变，请重新翻译");return}
 filling=true;fill.disabled=action.disabled=true;
 try{
  if(!insert(p.box,p.translation)){
   if(current(p.token)&&composer()===p.box&&p.box.innerText===p.translation)insert(p.box,p.text);
   say("填入未确认，请核对草稿；没有发送");return
  }
  clearPreview();say("已填入译文；请点击 WhatsApp 原发送按钮")
 }catch(e){if(current(p.token)&&composer()===p.box&&p.box.innerText===p.translation)insert(p.box,p.text);clearPreview();say("填入失败；请核对原草稿")}
 finally{filling=false;fill.disabled=action.disabled=false}
}
fill.onclick=apply;
action.onclick=async()=>{
 reset();if(!scope||filling)return;if(pending||!preview.hidden){cancelPreview();say("");return}clearPreview();
 const box=composer(), text=box?.innerText, token=epoch, setting=lang.value,target=targetNow();
 if(!box||!text?.trim()){say("请先输入原文");return}if(!target){say("尚未识别客户语言，请手选");return}
 const p={box,text,token,setting,target}, serial=++request;pending=true;action.textContent="取消";say("本地翻译中…");
 try{
  const r=await translate(text,"auto",target);
  if(serial!==request)return;if(!valid(p)){say("草稿、客户或语言已变；未填入");return}
  if(r.translation===text){say("原文已为目标语言");return}
  previewData={...p,translation:r.translation};previewText.textContent=r.translation;preview.hidden=false;action.textContent="收起";action.setAttribute("aria-expanded","true");say("");
 }catch(e){if(serial===request&&current(token))say("翻译失败，原文保留，请稍后重试")}
 finally{if(serial===request){pending=false;if(preview.hidden)action.textContent="翻译"}}
};
schedule();
})();
