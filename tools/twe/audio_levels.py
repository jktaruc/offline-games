#!/usr/bin/env python3
"""Render every synthesised Through Wild Eyes v3 sound offline (OfflineAudioContext, default levels) and print its peak, loudest 50 ms and
average level in dBFS, loudest first. Used to set the MIX factors in js/sound.js (Phase 9). Usage: python3 tools/twe/audio_levels.py"""
import asyncio, subprocess, sys, json
from playwright.async_api import async_playwright
ROOT=sys.argv[1] if len(sys.argv)>1 else str(__import__('pathlib').Path(__file__).resolve().parents[2]); PORT='8846'
srv = subprocess.Popen([sys.executable,'-m','http.server',PORT,'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
JS = """async () => { const M = await import('/through-wild-eyes-v3/js/sound.js'); const out = {};
  const T = { screech: v => v.screech(0, 1), laugh: v => v.laugh(1, 0, 1, 1), quack: v => v.quack(1, 3), croak: v => v.croak(1), chatter: v => v.chatter(0, 1), growl: v => v.growl(1), peep: v => v.peep(0.4),
    bark: v => v.bark(1), thunder: v => v.thunder(1), splash: v => v.splash(), grip: v => v.grip(), leaves: v => v.leaves(), wing: v => v.wing('cockatoo', 1), step: v => v.step('cockatoo'), rummage: v => v.rummage() };
  for (const [k, f] of Object.entries(T)) { const off = new OfflineAudioContext(2, 44100 * 4, 44100), v = new M.Voices({ ctx: off, master: off.destination }); v.levels = { effects: 0.8, calls: 0.8 }; f(v);
    const b = await off.startRendering(), d = b.getChannelData(0); let pk = 0, ss = 0, n = 0; const win = 2205;
    for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i])); let loud = 0; for (let i = 0; i + win <= d.length; i += win) { let s = 0; for (let j = i; j < i + win; j++) s += d[j] * d[j]; const r = Math.sqrt(s / win); if (r > pk * 0.1) { ss += r * r; n++; } loud = Math.max(loud, r); }
    const db = x => x > 0 ? +(20 * Math.log10(x)).toFixed(1) : -120; out[k] = { peak: db(pk), rms: db(n ? Math.sqrt(ss / n) : 0), loud50ms: db(loud), secs: +(n * win / 44100).toFixed(2) }; }
  return out; }"""
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        ctx = await br.new_context(viewport={'width':800,'height':500}); pg = await ctx.new_page()
        await pg.goto(f'http://127.0.0.1:{PORT}/through-wild-eyes-v3/?fallback=1'); await pg.wait_for_timeout(1500)
        r = await pg.evaluate(JS)
        for k, v in sorted(r.items(), key=lambda kv: -kv[1]['loud50ms']): print(f"{k:8} peak {v['peak']:6} dB  loudest 50 ms {v['loud50ms']:6} dB  avg {v['rms']:6} dB  over {v['secs']} s")
        await br.close()
try: asyncio.run(main())
finally: srv.kill()
