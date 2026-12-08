#!/bin/sh
# Builds the Playgama Bridge archive (CrazyGames + GameDistribution): index.html at the zip root, only runtime files (needs python3).
#   sh tools/build-bridge.sh [out.zip] [unpacked-dir]      defaults: pg-world-bridge.zip  dist/bridge
# What it does (the game sources stay as they are; the changes live in the staged copy only):
#   - index.html: playgama-bridge.js becomes the first <script> in <head>; the game's <script> tags become window.PGW_SCRIPTS and are
#     loaded by js/platform/bridge_boot.js AFTER bridge.initialize() + the storage read (Bridge required startup order); GameDistribution/Bridge config is shipped next to it
#   - every `localStorage` in the game files is rewritten to PGW_STORE (saves go through bridge.storage; see bridge_boot.js)
# Checks: file names [A-Za-z0-9_.-], bundle size, no forbidden API / external URL / other SDK in the game code.
set -e
cd "$(dirname "$0")/.."
OUT=${1:-pg-world-bridge.zip}
DIR=${2:-dist/bridge}
python3 - "$OUT" "$DIR" <<'PY'
import os, re, sys, zipfile, shutil
out, dst = sys.argv[1], sys.argv[2]
shutil.rmtree(dst, ignore_errors=True); os.makedirs(dst)
files = ['LICENSES.md']
for top in ('css', 'js', 'fonts', 'sfx'):
    for root, _, fs in os.walk(top):
        for f in sorted(fs):
            if f != '.DS_Store': files.append(os.path.join(root, f))
bad = [f for f in files if any(not re.fullmatch(r'[A-Za-z0-9_.-]+', part) for part in f.split(os.sep))]
if bad: sys.exit('bad file names: %s' % bad)

# ---- index.html -> Bridge shell ----
html = open('index.html', encoding='utf-8').read()
scripts = re.findall(r'<script src="([^"]+)"></script>', html)
if not scripts or 'js/platform/platform.js' not in [s.split('?')[0] for s in scripts] or 'js/main.js' not in [s.split('?')[0] for s in scripts]: sys.exit('index.html: unexpected script list')
body_start = html.index('<body>')
head, body = html[:body_start], html[body_start:]
body = re.sub(r'<script src="[^"]+"></script>\n?', '', body)
lst = []
for s in scripts:
    lst.append(s)
    if s.split('?')[0] == 'js/platform/platform.js': lst.append('js/platform/bridge_adapter.js')
import json
inject = ('<script>window.PGW_BRIDGE=1;window.PGW_SCRIPTS=%s;</script>\n<script src="js/platform/bridge_boot.js"></script>\n' % json.dumps(lst, indent=0).replace('\n', ''))
body = body.replace('</body>', inject + '</body>')
head = head.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<!-- Playgama Bridge: the first script of the page, loaded normally (not async) -->\n<script src="playgama-bridge.js"></script>', 1)
head = head.replace('<html lang="ru">', '<html lang="en">', 1)   # English is the default / fallback language of the portals
head = head.replace('</head>', '<style>html:not(.pgw-ready) #loading{visibility:hidden}</style>\n</head>', 1)
if 'playgama-bridge.js' not in head or 'sdk.js' in head: sys.exit('index.html transform failed')
html_out = head + body

# ---- game files (localStorage -> PGW_STORE) ----
forbid = re.compile(r'sessionStorage|indexedDB|document\.cookie|navigator\.language|window\.open|YaGames|ysdk|ytgame|yandex|CrazyGames\.SDK|gdsdk|GD_OPTIONS|adsbygoogle|googlesyndication', re.I)
total = 0; big = []
def put(rel, data):
    p = os.path.join(dst, rel); os.makedirs(os.path.dirname(p) or '.', exist_ok=True)
    with open(p, 'wb') as f: f.write(data)
for f in files:
    data = open(f, 'rb').read()
    if f.endswith(('.js', '.html', '.css')):
        t = data.decode('utf-8')
        if f.endswith('.js') and f != 'js/platform/bridge_boot.js': t = re.sub(r'\blocalStorage\b', 'PGW_STORE', t)
        if f != 'js/platform/bridge_boot.js':   # the boot file is the one place that names the browser storage (fallback only)
            m = forbid.search(t)
            if m: sys.exit('forbidden "%s" in %s' % (m.group(0), f))
            for u in re.findall(r'https?://[^\s"\'<>)]+', t):
                if u != 'http://www.w3.org/2000/svg': sys.exit('external URL %s in %s' % (u, f))
        data = t.encode('utf-8')
    put(f, data)
put('index.html', html_out.encode('utf-8'))
shutil.copy('tools/bridge/playgama-bridge.js', os.path.join(dst, 'playgama-bridge.js'))
shutil.copy('tools/bridge/playgama-bridge-config.json', os.path.join(dst, 'playgama-bridge-config.json'))
cfg = json.load(open('tools/bridge/playgama-bridge-config.json'))
assert cfg['platforms']['game_distribution']['gameId'] == '5b453e42193741a6936ebe6381dc13f7', 'GameDistribution game id missing in the config'
MiB = 1024 * 1024
allf = []
for root, _, fs in os.walk(dst):
    for f in sorted(fs): allf.append(os.path.relpath(os.path.join(root, f), dst))
total = sum(os.path.getsize(os.path.join(dst, f)) for f in allf)
if total >= 300 * MiB: sys.exit('bundle too large')
if os.path.exists(out): os.remove(out)
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    z.write(os.path.join(dst, 'index.html'), 'index.html')
    for f in allf:
        if f != 'index.html': z.write(os.path.join(dst, f), f)
print(out, os.path.getsize(out) // 1024, 'KB zipped,', total // 1024, 'KB unpacked,', len(allf), 'files; unpacked copy in', dst)
for f in allf:
    if os.path.getsize(os.path.join(dst, f)) > 512 * 1024: print('  note: > 512 KiB:', f, os.path.getsize(os.path.join(dst, f)) // 1024, 'KB')
PY
