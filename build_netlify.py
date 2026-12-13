"""Build the Netlify upload folder for MoveOn Delivery Rush.

Run:  python build_netlify.py
Output:
  Netlify Upload/                      -> drag this folder onto app.netlify.com/drop
  MoveOn Delivery Rush - Netlify.zip   -> same files as a zip

What it does to the source index.html:
  * Three.js and the fonts come from the folder (no CDN, works offline)
  * adds the app manifest, icons and offline worker (installable app)
  * removes the ?test developer hook
Edit coupons in config.js, then run this again and re-upload.
"""
import json, re, shutil, time, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "Netlify Upload"
ZIP = ROOT / "MoveOn Delivery Rush - Netlify.zip"
WEB = ROOT / "web"

def must_replace(text, old, new, label):
    if old not in text:
        raise SystemExit(f"build failed: could not find {label} in index.html")
    return text.replace(old, new)

if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir()

# ---- copy assets ----
for sub in ("lib", "fonts", "icons"):
    shutil.copytree(WEB / sub, OUT / sub)
for f in ("manifest.webmanifest", "netlify.toml"):
    shutil.copy2(WEB / f, OUT / f)
shutil.copy2(ROOT / "config.js", OUT / "config.js")
for sub in ("movo", "music", "sfx"):   # voice, music, sound effects
    (OUT / "audio" / sub).mkdir(parents=True)
    for mp3 in sorted((ROOT / "audio" / sub).glob("*.mp3")):
        shutil.copy2(mp3, OUT / "audio" / sub / mp3.name)

# ---- index.html ----
html = (ROOT / "index.html").read_text(encoding="utf-8")
html = re.sub(r'<link rel="preconnect" href="https://fonts.googleapis.com">\s*', "", html)
html = re.sub(r'<link href="https://fonts.googleapis.com/css2[^"]*" rel="stylesheet">',
              '<link rel="stylesheet" href="fonts/fonts.css">', html)
html = must_replace(html, "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js",
                    "./lib/three.module.min.js", "the Three.js CDN link")
head_add = """<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#0F6B38">
<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Delivery Rush">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
"""
html = must_replace(html, '<script src="config.js"></script>', head_add + '<script src="config.js"></script>', "config.js script tag")
html, n = re.subn(r"// TEST-HOOK-START.*?// TEST-HOOK-END\n", "", html, flags=re.S)
if n != 1:
    raise SystemExit("build failed: test hook markers not found")
sw_reg = """<script>
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
</script>
</body>"""
html = must_replace(html, "</body>", sw_reg, "</body>")
if "fonts.googleapis.com" in html or "cdn.jsdelivr.net" in html:
    raise SystemExit("build failed: an online link is still in index.html")
(OUT / "index.html").write_text(html, encoding="utf-8")

# ---- admin.html (admin panel; same local fonts, never cached offline) ----
adm = (ROOT / "admin.html").read_text(encoding="utf-8")
adm = re.sub(r'<link rel="preconnect" href="https://fonts.googleapis.com">\s*', "", adm)
adm = re.sub(r'<link href="https://fonts.googleapis.com/css2[^"]*" rel="stylesheet">',
             '<link rel="stylesheet" href="fonts/fonts.css">', adm)
if "fonts.googleapis.com" in adm:
    raise SystemExit("build failed: an online font link is still in admin.html")
(OUT / "admin.html").write_text(adm, encoding="utf-8")

# ---- offline worker with the full file list ----
assets = ["./", "./index.html"] + sorted(
    "./" + p.relative_to(OUT).as_posix() for p in OUT.rglob("*")
    if p.is_file() and p.name not in ("index.html", "netlify.toml", "admin.html"))
version = "mdr-" + time.strftime("%Y%m%d-%H%M%S")
sw = (WEB / "sw.js").read_text(encoding="utf-8")
sw = sw.replace("'__VERSION__'", json.dumps(version)).replace("__ASSETS__", json.dumps(assets, indent=2))
(OUT / "sw.js").write_text(sw, encoding="utf-8")

# ---- zip ----
if ZIP.exists():
    ZIP.unlink()
with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_DEFLATED) as z:
    for p in sorted(OUT.rglob("*")):
        if p.is_file():
            z.write(p, p.relative_to(OUT).as_posix())

size = sum(p.stat().st_size for p in OUT.rglob("*") if p.is_file())
print(f"built {OUT.name}: {len(assets)} cached files, {size/1024/1024:.2f} MB, version {version}")
print(f"zip:  {ZIP.name} ({ZIP.stat().st_size/1024/1024:.2f} MB)")
