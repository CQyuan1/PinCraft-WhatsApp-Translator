"""Local-only translation service. Does not send messages or store conversations."""
import json, re, hmac, zipfile, shutil, functools, threading, time, urllib.request
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from lingua import LanguageDetectorBuilder, Language
import ctranslate2, sentencepiece, phonenumbers
from phonenumbers import timezone as phone_timezone
import providers

ROOT = Path(__file__).resolve().parent
TOKEN = (ROOT / "local-token.txt").read_text(encoding="utf-8").strip()
DOWNLOADS = ROOT / "downloads"
MODELS = ROOT / "models"
LANGS = {"zh":"中文","en":"英语","ar":"阿拉伯语","es":"西班牙语","fr":"法语","pt":"葡萄牙语","hi":"印地语","ms":"马来语","id":"印度尼西亚语","de":"德语","ja":"日语","ko":"韩语","ru":"俄语","it":"意大利语","tr":"土耳其语","fa":"波斯语","bn":"孟加拉语","ur":"乌尔都语","vi":"越南语","th":"泰语"}
DETECTOR = LanguageDetectorBuilder.from_all_languages().with_low_accuracy_mode().build()
LOCK = threading.RLock()
# A dedicated full-accuracy detector distinguishes short Arabic/Persian/Urdu messages.
ARABIC_LANGS = {"ar", "fa", "ur"}
ARABIC_DETECTOR = LanguageDetectorBuilder.from_languages(Language.ARABIC, Language.PERSIAN, Language.URDU).build()
ASS_TAG = re.compile(r"\{\\(?:fn|fs|bord|shad|pos|fsc[xy]|[1-4][ac])[^{}]*\}", re.I)

def arabic_script(text):
    letters = [c for c in PROTECTED.sub("", text) if c.isalpha()]
    return bool(letters) and sum("\u0600" <= c <= "\u08ff" or "\ufb50" <= c <= "\ufdff" or "\ufe70" <= c <= "\ufeff" for c in letters) / len(letters) >= .65


def code(lang):
    return lang.iso_code_639_1.name.lower() if lang and lang.iso_code_639_1 else None

def detect(text):
    sample=PROTECTED.sub("",text).strip()
    if arabic_script(sample):
        scores = ARABIC_DETECTOR.compute_language_confidence_values(sample)
        if scores and scores[0].value >= .45 and scores[0].value - scores[1].value >= .12:
            return code(scores[0].language)
        return None
    # Short greetings must not be sent through a wrong-language model.
    if re.search(r"[\u3040-\u30ff]",sample): return "ja"
    if re.search(r"[\uac00-\ud7af]",sample): return "ko"
    if re.search(r"[\u4e00-\u9fff]",sample) and not re.search(r"[A-Za-z\u0600-\u06ff]",sample): return "zh"
    if len(re.findall(r"[^\W\d_]",sample))<4: return None
    scores=DETECTOR.compute_language_confidence_values(sample)
    if not scores: return None
    if len(scores)>1 and scores[0].value-scores[1].value<.12: return None
    return code(scores[0].language) if scores[0].value>=.45 else None

def segments(text,source=None):
    # Manual mode must not override the explicit source.
    clauses=re.split(r"(?<=[.!?])\s+|(?<=[。！？?；;])\s*|\n+",text)
    for clause in clauses:
        if not clause.strip(): continue
        if source:
            # Manual source is respected unless the writing system is incompatible.
            yield clause,detect(clause) if arabic_script(clause) and source not in ARABIC_LANGS else source
            continue
        whole=detect(clause)
        if len(clause)>55:
            scores=DETECTOR.compute_language_confidence_values(PROTECTED.sub("",clause))
            if scores and scores[0].value<.89:
                parts=DETECTOR.detect_multiple_languages_of(clause)
                pieces=[(clause[x.start_index:x.end_index].strip(),detect(clause[x.start_index:x.end_index])) for x in parts]
                supported={p.split("_")[0] for p in available_pairs()}
                if len({lang for _,lang in pieces if lang})>1 and all(lang in supported and len(re.findall(r"[^\W\d_]",piece))>=8 for piece,lang in pieces):
                    yield from pieces
                    continue
        yield clause,whole

def phone_hint(phone):
    try:
        region = phonenumbers.region_code_for_number(phonenumbers.parse(phone, None))
    except Exception:
        return None
    return {"CN":"zh","US":"en","GB":"en","CA":"en","AU":"en","NZ":"en","IN":"en","AE":"ar","SA":"ar","SY":"ar","EG":"ar","QA":"ar","KW":"ar","MX":"es","ES":"es","AR":"es","CL":"es","CO":"es","FR":"fr","BE":"fr","BR":"pt","PT":"pt","MY":"ms","ID":"id","DE":"de","JP":"ja","KR":"ko","RU":"ru","IT":"it","TR":"tr","PK":"ur","BD":"bn","VN":"vi","TH":"th"}.get(region)

def phone_context(phone):
    try:
        number=phonenumbers.parse(phone,None)
        region=phonenumbers.region_code_for_number(number)
        zones=[z for z in phone_timezone.time_zones_for_number(number) if z!="Etc/Unknown"]
        if not region or region=="001": return {"language":None,"region":None,"zones":[]}
        return {"language":phone_hint(phone) or ("en" if region in {"NG","GH","KE","ZA","SG","IE","PH","UG","TZ"} else None),"region":region,"zones":zones}
    except Exception:
        return {"language":None,"region":None,"zones":[]}

FX_LOCK=threading.Lock()
FX_FILE=ROOT/"cache"/"fx-cny.json"
FX_RETRY=0
def rates():
    global FX_RETRY
    with FX_LOCK:
        saved={}
        try: saved=json.loads(FX_FILE.read_text(encoding="utf-8"))
        except (OSError,ValueError): pass
        now=time.time()
        if saved.get("next",0)>now or FX_RETRY>now:
            return {**saved,"stale":saved.get("next",0)<=now}
        FX_RETRY=now+3600
        try:
            with urllib.request.urlopen("https://open.er-api.com/v6/latest/CNY",timeout=7) as f:
                data=json.load(f)
            if data.get("result")!="success" or data.get("base_code")!="CNY": raise ValueError("rate unavailable")
            saved={"rates":{k:v for k,v in data["rates"].items() if isinstance(v,(float,int)) and v>0},
                   "updated":data["time_last_update_unix"],"next":data["time_next_update_unix"]}
            FX_FILE.parent.mkdir(exist_ok=True)
            temp=FX_FILE.with_suffix(".tmp")
            temp.write_text(json.dumps(saved),encoding="utf-8")
            temp.replace(FX_FILE)
        except Exception:
            pass
        return {**saved,"stale":saved.get("next",0)<=now}

def available_pairs():
    return sorted(set([p.stem for p in DOWNLOADS.glob("*.argosmodel")] + [p.name for p in MODELS.glob("*") if p.is_dir() and (p/"metadata.json").exists()]))

def path_for(src,dst):
    key = f"{src}_{dst}"
    folder = MODELS / key
    if (folder/"metadata.json").exists(): return folder
    archive = DOWNLOADS / f"{key}.argosmodel"
    if not archive.is_file(): raise ValueError(f"未安装语言包 {key}，请等待下载或运行 download_models.py --all")
    temp = MODELS / f"{key}.extracting"
    temp.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(archive) as z:
        for info in z.infolist():
            parts = Path(info.filename.replace("\\","/")).parts
            if not parts or ".." in parts or Path(info.filename).is_absolute() or any(":" in p for p in parts):
                raise ValueError("语言包路径不安全")
            # Official packages contain a root directory; copy only inference data.
            if len(parts)>1 and (parts[1] in {"model","metadata.json","sentencepiece.model","bpe.model","README.md"}):
                dest = temp.joinpath(*parts[1:])
                if info.is_dir(): dest.mkdir(parents=True,exist_ok=True)
                else:
                    dest.parent.mkdir(parents=True,exist_ok=True)
                    with z.open(info) as inp, dest.open("wb") as out: shutil.copyfileobj(inp,out)
    meta=json.loads((temp/"metadata.json").read_text(encoding="utf-8"))
    if (meta["from_code"],meta["to_code"])!=(src,dst): raise ValueError("语言包方向不符")
    if not ((temp/"sentencepiece.model").is_file() or (temp/"bpe.model").is_file()) or not (temp/"model"/"model.bin").is_file(): raise ValueError("语言包格式暂不支持")
    temp.rename(folder)
    return folder

@functools.lru_cache(maxsize=8)
def load_model(src,dst):
    p=path_for(src,dst)
    meta=json.loads((p/"metadata.json").read_text(encoding="utf-8"))
    if (p/"sentencepiece.model").is_file():
        tokenizer=sentencepiece.SentencePieceProcessor(model_file=str(p/"sentencepiece.model"))
    else:
        from sacremoses import MosesTokenizer, MosesPunctNormalizer, MosesDetokenizer
        from subword_nmt.apply_bpe import BPE
        class BpeTokenizer:
            def __init__(self):
                self.normalizer=MosesPunctNormalizer(lang=src)
                self.tokenizer=MosesTokenizer(lang=src)
                self.detokenizer=MosesDetokenizer(lang=dst)
                with (p/"bpe.model").open(encoding="utf-8") as f: self.bpe=BPE(f)
            def encode(self,text,out_type=str):
                return self.bpe.segment_tokens(self.tokenizer.tokenize(self.normalizer.normalize(text)))
            def decode(self,tokens):
                return self.detokenizer.detokenize(" ".join(tokens).replace("@@ ","").split())
        tokenizer=BpeTokenizer()
    return ctranslate2.Translator(str(p/"model"),device="cpu",inter_threads=1,intra_threads=2), tokenizer, meta.get("target_prefix","")

def direct(text,src,dst):
    model,sp,prefix=load_model(src,dst)
    if src=="en" and dst=="zh":
        # In the user's trade context, a custom metal pin is a badge and a requested quote is a price.
        text=re.sub(r"\b(custom(?:ized)? metal|enamel|lapel) pins?\b",lambda m:m.group(0).replace("pins","badges").replace("pin","badge"),text,flags=re.I)
        if re.search(r"\b(send|get|provide|request|give|receive|need|ask|price|cost|custom|badge|quantity)\b",text,re.I):
            text=re.sub(r"(?<!price )\b(?:quote|quotation)(?=\s*(?:for|on|[?.!,]|$))","price quotation",text,flags=re.I)
        if re.search(r"\b(send|design|size|sample|production|badge|pin|order|delivery)\b",text,re.I):
            text=re.sub(r"\bartwork\b","design drawing",text,flags=re.I)
    tokens=sp.encode(text,out_type=str)
    if len(tokens)>450: raise ValueError("单句过长，请分段翻译")
    opts={"beam_size":3,"replace_unknowns":True,"max_decoding_length":600}
    if prefix: opts["target_prefix"]=[[prefix]]
    result=model.translate_batch([tokens],**opts)[0].hypotheses[0]
    if prefix and result and result[0]==prefix: result=result[1:]
    value=sp.decode(result).replace("\u2581"," ").strip()
    if src=="en" and dst=="zh":
        if re.search(r"\benamel\b",text,re.I):
            value=value.replace("纳梅尔","珐琅").replace("搪瓷徽章","珐琅徽章")
        if re.search(r"\bprice quotation\b",text,re.I): value=value.replace("引用","报价")
    if ASS_TAG.search(value):
        raise ValueError("翻译引擎生成异常格式代码，已保留原文，请调整来源语言后重试")
    return value

def convert(text,src,dst):
    if src==dst: return text
    pairs=available_pairs()
    if f"{src}_{dst}" in pairs: return direct(text,src,dst)
    if src!="en" and dst!="en":
        return direct(direct(text,src,"en"),"en",dst)
    return direct(text,src,dst)

PROTECTED=re.compile(r"https?://[^\s]+|[\w.+-]+@[\w.-]+\.\w+|(?:USD|EUR|GBP|CNY|RMB|\$|€|£)\s*\d+(?:[.,]\d+)*|\d+(?:[.,]\d+)*(?:\s*(?:pcs?|mm|cm|kg|g|%|USD|EUR|GBP|CNY|RMB))?|\b(?:MOQ|EXW|FOB|CIF|DDP|Pantone)\b",re.I)

def protected_convert(text,src,dst):
    original=PROTECTED.findall(text)
    if not re.search(r"[^\W\d_]",PROTECTED.sub("",text)): return text,""
    result=convert(text,src,dst)
    # Keep the full fluent translation; flag rather than generating unrelated fragments.
    norm=lambda x: re.sub(r"\s+","",x).casefold()
    if any(norm(x) not in norm(result) for x in original):
        return result, "关键参数可能改写，原文："+ " | ".join(original)+"。请核对数值、单位和币种"
    return result,""

def translate(text,target="zh",source=None,fallback=None):
    if target not in LANGS or (source and source not in LANGS) or (fallback and fallback not in LANGS): raise ValueError("不支持该语言代码")
    if not text.strip() or len(text)>3000: raise ValueError("请输入 1–3000 字")
    detected=[]; results=[]; warnings=[]
    with LOCK:
        for piece,guess in segments(text,source):
            src=guess or source or fallback
            if arabic_script(piece):
                if src not in ARABIC_LANGS:
                    src=fallback if fallback in ARABIC_LANGS else None
                if source and source not in ARABIC_LANGS and src:
                    warnings.append("原文为阿拉伯字母，已纠正不匹配的手选语种")
            if guess and guess==src and guess not in detected: detected.append(guess)
            if not src:
                results.append(piece)
                warnings.append("短句或低置信度：保留原文，请手动选择来源语言")
                continue
            try:
                value,warn=protected_convert(piece,src,target)
                results.append(value)
                if warn: warnings.append(warn)
            except ValueError as e:
                results.append(piece); warnings.append(str(e))
    return {"translation":"\n".join(results),"languages":detected,"warning":"；".join(dict.fromkeys(warnings))}

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def reply(self,status,obj):
        payload=json.dumps(obj,ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type","application/json; charset=utf-8")
        self.send_header("Cache-Control","no-store")
        self.send_header("Content-Length",str(len(payload)))
        self.end_headers()
        try: self.wfile.write(payload)
        except (BrokenPipeError,ConnectionResetError): pass
    def do_POST(self):
        if self.headers.get("Host")!="127.0.0.1:18765" or not hmac.compare_digest(self.headers.get("X-PinCraft-Token",""),TOKEN):
            self.reply(403,{"error":"禁止访问"}); return
        try:
            n=int(self.headers.get("Content-Length","0"))
            if not 0<n<=50000: raise ValueError("请求长度异常")
            data=json.loads(self.rfile.read(n))
            if self.path=="/health":
                self.reply(200,{"pairs":available_pairs(),"version":"0.2.0","revision":"0.2.4","providers":providers.status()});return
            if self.path=="/hint":
                self.reply(200,phone_context(str(data.get("phone",""))));return
            if self.path=="/rates":
                self.reply(200,rates());return
            if self.path=="/detect":
                sample=str(data.get("text",""))[:3000]
                with LOCK: result=detect(sample)
                self.reply(200,{"language":result});return
            if self.path=="/provider-settings":
                self.reply(200,providers.configure(data) if data.get("provider") else providers.status());return
            if self.path!="/translate": self.reply(404,{"error":"未知接口"});return
            engine=data.get("engine","local")
            if engine!="local":
                self.reply(200,providers.translate(engine,str(data.get("text","")),data.get("target","zh"),data.get("source") or None));return
            self.reply(200,translate(str(data.get("text","")),data.get("target","zh"),data.get("source") or None,data.get("fallback") or None))
        except (ValueError,KeyError,TypeError) as e: self.reply(400,{"error":str(e)})
        except Exception: self.reply(500,{"error":"本地模型运行失败，请查看语言包是否完整"})
def main():
    http=ThreadingHTTPServer(("127.0.0.1",18765),Handler)
    def warm():
        try:
            with LOCK:
                detect("Could you send me your product catalog?")
                load_model("en","zh")
                load_model("zh","en")
            for src,dst in (("es","en"),("en","es"),("fr","en"),("ar","en")):
                try:
                    with LOCK: load_model(src,dst)
                except Exception: pass
        except Exception:
            pass
    threading.Thread(target=warm,daemon=True).start()
    http.serve_forever()
if __name__=="__main__": main()
