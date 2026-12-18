"""Playwright tests for Parramatta Park v3 (vertical slice).

Usage:  python3 tests/parramatta-park-v3/test_v3.py --browser chromium|webkit [--base http://localhost:8811] [--chrome /usr/bin/google-chrome]
Serves the repo itself when --base is omitted. Writes tests/parramatta-park-v3/results/<browser>/report.json and screenshots.
NOTE: mobile layouts here are *simulated* (device emulation). Nothing in this suite runs on a physical iPhone.
"""
import argparse, asyncio, json, os, subprocess, sys, time, traceback
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
ap = argparse.ArgumentParser()
ap.add_argument('--browser', default='chromium'); ap.add_argument('--base'); ap.add_argument('--chrome'); ap.add_argument('--only')
A = ap.parse_args()
OUT = HERE / 'results' / A.browser; OUT.mkdir(parents=True, exist_ok=True)
BASELINE = HERE / 'baseline' / A.browser
results, consoleErrors = [], []
IGNORE = ('favicon', 'GPU stall', 'Mismatch between texture format', 'deprecated', 'WebGL-', 'GL Driver', 'swiftshader', 'Automatic fallback to software')

def record(name, ok, detail=''):
    results.append({'test': name, 'ok': bool(ok), 'detail': detail}); print(('PASS ' if ok else 'FAIL ') + name + (' — ' + str(detail) if detail else ''), flush=True)

async def new_page(ctx_or_browser, **kw):
    ctx = await ctx_or_browser.new_context(**kw); pg = await ctx.new_page()
    pg.on('pageerror', lambda e: consoleErrors.append(f'pageerror: {e}'))
    pg.on('console', lambda m: consoleErrors.append(f'{m.type}: {m.text}') if m.type == 'error' and not any(s in m.text for s in IGNORE) else None)
    return ctx, pg

async def boot(pg, base, q='', timeout=150000):
    t0 = time.time(); await pg.goto(f'{base}/parramatta-park-v3/?autostart=1{q}')
    await pg.wait_for_function('window.PPV2 && (window.PPV2.started === true || window.PPV2.failed === true)', timeout=timeout)
    return time.time() - t0, await pg.evaluate('window.PPV2.started === true')

FREEZE = "()=>{const a=window.__app;a.renderer.setAnimationLoop(null);document.body.classList.add('noui')}"
def view_js(x, z, yaw, pitch, dist, tm):
    return f"""()=>{{const a=window.__app;a.setTime('{tm}',true);a.player.teleport({x},{z},{yaw});a.player.camPitch={pitch};a.player.camDist={dist};
      for(let k=0;k<8;k++)a.player.update(0.1,a.input,a.camera);a.trees.update(a.camera,1,true);if(a.grass)a.grass.update(a.player.pos);a.atmo.follow(a.player.pos,0.1,1);
      for(const p of a.people)p.m.visible=false;a.renderer.render(a.scene,a.camera);}}"""
VIEWS = [('v1_gatehouse_from_george_st', 506, 309, 1.31, 0.06, 8), ('v2_ogh_front', 268, 250, 1.31, 0.08, 7),
         ('v3_george_axis_path', 400, 283, 1.31, 0.1, 6), ('v4_river_footbridge', 215, 160, 0.1, 0.2, 8)]

def pixel_diff(a, b):
    from PIL import Image, ImageChops
    ia, ib = Image.open(a).convert('RGB'), Image.open(b).convert('RGB')
    if ia.size != ib.size: return 1.0
    d = ImageChops.difference(ia, ib).convert('L').point(lambda v: 255 if v > 40 else 0)
    return sum(d.histogram()[255:]) / (ia.size[0] * ia.size[1])

async def main():
    srv = None; base = A.base
    if not base:
        srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8811', '-d', str(ROOT)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1); base = 'http://localhost:8811'
    async with async_playwright() as p:
        bt = getattr(p, A.browser)
        launch = {'args': ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']} if A.browser == 'chromium' else {}
        if A.chrome and A.browser == 'chromium': launch['executable_path'] = A.chrome
        br = await bt.launch(**launch)
        perf = {}
        def want(n): return not A.only or n in A.only.split(',')
        # ---------------------------------------------------------------- desktop core
        try:
            ctx, pg = await new_page(br, viewport={'width': 1280, 'height': 760})
            await pg.add_init_script("try{if(!sessionStorage.getItem('seeded')){localStorage.setItem('ppark-stamps',JSON.stringify(['dairy','mays']));sessionStorage.setItem('seeded','1')}}catch(e){}")
            dt, ok = await boot(pg, base, '&q=medium')
            perf['time_to_interactive_s'] = round(dt, 1); record('initial load (medium)', ok, f'{dt:.1f}s to interactive (local server, software GL)')
            n = await pg.evaluate('window.__app.visited.size'); record('save migration: v1 stamps read from ppark-stamps', n >= 2, f'{n} stamps loaded')
            await pg.screenshot(path=str(OUT / 'desktop_start.png'))
            # walking with keyboard
            p0 = await pg.evaluate('[window.__app.player.pos.x, window.__app.player.pos.z]')
            await pg.evaluate(FREEZE); await pg.keyboard.down('KeyW'); await pg.evaluate('window.__app.step(75)'); await pg.keyboard.up('KeyW')
            p1 = await pg.evaluate('[window.__app.player.pos.x, window.__app.player.pos.z]')
            moved = ((p1[0] - p0[0]) ** 2 + (p1[1] - p0[1]) ** 2) ** .5; record('desktop: WASD walking', 2.5 < moved < 4.5, f'moved {moved:.1f} m in 2.5 s simulated (1.4 m/s target)')
            await pg.keyboard.down('ShiftLeft'); await pg.keyboard.down('KeyW'); await pg.evaluate('window.__app.step(45)')
            v = await pg.evaluate('window.__app.player.vel'); await pg.keyboard.up('KeyW'); await pg.keyboard.up('ShiftLeft')
            record('desktop: sprint (jog)', v > 2.0, f'{v:.2f} m/s')
            y0 = await pg.evaluate('window.__app.player.camYaw'); await pg.mouse.move(800, 400); await pg.mouse.down(); await pg.mouse.move(950, 400, steps=8); await pg.mouse.up(); await pg.evaluate('window.__app.step(1)')
            y1 = await pg.evaluate('window.__app.player.camYaw'); record('desktop: mouse-drag look', abs(y1 - y0) > 0.2, f'yaw changed {y1 - y0:.2f} rad')
            await pg.keyboard.press('KeyB'); await pg.keyboard.down('KeyW'); await pg.evaluate('window.__app.step(120)'); v = await pg.evaluate('window.__app.player.vel'); await pg.keyboard.up('KeyW')
            m = await pg.evaluate('window.__app.player.mode'); record('cycling mode', m == 'bike' and 3.5 < v < 6.5, f'mode {m}, {v:.2f} m/s (target 5.5)'); await pg.keyboard.press('KeyB')
            await pg.keyboard.press('KeyV'); fp = await pg.evaluate('window.__app.player.view'); await pg.keyboard.press('KeyV'); record('first-person toggle', fp == 'first')
            await pg.keyboard.press('KeyF'); await pg.evaluate('window.__app.step(45)'); cy = await pg.evaluate('window.__app.camera.position.y - window.__app.player.pos.y')
            av = await pg.evaluate('window.__app.player.view'); await pg.screenshot(path=str(OUT / 'aerial.png')); await pg.keyboard.press('KeyF')
            record('aerial navigation', av == 'aerial' and cy > 80, f'camera {cy:.0f} m above player')
            # stamps in the slice
            got = await pg.evaluate("""async()=>{const a=window.__app,ids=[];for(const l of a.data.landmarks){if(!a.inSlice(l.x,l.z))continue;ids.push(l.id);a.safeTeleport(l.x+2,l.z+2)||a.player.teleport(l.x,l.z);a.checkStamps();}
              return {ids, visited:[...a.visited], stored: JSON.parse(localStorage.getItem('ppark-stamps'))}}""")
            ok = all(i in got['visited'] and i in got['stored'] for i in got['ids'])
            record('landmark discovery: all stamps inside the slice', ok and len(got['ids']) == 5, f"slice stamps {got['ids']}; stored {len(got['stored'])}")
            await pg.evaluate("localStorage.setItem('ppark-stamps', JSON.stringify(['ogh','crescent','bath','boer','stones','dairy','river','george','mays','macq','roses','play']))")
            await pg.reload(); await pg.wait_for_function('window.PPV2.started===true', timeout=150000)
            n = await pg.evaluate('window.__app.visited.size'); await pg.click('#stampBtn'); txt = await pg.inner_text('#plist'); await pg.click('#passX')
            record('passport: all 12 stamps persist across reload', n == 12 and txt.count('✓') == 12, f'{n}/12 after reload')
            # time of day
            res = await pg.evaluate("()=>{const a=window.__app,o={};for(const t of ['morning','midday','golden','dusk','night']){a.setTime(t,true);o[t]=+a.atmo.night.toFixed(2)}return o}")
            record('day/night presets', res['midday'] < 0.05 and res['night'] > 0.95, json.dumps(res))
            # performance sample (software GL; NOT representative of real GPUs)
            await pg.evaluate("()=>{const a=window.__app;document.body.classList.remove('noui');a.renderer.setAnimationLoop(()=>a.frame())}"); await asyncio.sleep(8); info = await pg.evaluate("()=>{const a=window.__app,r=a.renderer.info;return {fps:+a.fps.toFixed(1),calls:r.render.calls,triangles:r.render.triangles,geometries:r.memory.geometries,textures:r.memory.textures,heapMB:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null,trees:a.trees.stats,pixelRatio:a.pr}}")
            perf['medium_desktop_swiftshader'] = info; record('perf sample captured', True, json.dumps(info))
            # fixed-camera screenshot regression
            await pg.evaluate(FREEZE); diffs = {}
            for name, x, z, yaw, pitch, dist in VIEWS:
                await pg.evaluate(view_js(x, z, yaw, pitch, dist, 'midday')); f = OUT / f'{name}.png'; await pg.screenshot(path=str(f))
                b = BASELINE / f'{name}.png'
                if b.exists(): diffs[name] = round(pixel_diff(f, b), 4)
            if diffs: record('screenshot regression vs baseline', all(v < 0.08 for v in diffs.values()), json.dumps(diffs))
            else: record('screenshot regression: baselines created (first run)', True, str(OUT))
            await ctx.close()
        except Exception as e: record('desktop suite crashed', False, traceback.format_exc()[-600:])
        # ---------------------------------------------------------------- simulated mobile (portrait + landscape, touch)
        for name, vp in [('mobile_portrait', {'width': 390, 'height': 844}), ('mobile_landscape', {'width': 844, 'height': 390})]:
            try:
                kw = {'viewport': vp, 'has_touch': True, 'device_scale_factor': 2}
                if A.browser == 'chromium': kw['is_mobile'] = True
                ctx, pg = await new_page(br, **kw)
                dt, ok = await boot(pg, base)
                pre = await pg.evaluate('window.__app.presetName')
                boxes = await pg.evaluate("""()=>['tl','mapWrap','act'].map(id=>{const r=document.getElementById(id).getBoundingClientRect();return {id,l:r.left,t:r.top,r:r.right,b:r.bottom}})""")
                inside = all(b['l'] >= 0 and b['t'] >= 0 and b['r'] <= vp['width'] + 1 and b['b'] <= vp['height'] + 1 for b in boxes)
                def ov(a, b): return not (a['r'] <= b['l'] or b['r'] <= a['l'] or a['b'] <= b['t'] or b['b'] <= a['t'])
                overlap = any(ov(boxes[i], boxes[j]) for i in range(3) for j in range(i + 1, 3))
                await pg.screenshot(path=str(OUT / f'{name}.png'))
                record(f'{name}: loads, auto preset, HUD inside viewport without overlap', ok and inside and not overlap, f'preset {pre}, {dt:.1f}s, boxes {boxes}')
                if name == 'mobile_portrait':
                    p0 = await pg.evaluate('[window.__app.player.pos.x, window.__app.player.pos.z]')
                    await pg.evaluate("""async()=>{const c=document.getElementById('c'),ev=(t,x,y)=>c.dispatchEvent(new PointerEvent(t,{pointerId:7,pointerType:'touch',clientX:x,clientY:y,bubbles:true,isPrimary:true}));
                      const a=window.__app;a.renderer.setAnimationLoop(null);ev('pointerdown',90,650);for(let i=0;i<10;i++){ev('pointermove',90,650-i*6)}a.step(75);ev('pointerup',90,590)}""")
                    p1 = await pg.evaluate('[window.__app.player.pos.x, window.__app.player.pos.z]'); mv = ((p1[0] - p0[0]) ** 2 + (p1[1] - p0[1]) ** 2) ** .5
                    record('touch: virtual joystick walking', mv > 1.0, f'moved {mv:.1f} m')
                    y0 = await pg.evaluate('window.__app.player.camYaw')
                    await pg.evaluate("""async()=>{const c=document.getElementById('c'),ev=(t,x,y)=>c.dispatchEvent(new PointerEvent(t,{pointerId:9,pointerType:'touch',clientX:x,clientY:y,bubbles:true}));
                      ev('pointerdown',300,400);for(let i=0;i<10;i++){ev('pointermove',300+i*10,400)}window.__app.step(1);ev('pointerup',400,400)}""")
                    await asyncio.sleep(0.3); y1 = await pg.evaluate('window.__app.player.camYaw'); record('touch: drag to look', abs(y1 - y0) > 0.2, f'{y1 - y0:.2f} rad')
                    await pg.evaluate("()=>{const r=document.getElementById('mini').getBoundingClientRect();window.__p0=[window.__app.player.pos.x,window.__app.player.pos.z];document.getElementById('mini').dispatchEvent(new MouseEvent('click',{clientX:r.left+r.width*0.35,clientY:r.top+r.height*0.6,bubbles:true}))}")
                    p2 = await pg.evaluate('[window.__app.player.pos.x, window.__app.player.pos.z]'); p0b = await pg.evaluate('window.__p0')
                    record('tap-to-travel from minimap', abs(p2[0] - p0b[0]) + abs(p2[1] - p0b[1]) > 20, f'{p0b} -> {[round(v) for v in p2]}')
                await ctx.close()
            except Exception: record(f'{name} crashed', False, traceback.format_exc()[-600:])
        # ---------------------------------------------------------------- Wild mode: grey-headed flying-fox
        try:
            ctx, pg = await new_page(br, viewport={'width': 1100, 'height': 680})
            dt, ok = await boot(pg, base, '&q=medium')
            await pg.evaluate(FREEZE); await pg.evaluate("document.body.classList.remove('noui')")
            stamps0 = await pg.evaluate("localStorage.getItem('ppark-stamps')")
            await pg.click('#bWild'); n = await pg.locator('#wildList .animal').count(); en = await pg.locator('#wildList .animal:not([disabled])').count()
            await pg.click('#wildList .animal[data-id=ghff]')
            st = await pg.evaluate("[document.body.classList.contains('wild'), window.__app.wild.active, window.__app.wild.state]")
            record('wild: animal picker opens flying-fox mode (others marked coming soon)', n == 3 and en == 1 and st == [True, True, 'roost'], f'{n} animals, {en} playable, {st}')
            await pg.keyboard.down('Space'); await pg.evaluate('window.__app.step(150)'); await pg.keyboard.up('Space')
            f = await pg.evaluate("(()=>{const w=window.__app.wild;return [w.state,+(w.pos.y-window.__app.H(w.pos.x,w.pos.z)).toFixed(1),+w.speed.toFixed(1),+w.energy.toFixed(1),+w.dist.toFixed(0)]})()")
            record('wild: hold flap to take off and fly at a realistic speed', f[0] == 'fly' and f[2] > 4.5 and f[2] < 12 and f[4] > 25, f'state, height above ground, m/s, energy, metres: {f}')
            g = await pg.evaluate("""(()=>{const w=window.__app.wild,I=window.__app.input;const gums=w.food.filter(x=>x.kind==='gum').slice(0,2);let out=[];
              for(const t of gums){w.pos.set(t.c.x+t.R+6,t.c.y,t.c.z);w.yaw=Math.PI/2;w.pitch=0;w.speed=6;w.state='fly';
                let i=0;while(w.state!=='feed'&&i++<120)window.__app.step(1);const fed=w.state;window.__app.step(100);out.push([fed,t.visited,w.state]);}
              return {out,nectar:w.nectar,poll:w.pollinated.size}})()""")
            record('wild: landing in blossom feeds, and carrying pollen to a 2nd gum pollinates', g['out'][0][:2] == ['feed', True] and g['out'][1][:2] == ['feed', True] and g['poll'] == 2 and g['nectar'] >= 6, str(g))
            c = await pg.evaluate("""(()=>{const w=window.__app.wild,a=window.__app;const b=a.airColliders.find(b=>b.top-a.H(b.x0,b.z0)>9);const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;
              w.pos.set(b.x0-8,a.H(b.x0,cz)+4,cz);w.yaw=-Math.PI/2;w.pitch=0;w.speed=7;w.state='fly';let inside=0;
              for(let i=0;i<90;i++){a.step(1);if(w.pos.y<b.top&&w.pos.x>b.x0+0.5&&w.pos.x<b.x1-0.5&&w.pos.z>b.z0+0.5&&w.pos.z<b.z1-0.5&&a.wild.state==='fly'&&__pip(w.pos.x,w.pos.z,b.poly))inside++;}
              return [a.airColliders.length,inside]})()""".replace('__pip', "((x,z,poly)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const[xi,zi]=poly[i],[xj,zj]=poly[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c})"))
            record('wild: buildings block flight below roof height', c[0] > 10 and c[1] == 0, f'{c[0]} building prisms, frames inside: {c[1]}')
            e = await pg.evaluate("""(()=>{const w=window.__app.wild,a=window.__app;w.t=420*0.85;w.pos.set(372,a.H(372,-472)+12,-472);w.state='fly';w.speed=6;a.step(3);
              return [w.over,document.getElementById('wildEnd').classList.contains('on'),document.getElementById('wildEndBody').textContent.slice(0,60),JSON.parse(localStorage.getItem('ppark-v3-wild')||'{}').score]})()""")
            await pg.screenshot(path=str(OUT / 'wild_end.png'))
            await pg.click('#wildBack')
            back = await pg.evaluate("[document.body.classList.contains('wild'),window.__app.wild.active,window.__app.player.person.visible,localStorage.getItem('ppark-stamps')]")
            record('wild: return to camp at dawn ends the night, saves best score, back to walking', e[0] and e[1] and ('Home safe' in e[2] or 'great night' in e[2]) and bool(e[3]) and back[:3] == [False, False, True], f'{e} -> {back[:3]}')
            record('wild: passport stamps unchanged by wild mode', back[3] == stamps0)
            await ctx.close()
        except Exception: record('wild mode crashed', False, traceback.format_exc()[-600:])
        try:   # direct link + simulated phone: big FLAP button drives flight
            ctx, pg = await new_page(br, viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, device_scale_factor=2)
            dt, ok = await boot(pg, base, '&wild=ghff')
            await pg.evaluate(FREEZE); await pg.evaluate("document.body.classList.remove('noui')")
            box = await pg.locator('#wildFlap').bounding_box(); hud = await pg.locator('#wildHud').bounding_box(); mini = await pg.locator('#mapWrap').bounding_box()
            await pg.dispatch_event('#wildFlap', 'pointerdown'); await pg.evaluate('window.__app.step(90)'); await pg.dispatch_event('#wildFlap', 'pointerup')
            s = await pg.evaluate("[window.__app.wild.active,window.__app.wild.state,+window.__app.wild.dist.toFixed(0)]")
            await pg.evaluate("(()=>{const a=window.__app;a.wild.updateCamera(0.1,a.input);a.renderer.render(a.scene,a.camera)})()"); await pg.screenshot(path=str(OUT / 'wild_mobile_portrait.png'))
            overlap = not (hud['x'] + hud['width'] <= mini['x'] or mini['x'] + mini['width'] <= hud['x'] or hud['y'] + hud['height'] <= mini['y'] or mini['y'] + mini['height'] <= hud['y'])
            record('wild (simulated iPhone portrait): ?wild=ghff link, FLAP button flies, HUD clear of minimap', ok and s[0] and s[1] == 'fly' and s[2] > 10 and box['width'] >= 70 and not overlap, f'{s}, flap {box["width"]:.0f}px, overlap={overlap}')
            await ctx.close()
        except Exception: record('wild mobile crashed', False, traceback.format_exc()[-600:])
        # ---------------------------------------------------------------- graphics presets
        for q in ['low', 'high', 'ultra']:
            try:
                ctx, pg = await new_page(br, viewport={'width': 1000, 'height': 620})
                dt, ok = await boot(pg, base, f'&q={q}'); name = await pg.evaluate('window.__app.presetName'); await asyncio.sleep(3)
                fps = await pg.evaluate('window.__app.fps'); perf[f'{q}_swiftshader_fps'] = round(fps, 1)
                record(f'graphics preset {q}', ok and name == q, f'{dt:.1f}s, {fps:.1f} fps (software GL)'); await ctx.close()
            except Exception: record(f'preset {q} crashed', False, traceback.format_exc()[-400:])
        # ---------------------------------------------------------------- loading failures
        try:   # transient failure: first request for a texture fails, retry succeeds
            ctx, pg = await new_page(br, viewport={'width': 900, 'height': 560}); hits = {'n': 0}
            async def flaky(route):
                hits['n'] += 1
                await (route.abort() if hits['n'] == 1 else route.continue_())
            await pg.route('**/assets/tex/512/grass_d.jpg*', flaky)
            dt, ok = await boot(pg, base, '&q=medium'); record('asset load retry after transient failure', ok and hits['n'] >= 2, f'{hits["n"]} requests'); await ctx.close()
        except Exception: record('retry test crashed', False, traceback.format_exc()[-400:])
        try:   # permanent failure: must show an error with Retry / Low quality / 2D map — never an endless spinner
            ctx, pg = await new_page(br, viewport={'width': 900, 'height': 560})
            await pg.route('**/data/terrain_slice.bin*', lambda r: r.abort())
            await pg.goto(f'{base}/parramatta-park-v3/?autostart=1')
            await pg.wait_for_function('window.PPV2.failed===true', timeout=90000)
            vis = await pg.evaluate("[!document.getElementById('ldRetry').hidden,!document.getElementById('ldLow').hidden,document.getElementById('ldStatus').textContent]")
            await pg.click('#ldMap'); fb = await pg.is_visible('#fallback')
            await pg.screenshot(path=str(OUT / 'load_failure.png'))
            record('permanent asset failure shows error, retry and 2D map', vis[0] and vis[1] and fb, str(vis)); await ctx.close()
            consoleErrors[:] = [e for e in consoleErrors if 'terrain_slice' not in e and 'Could not load' not in e and 'ERR_FAILED' not in e]
        except Exception: record('failure test crashed', False, traceback.format_exc()[-400:])
        # ---------------------------------------------------------------- WebGL fallback
        try:
            ctx, pg = await new_page(br, viewport={'width': 600, 'height': 800})
            await pg.add_init_script("HTMLCanvasElement.prototype.getContext=(function(o){return function(t,...a){return /webgl/.test(t)?null:o.call(this,t,...a)}})(HTMLCanvasElement.prototype.getContext)")
            await pg.goto(f'{base}/parramatta-park-v3/'); await pg.wait_for_selector('#fallback.on', timeout=20000); await asyncio.sleep(1.5)
            items = await pg.locator('#fallback li').count(); svg = await pg.locator('#fallback svg').count()
            await pg.screenshot(path=str(OUT / 'webgl_fallback.png'), full_page=True)
            record('no WebGL: accessible 2D map with all 12 landmarks', items == 12 and svg == 1, f'{items} landmarks, map {svg}'); await ctx.close()
        except Exception: record('fallback test crashed', False, traceback.format_exc()[-400:])
        # ---------------------------------------------------------------- offline (service worker cache)
        if A.browser == 'chromium':
            try:
                ctx, pg = await new_page(br, viewport={'width': 900, 'height': 560})
                dt, ok = await boot(pg, base, '&q=medium')
                await pg.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.controller !== undefined", timeout=20000)
                await pg.evaluate("navigator.serviceWorker.ready"); await asyncio.sleep(8)
                await pg.reload(); await pg.wait_for_function('window.PPV2.started===true', timeout=150000)   # now controlled by SW
                await ctx.set_offline(True); await pg.reload()
                await pg.wait_for_function('window.PPV2.started===true || window.PPV2.failed===true', timeout=150000)
                ok2 = await pg.evaluate('window.PPV2.started===true'); record('offline: restarts from cache with network disabled', ok2); await ctx.close()
            except Exception: record('offline test failed', False, traceback.format_exc()[-400:])
        await br.close()
    if srv: srv.terminate()
    errs = sorted(set(consoleErrors)); record('no unexpected console errors', not errs, errs[:8])
    json.dump({'browser': A.browser, 'when': time.strftime('%Y-%m-%d %H:%M'), 'note': 'Software-rendered headless browser; mobile cases are emulated, not physical devices.',
               'results': results, 'perf': perf}, open(OUT / 'report.json', 'w'), indent=1)
    print(f"\n{sum(r['ok'] for r in results)}/{len(results)} passed"); sys.exit(0 if all(r['ok'] for r in results) else 1)
asyncio.run(main())
