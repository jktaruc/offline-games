import asyncio, base64, json, subprocess, sys, os
from playwright.async_api import async_playwright
OUT=os.environ.get('EUC_OUT','/tmp/ez/euc/out')  # serve a folder containing node_modules (three) and this folder as /euc; os.makedirs(OUT,exist_ok=True)
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8766','-d','/tmp/ez'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); await asyncio.sleep(1)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        await pg.goto('http://localhost:8766/euc/gen.html'); await pg.wait_for_function('window.ready===true',timeout=60000)
        names=['gum_tall','gum_med','gum_spread']; res={}
        for lo in [False,True]: res.update(await pg.evaluate('([n,l])=>run(n,l)',[names,lo]))
        for n,r in res.items():
            open(f'{OUT}/{n}.glb','wb').write(base64.b64decode(r['b64']))
            if r['prev']: open(f'{OUT}/{n}_prev.png','wb').write(base64.b64decode(r['prev'].split(',')[1]))
        print({n:r['tris'] for n,r in res.items()}, errs[:3]); await b.close()
    srv.terminate()
asyncio.run(main())
