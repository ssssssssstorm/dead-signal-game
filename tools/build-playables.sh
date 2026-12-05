#!/bin/sh
# Builds the YouTube Playables archive: index.html at the zip root, only runtime files (needs python3).
# Checks the Playables limits: file names [A-Za-z0-9_.-], every file < 30 MiB, whole bundle < 30 MiB,
# and that no forbidden API / external URL slipped into the shipped code.
set -e
cd "$(dirname "$0")/.."
OUT=${1:-pg-world-playables.zip}
python3 - "$OUT" <<'PY'
import os, re, sys, zipfile
out = sys.argv[1]
files = ['index.html', 'LICENSES.md']
for top in ('css', 'js', 'fonts', 'sfx'):
    for root, _, fs in os.walk(top):
        for f in sorted(fs):
            if f != '.DS_Store': files.append(os.path.join(root, f))
bad = [f for f in files if any(not re.fullmatch(r'[A-Za-z0-9_.-]+', part) for part in f.split(os.sep))]
if bad: sys.exit('bad file names: %s' % bad)
MiB = 1024 * 1024
total = sum(os.path.getsize(f) for f in files)
big = [(f, os.path.getsize(f)) for f in files if os.path.getsize(f) > 512 * 1024]
if any(s >= 30 * MiB for _, s in big) or total >= 30 * MiB: sys.exit('bundle too large')
forbid = re.compile(r'localStorage|sessionStorage|navigator\.language|visibilitychange|window\.open|yandex|YaGames', re.I)
for f in files:
    if f.endswith(('.js', '.html', '.css')):
        t = open(f, encoding='utf-8').read()
        m = forbid.search(t)
        if m: sys.exit('forbidden "%s" in %s' % (m.group(0), f))
        for u in re.findall(r'https?://[^\s"\'<>)]+', t):
            if u not in ('https://www.youtube.com/game_api/v1', 'http://www.w3.org/2000/svg'): sys.exit('external URL %s in %s' % (u, f))
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for f in files: z.write(f)
print(out, os.path.getsize(out) // 1024, 'KB zipped,', total // 1024, 'KB unpacked,', len(files), 'files')
for f, s in big: print('  note: > 512 KiB:', f, s // 1024, 'KB')
PY
