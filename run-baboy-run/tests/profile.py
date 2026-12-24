"""Isolated four-doll WebGL profile. Serve /offline-games/ first."""
import os,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
code=subprocess.check_output(['node_modules/.bin/esbuild','tests/profile.js','--bundle','--format=esm','--minify'],cwd=root)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-precise-memory-info'])
    page=browser.new_page(viewport=dict(width=844,height=390),is_mobile=True,has_touch=True)
    page.route('**/fiesta.js',lambda route:route.fulfill(body=code,content_type='text/javascript'))
    page.on('pageerror',lambda e:print(e.stack,flush=True))
    page.goto(os.environ.get('GAME_URL','http://127.0.0.1:3100/offline-games/run-baboy-run/'))
    page.wait_for_function('!!globalThis.result',timeout=60000)
    result=page.evaluate('result')
    print(result)
    assert result['dolls']==4
    page.screenshot(path=str(Path(os.environ.get('EVIDENCE','/workspace'))/'stress.png'))
