"""Generate private per-installation config. Never include generated files in Git."""
import json
import secrets
from pathlib import Path
ROOT=Path(__file__).resolve().parent
token_file=ROOT/"local-token.txt"
if token_file.exists():
    token=token_file.read_text(encoding="utf-8").strip()
    if len(token)<32: raise SystemExit("Invalid existing token; stop and repair the installation.")
else:
    token=secrets.token_hex(32)
    token_file.write_text(token+"\n",encoding="utf-8")
(ROOT/"extension"/"local-config.js").write_text("const LOCAL_TOKEN = "+json.dumps(token)+";\n",encoding="utf-8")
print("Local configuration ready.")
