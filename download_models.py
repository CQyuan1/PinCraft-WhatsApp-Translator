"""Download inference data directly from the official Argos package index."""
import argparse, concurrent.futures, json, re, shutil, urllib.request, zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parent
DIR=ROOT/"downloads"
CODES=set("zh ar es fr pt hi ms id de ja ko ru it tr fa bn ur vi th".split())
INDEX="https://raw.githubusercontent.com/argosopentech/argospm-index/main/index.json"
def download(row):
    src,dst=row["from_code"],row["to_code"]
    pair=f"{src}_{dst}"
    url=row["links"][0]
    if not re.fullmatch(r"https://argos-net\.com/v1/[A-Za-z0-9_.-]+\.argosmodel",url): raise ValueError("Unrecognized model URL")
    dest=DIR/(pair+".argosmodel")
    part=dest.with_suffix(".part")
    if dest.exists(): return pair+" already downloaded"
    with urllib.request.urlopen(url,timeout=120) as response,part.open("wb") as f:
        if not response.url.startswith("https://"): raise ValueError("Insecure model download")
        shutil.copyfileobj(response,f)
    with zipfile.ZipFile(part) as archive:
        names=archive.namelist()
        metas=[n for n in names if n.endswith("/metadata.json")]
        if len(metas)!=1 or not any(n.endswith("/model/model.bin") for n in names): raise ValueError("Invalid model package")
        meta=json.loads(archive.read(metas[0]))
        if (meta["from_code"],meta["to_code"])!=(src,dst): raise ValueError("Wrong language pair")
        if archive.testzip(): raise ValueError("Corrupt package")
    part.replace(dest)
    return pair+" ready"
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--all",action="store_true",help="Download all 38 directions (large downloads)")
    args=parser.parse_args()
    DIR.mkdir(exist_ok=True)
    languages=CODES if args.all else {"zh"}
    with urllib.request.urlopen(INDEX,timeout=60) as response: index=json.load(response)
    rows={}
    for r in index:
        s,d=r["from_code"],r["to_code"]
        if (s=="en" and d in languages) or (d=="en" and s in languages): rows.setdefault((s,d),r)
    expected={(l,"en") for l in languages}|{("en",l) for l in languages}
    missing=expected-set(rows)
    if missing: raise SystemExit("Official model index missing: "+str(sorted(missing)))
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        for result in pool.map(download,rows.values()): print(result,flush=True)
if __name__=="__main__":main()
