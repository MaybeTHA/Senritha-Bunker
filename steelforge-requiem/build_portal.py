#!/usr/bin/env python3
"""Build the web-portal version (Y8 etc.) of Steelforge Requiem.

Reads index.html and writes portal/index.html with BUILD.portal = true:
co-op (needs an external peer-to-peer service) is hidden and the dev test
button never shows. Then zips it as portal/steelforge-requiem-portal.zip
for upload.

Usage:  python3 build_portal.py
"""
import os, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'index.html')
OUT_DIR = os.path.join(HERE, 'portal')
OUT = os.path.join(OUT_DIR, 'index.html')
ZIP = os.path.join(OUT_DIR, 'steelforge-requiem-portal.zip')

src = open(SRC, encoding='utf-8').read()
flag = 'var BUILD={portal:false};'
if src.count(flag) != 1:
    raise SystemExit('BUILD flag not found exactly once in index.html')
out = src.replace(flag, 'var BUILD={portal:true};')
out = out.replace("var dev=/[?&]dev=1/.test(location.search)||/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname)||location.protocol==='file:';",
                  "var dev=false;")
os.makedirs(OUT_DIR, exist_ok=True)
with open(OUT, 'w', encoding='utf-8') as f:
    f.write(out)
with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED) as z:
    z.write(OUT, 'index.html')
print('wrote', OUT, os.path.getsize(OUT), 'bytes')
print('wrote', ZIP, os.path.getsize(ZIP), 'bytes')
