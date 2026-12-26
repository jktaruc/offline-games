#!/usr/bin/env python3
"""Through Wild Eyes v3 performance measurements (emulated devices in headless Chromium).

For each viewport (desktop, phone, iPad) and preset (low, medium, high) it records:
  * load time to the first playable frame (navigation start until the game reports started),
  * 20 s of real frames during the built-in benchmark flight (?bench=1: the cockatoo round the Flight Lab course,
    wildlife off); the software renderer is too slow to wait for the whole benchmark,
  * a busy scene: Sandbox with busy wildlife and busy people on the open lawns, 20 s of real frames,
  * draw calls, triangles, textures and geometries, and the JS heap.

Every figure is EMULATED: headless Chromium renders with SwiftShader on the CPU, so absolute frame rates are far
below a real phone's GPU. Use the numbers to compare presets and before/after changes, not as device results.
Loading uses a throttled network (10 Mbit/s down, 100 ms round trip) so load times are comparable between runs.

Usage: python3 tools/twe/perf_baseline.py [--out results.json] [--only desktop:low,phone:medium] [--chrome PATH]
"""
import argparse, asyncio, json, subprocess, sys, time
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[2]
PORT = 8833
VIEWPORTS = {
    'desktop': dict(viewport={'width': 1280, 'height': 720}, device_scale_factor=1),
    'phone': dict(viewport={'width': 390, 'height': 844}, device_scale_factor=3, is_mobile=True, has_touch=True),
    'ipad': dict(viewport={'width': 1024, 'height': 768}, device_scale_factor=2, is_mobile=True, has_touch=True),
}
PRESETS = ['low', 'medium', 'high']

FRAMES_JS = """(secs) => new Promise(res => { const t = []; let last = performance.now(); const end = last + secs * 1000;
  const f = now => { t.push(now - last); last = now; if (now < end) requestAnimationFrame(f); else { t.sort((a, b) => a - b); const q = k => t[Math.floor(k * (t.length - 1))];
    res({ frames: t.length, medianMs: +q(0.5).toFixed(1), p95Ms: +q(0.95).toFixed(1), p99Ms: +q(0.99).toFixed(1), medianFps: +(1000 / q(0.5)).toFixed(1) }); } };
  requestAnimationFrame(f); })"""
INFO_JS = """(() => { const g = window.__twe, R = g.renderer, r = R.info, m = performance.memory || {};
  r.autoReset = false; r.reset(); g.W.render(0.016); const calls = r.render.calls, tris = r.render.triangles; r.autoReset = true;   // every pass of one frame (shadows, post-processing)
  return { drawCalls: calls, triangles: tris, textures: r.memory.textures, geometries: r.memory.geometries,
    heapMB: m.usedJSHeapSize ? +(m.usedJSHeapSize / 1048576).toFixed(1) : null, pixelRatio: +g.pr.toFixed(2), preset: g.presetName }; })()"""
BUSY_JS = """(() => { const g = window.__twe; document.getElementById('summary')?.classList.remove('on');
  g.setMode('sandbox', { cfg: { species: 'cockatoo', start: 'home', time: 'midday', flow: false, weather: 'calm', needs: 'off', wildlife: 'busy', people: 'busy', food: 'normal', assist: true } });
  g.animal.placeOnGround(340, 205, 0.6); g.rig.set('third'); return g.mode; })()"""


async def measure(pg, vp, preset, chrome_flags):
    url = f'http://127.0.0.1:{PORT}/through-wild-eyes-v3/?autostart=1&q={preset}&nocache=1'
    out = {'viewport': vp, 'preset': preset, 'emulated': True}
    cdp = await pg.context.new_cdp_session(pg)
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 100, 'downloadThroughput': 10e6 / 8, 'uploadThroughput': 3e6 / 8})
    t0 = time.time()
    await pg.goto(url + '&bench=1')
    await pg.wait_for_function('window.TWE && (window.TWE.started===true||window.TWE.failed===true)', timeout=300000)
    out['loadSeconds'] = round(time.time() - t0, 1)
    out['failed'] = await pg.evaluate('!!window.TWE.failed')
    if out['failed']:
        return out
    await cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 0, 'downloadThroughput': -1, 'uploadThroughput': -1})
    await pg.wait_for_timeout(5000)              # the benchmark is flying; let dynamic resolution settle
    out['flight'] = await pg.evaluate(FRAMES_JS, 20)
    out['flight'].update(await pg.evaluate(INFO_JS))
    await pg.evaluate(BUSY_JS)
    await pg.wait_for_timeout(5000)              # let the scene settle (people arrive, dynamic resolution adjusts)
    out['busy'] = await pg.evaluate(FRAMES_JS, 20)
    out['busy'].update(await pg.evaluate(INFO_JS))
    return out


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=str(ROOT / 'tests/through-wild-eyes-v3/results/perf_baseline.json'))
    ap.add_argument('--only', default='')
    ap.add_argument('--chrome', default='/usr/bin/google-chrome')
    a = ap.parse_args()
    runs = [(v, p) for v in VIEWPORTS for p in PRESETS]
    if a.only:
        want = set(a.only.split(','))
        runs = [r for r in runs if f'{r[0]}:{r[1]}' in want]
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    results = []
    try:
        async with async_playwright() as p:
            flags = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info']
            br = await p.chromium.launch(executable_path=a.chrome, args=flags)
            for vp, preset in runs:
                ctx = await br.new_context(**VIEWPORTS[vp])
                pg = await ctx.new_page()
                await pg.add_init_script('window.__TWE_NO_TIPS = true')
                try:
                    r = await measure(pg, vp, preset, flags)
                except Exception as e:  # keep going; record the failure
                    r = {'viewport': vp, 'preset': preset, 'error': str(e)[:300]}
                results.append(r)
                print(json.dumps(r), flush=True)
                await ctx.close()
            await br.close()
    finally:
        srv.kill()
    Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    Path(a.out).write_text(json.dumps(results, indent=1))
    print('wrote', a.out)

if __name__ == '__main__':
    asyncio.run(main())
