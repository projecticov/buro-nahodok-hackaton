#!/usr/bin/env python3
"""Build the GitHub Pages artifact without publishing Worker source or secrets."""
from pathlib import Path
import os, shutil
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'site'
if OUT.exists(): shutil.rmtree(OUT)
OUT.mkdir(parents=True)
FILES = [
    'index.html','styles.css','material.css','content.js','rauka-content.js',
    'api-config.js','adaptive.js','app.js','manifest.webmanifest','icon.svg',
    'icon-192.png','icon-512.png','sw.js'
]
for name in FILES: shutil.copy2(ROOT/name, OUT/name)
shutil.copytree(ROOT/'rauka-source', OUT/'rauka-source')
api = os.environ.get('API_BASE_URL','').strip().rstrip('/') or 'https://detektiv-smyslov-api.warfacewtat.workers.dev'
# API_BASE_URL is a public URL, not a credential. JSON encoding prevents JS injection.
import json
(OUT/'api-config.js').write_text('window.DETECTIVE_API_BASE = '+json.dumps(api)+';\n',encoding='utf-8')
(OUT/'.nojekyll').write_text('',encoding='utf-8')
print(f'Built Pages artifact: {OUT} ({sum(1 for p in OUT.rglob("*") if p.is_file())} files); AI endpoint: {api or "not configured"}')
