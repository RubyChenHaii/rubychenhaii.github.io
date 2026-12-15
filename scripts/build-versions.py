#!/usr/bin/env python3
"""部署前處理：把網站複製到輸出資料夾，並在所有本站資源引用後加上依內容產生的 ?v=雜湊。

用法：python3 scripts/build-versions.py [輸出資料夾，預設 _site]
原始檔不會被修改。本機預覽（python3 -m http.server 8000）不需要跑這支。

規則：
- 文字檔（html/css/js/svg/json）裡，凡是 /assets/... 開頭、指向實際存在檔案的路徑，
  都會被改成 /assets/...?v=雜湊（原本手動寫的 ?v=... 會被取代）。
- 檔案的雜湊取「改寫後的內容」，所以 CSS 裡的圖片換了，CSS 自己的版本號也會跟著變。
- JS 動態組出的路徑（例如讀本頁碼）無法逐一改寫，改由每個 HTML 注入的 window.__V
  （資料夾 → 雜湊）提供，JS 端用 window.__V 取版本。
"""
import hashlib, json, os, re, shutil, sys

SRC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(SRC, "_site"))
SKIP = {".git", ".github", "scripts", "_site", ".DS_Store"}
TEXT = {".html", ".css", ".js", ".svg", ".json"}
# 動態組路徑的資料夾（JS 用 window.__V[資料夾] 取版本）
DYNAMIC_DIRS = ["/assets/images/yigouxue/booklet/"]

if os.path.exists(OUT):
    shutil.rmtree(OUT)
def ignore(d, names):
    return [n for n in names if n in SKIP and os.path.abspath(d) == SRC or n == ".DS_Store"]
shutil.copytree(SRC, OUT, ignore=ignore)

files = {}  # "/assets/x.css" -> 輸出資料夾內的實際路徑
for root, _, names in os.walk(os.path.join(OUT, "assets")):
    for n in names:
        p = os.path.join(root, n)
        files["/" + os.path.relpath(p, OUT).replace(os.sep, "/")] = p

REF = re.compile(r'(?<=["\'(=\s,])(/assets/[^\s"\'()<>?#,\\]+\.[A-Za-z0-9]+)(\?v=[\w.-]*)?')
cache, busy = {}, set()

def digest(b):
    return hashlib.sha1(b).hexdigest()[:8]

def version(url):
    if url in cache:
        return cache[url]
    path = files[url]
    ext = os.path.splitext(path)[1].lower()
    if ext not in TEXT or url in busy:       # 二進位檔（或循環參考）直接雜湊原內容
        h = digest(open(path, "rb").read())
    else:
        busy.add(url)
        h = digest(rewrite(open(path, encoding="utf-8").read()).encode("utf-8"))
        busy.discard(url)
    cache[url] = h
    return h

def rewrite(text):
    def sub(m):
        url = m.group(1)
        return f"{url}?v={version(url)}" if url in files else m.group(0)
    return REF.sub(sub, text)

def dir_hash(d):
    parts = sorted(u for u in files if u.startswith(d))
    return digest("".join(u + version(u) for u in parts).encode())

dyn = json.dumps({d: dir_hash(d) for d in DYNAMIC_DIRS}, separators=(",", ":"))
inject = f"<script>window.__V={dyn};</script>"

count = 0
for root, _, names in os.walk(OUT):
    for n in names:
        p = os.path.join(root, n)
        if os.path.splitext(n)[1].lower() not in TEXT:
            continue
        text = rewrite(open(p, encoding="utf-8").read())
        if n.endswith(".html"):
            text = re.sub(r"<head[^>]*>", lambda m: m.group(0) + inject, text, count=1)
        open(p, "w", encoding="utf-8").write(text)
        count += 1
print(f"版本號完成：{len(files)} 個資產、改寫 {count} 個文字檔 → {OUT}")
