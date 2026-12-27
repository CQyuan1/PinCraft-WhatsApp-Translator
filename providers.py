"""Optional official HTTPS APIs. Credentials are DPAPI-protected; never log chat text."""
import base64, ctypes, hashlib, html, json, os, secrets, threading, time, urllib.parse, urllib.request, urllib.error, uuid
from ctypes import wintypes
from pathlib import Path
from datetime import datetime
ROOT=Path(__file__).resolve().parent
CONFIG=ROOT/"provider-settings.dpapi"
USAGE=ROOT/"cache"/"provider-usage.json"
LOCK=threading.RLock()
NET_LOCK=threading.Lock()
BAIDU_LAST=0.0
PROVIDERS={"deepl":("DeepL API Free",450000),"google":("Google Cloud Translation",400000),"baidu":("百度通用翻译",45000),"doubao":("豆包 Seed-X 机器翻译",10000)}
class Blob(ctypes.Structure):
    _fields_=[("cbData",wintypes.DWORD),("pbData",ctypes.POINTER(ctypes.c_ubyte))]
def dpapi(data,decrypt=False):
    buf=(ctypes.c_ubyte*len(data)).from_buffer_copy(data); inp=Blob(len(data),buf);out=Blob()
    crypt=ctypes.windll.crypt32
    fn=crypt.CryptUnprotectData if decrypt else crypt.CryptProtectData
    if not fn(ctypes.byref(inp),None,None,None,None,1,ctypes.byref(out)):
        raise ValueError("Windows 密钥保护失败")
    try:return ctypes.string_at(out.pbData,out.cbData)
    finally:ctypes.windll.kernel32.LocalFree(ctypes.cast(out.pbData,ctypes.c_void_p))
def read_config():
    if not CONFIG.exists():return {}
    return json.loads(dpapi(CONFIG.read_bytes(),True))
def write_config(d):
    tmp=CONFIG.with_suffix(".tmp");tmp.write_bytes(dpapi(json.dumps(d).encode()));tmp.replace(CONFIG)
def get_usage():
    if not USAGE.exists():return {}
    return json.loads(USAGE.read_text(encoding="utf-8"))
def period(p):return "trial" if p=="doubao" else datetime.now().strftime("%Y-%m")
def status():
    with LOCK:
        try: config=read_config();usage=get_usage()
        except (ValueError,OSError): return {p:{"configured":False,"used":0,"limit":v[1]} for p,v in PROVIDERS.items()}
        return {p:{"configured":bool(config.get(p,{}).get("key")),"used":usage.get(p,{}).get(period(p),0),"limit":v[1]} for p,v in PROVIDERS.items()}
def configure(data):
    p=data.get("provider")
    if p not in PROVIDERS:raise ValueError("未知引擎")
    with LOCK:
        d=read_config()
        if data.get("remove"): d.pop(p,None)
        else:
            key=str(data.get("key","")).strip(); appid=str(data.get("appid","")).strip()
            if not key or len(key)>2048 or not data.get("consent"):raise ValueError("请输入密钥并确认第三方文本传输和计费风险")
            if p=="baidu" and (not appid.isdigit() or len(appid)>64):raise ValueError("请输入百度 APP ID")
            d[p]={"key":key,"appid":appid}
        write_config(d)
    return status()
def reserve(p,n):
    d=get_usage();entry=d.setdefault(p,{});k=period(p);limit=PROVIDERS[p][1]
    if entry.get(k,0)+n>limit: raise ValueError("已达到插件保守使用上限，停止在线调用；可切回免费本地")
    entry[k]=entry.get(k,0)+n;USAGE.parent.mkdir(exist_ok=True)
    tmp=USAGE.with_suffix(".tmp");tmp.write_text(json.dumps(d),encoding="utf-8");tmp.replace(USAGE)
def request_json(url,data,headers=None,form=False):
    if not url.startswith("https://"):raise ValueError("仅支持 HTTPS")
    body=urllib.parse.urlencode(data).encode() if form else json.dumps(data,ensure_ascii=False).encode()
    h={"Content-Type":"application/x-www-form-urlencoded" if form else "application/json","User-Agent":"PinCraft-Translator/2.1"}
    h.update(headers or {})
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self,*args,**kwargs):return None
    try:
        with urllib.request.build_opener(NoRedirect()).open(urllib.request.Request(url,body,h,method="POST"),timeout=18) as f:return json.load(f)
    except urllib.error.HTTPError as e:raise ValueError(f"在线引擎返回 HTTP {e.code}，请检查服务权限、额度或 API Key") from None
    except (OSError,ValueError):raise ValueError("在线引擎连接失败，请检查网络或切回本地") from None
BAIDU={"zh":"zh","en":"en","ar":"ara","es":"spa","fr":"fra","pt":"pt","hi":"hi","ms":"may","id":"id","de":"de","ja":"jp","ko":"kor","ru":"ru","it":"it","tr":"tr","fa":"per","bn":"ben","ur":"urd","vi":"vie","th":"th"}
def normalize(s):
    if not s:return None
    s=s.lower().split("-")[0];return {v:k for k,v in BAIDU.items()}.get(s,s)
def translate(p,text,target,source=None):
    if p not in PROVIDERS:raise ValueError("未知翻译引擎")
    if not text.strip() or len(text)>3000:raise ValueError("请输入 1–3000 字符")
    if source==target:return {"translation":text,"languages":[source],"warning":"","engine":p}
    with LOCK:
        row=read_config().get(p)
        if not row:raise ValueError("请先在插件设置中配置并授权此在线引擎")
        if p=="baidu" and len(text)>1000:raise ValueError("百度标准版单次最多 1000 字，请分段")
        if p=="doubao" and len(text)>500:raise ValueError("豆包试用模式请限制为 500 字以内")
        reserve(p,len(text))
        key=row["key"];appid=row.get("appid","");lang=source
    # Do not hold credential/usage lock while waiting for a remote provider; health stays responsive.
    with NET_LOCK:
        if p=="deepl":
            payload={"text":[text],"target_lang":{"zh":"ZH-HANS","en":"EN-US","pt":"PT-PT"}.get(target,target.upper())}
            if source:payload["source_lang"]=source.upper()
            r=request_json("https://api-free.deepl.com/v2/translate",payload,{"Authorization":"DeepL-Auth-Key "+key})
            item=r["translations"][0];result=item["text"];lang=normalize(item.get("detected_source_language")) or source
        elif p=="google":
            payload={"q":text,"target":target,"format":"text","model":"nmt"}
            if source:payload["source"]=source
            r=request_json("https://translation.googleapis.com/language/translate/v2",payload,{"X-Goog-Api-Key":key})
            item=r["data"]["translations"][0];result=html.unescape(item["translatedText"]);lang=normalize(item.get("detectedSourceLanguage")) or source
        elif p=="baidu":
            global BAIDU_LAST
            time.sleep(max(0,1.05-(time.monotonic()-BAIDU_LAST)));BAIDU_LAST=time.monotonic()
            salt=str(secrets.randbelow(10**12));sign=hashlib.md5((appid+text+salt+key).encode()).hexdigest()
            r=request_json("https://fanyi-api.baidu.com/api/trans/vip/translate",{"q":text,"from":BAIDU.get(source,"auto"),"to":BAIDU.get(target,target),"appid":appid,"salt":salt,"sign":sign},form=True)
            if "error_code" in r:raise ValueError("百度翻译调用失败（错误码 "+str(r["error_code"])[:12]+"）")
            result="\n".join(x["dst"] for x in r["trans_result"]);lang=normalize(r.get("from")) or source
        else:
            payload={"text_list":[text],"target_language":target}
            if source:payload["source_language"]=source
            headers={"X-Api-Key":key,"X-Api-Resource-Id":"volc.speech.mt","X-Api-Request-Id":str(uuid.uuid4())}
            r=request_json("https://openspeech.bytedance.com/api/v3/machine_translation/matx_translate",payload,headers)
            if r.get("code")!=20000000:raise ValueError("豆包翻译调用失败，请检查试用权限/额度")
            item=r["data"]["translation_list"][0];result=item["translation"];lang=normalize(item.get("source_language")) or source
        if not isinstance(result,str) or not result.strip():raise ValueError("在线引擎没有返回有效译文")
        return {"translation":result,"languages":[lang] if lang else [],"warning":"","engine":p}
