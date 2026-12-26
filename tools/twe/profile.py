"""Run from the repository root with Python Playwright and Chromium/SwiftShader."""
import asyncio, json, subprocess, sys, time, statistics
from playwright.async_api import async_playwright
init = """(() => {
 const raf=window.requestAnimationFrame.bind(window);
 const stats=window.probe={frames:[], busy:[]};
 window.requestAnimationFrame=fn=>raf(ts=>{
   const g=window.__twe;
   if(!g||!g.started||!g.renderer||stats.done) return fn(ts);
   const r=g.renderer;
   r.info.autoReset=false;r.info.reset();
   const start=performance.now();fn(ts);
   if(!r.info.render.calls)return;
   const gl=r.getContext();
   if(!stats.first){
     gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
     stats.first=performance.now();stats.ready=TWE.tReady;
     stats.preset=g.presetName;stats.build=TWE.build;stats.size=[gl.drawingBufferWidth,gl.drawingBufferHeight];
     stats.renderer=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL || gl.RENDERER);
   }
   const list=stats.frames.length<16?stats.frames:stats.busy;
   list.push([start,r.info.render.calls,r.info.render.triangles,performance.now()-start]);
   if(stats.frames.length===16&&stats.busy.length===0) {
     stats.tree=g.W.trees.stats;stats.ratio=g.pr;
     stats.heap=performance.memory.usedJSHeapSize;
     g.setMode('sandbox',{cfg:{...g.sandboxDefaults(),wildlife:'busy'}});
   }
   if(stats.busy.length>=8){stats.done=true;r.setAnimationLoop(null);}
 });
})()"""
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path=sys.argv[1],args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-precise-memory-info'])
  print('Chromium',b.version,flush=True)
  for label,w,h,d in [('desktop',1280,720,1),('phone',390,844,2),('ipad',768,1024,2)]:
   for q in ['low','medium','high']:
    name=label+'-'+q
    if sys.argv[3:] and name not in sys.argv[3:]: continue
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=d,is_mobile=d>1,has_touch=d>1,service_workers='block')
    pg=await ctx.new_page()
    await pg.add_init_script(init)
    pg.on('pageerror',lambda e:print(name,e,flush=True))
    pg.on('console',lambda e:print(e.text[:150],flush=True) if e.type=='error' else None)
    await pg.goto('http://127.0.0.1:8833/through-wild-eyes-v3/?q='+q+'&autostart=1')
    try:
     await pg.wait_for_function('probe.done||window.TWE?.failed',timeout=300000,polling=300)
     m=await pg.evaluate('probe')
     assert m.get('done'), await pg.locator('#ldDetail').inner_text()
     def med(k,start):
      a=m[k][start:]
      return [round(statistics.median([s[0]-r[0] for r,s in zip(a,a[1:])]),2)]+[int(statistics.median([f[i] for f in a])) for i in [1,2,3]]
     r=[name,round(m['first']/1000,2),round(m['heap']/1048576,1),med('frames',4),med('busy',2),m['tree'],m['size']]
     print(r,flush=True)
     with open(sys.argv[2],'a') as f:f.write(json.dumps(dict(name=name,summary=r,**m))+'\n')
    finally: await ctx.close()
  await b.close()
if __name__=='__main__':
 server=subprocess.Popen([sys.executable,'-m','http.server','8833','--bind','127.0.0.1'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 try: time.sleep(.3);asyncio.run(main())
 finally:server.terminate()
