#!/bin/sh
# Builds the Yandex Games archive: index.html at the zip root, only runtime files (needs python3).
set -e
cd "$(dirname "$0")/.."
OUT=${1:-dead-signal-yandex.zip}
python3 - "$OUT" <<'PY'
import os, sys, zipfile
out = sys.argv[1]
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    z.write('index.html')
    z.write('LICENSES.md')
    for top in ('css', 'js', 'fonts', 'sfx'):
        for root, _, files in os.walk(top):
            for f in sorted(files):
                if f != '.DS_Store': z.write(os.path.join(root, f))
print(out, os.path.getsize(out) // 1024, 'KB')
PY
