"""Real-time Playwright renderer diagnostics. Optional --soak runs ten wall-clock minutes."""
from playwright.sync_api import sync_playwright
import os, sys, json, time
engine=sys.argv[1]
soak="--soak" in sys.argv
with sync_playwright() as api:
    browser=getattr(api,engine).launch(executable_path=os.getenv(engine.upper()),
        args=["--enable-unsafe-swiftshader"] if engine=="chromium" else [])
    p=browser.new_page(is_mobile=True,has_touch=True,viewport=dict(width=390,height=844),device_scale_factor=1)
    p.set_default_timeout(75000)
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.on("crash",lambda _:errors.append("crash"))
    p.goto(os.getenv("TWE_URL","http://localhost:3000/through-wild-eyes/"))
    js=p.evaluate
    js("""()=>{
        window.samples=[];window.prevTick=0;
        requestAnimationFrame(function record(t){
          const live=window.flightReady!==false && !document.getElementById('hud').hidden && !document.querySelector('dialog').open;
          if(prevTick && live) samples.push(t-prevTick);
          prevTick=live?t:0;
          requestAnimationFrame(record);
        });
    }""")
    def sample(label):
        result=js("""()=>{
          const r=park.renderer, gl=r.getContext(), values=samples.splice(0).sort((a,b)=>a-b);
          const buffers=new Set(), tex=new Set();
          const add=t=>{ if(t?.isTexture && t.image?.width) tex.add(t); };
          park.scene.traverse(o=>{
            if(o.geometry){
              for(const a of [...Object.values(o.geometry.attributes),o.geometry.index,o.instanceMatrix,o.instanceColor])
                if(a?.array) buffers.add(a.array.buffer);
            }
            if(!o.material) return;
            for(const m of Array.isArray(o.material)?o.material:[o.material]){
              for(const t of Object.values(m)) add(t);
              for(const u of Object.values(m.uniforms||{}))add(u.value);
            }
          });
          const sz=[...tex].reduce((a,t)=>a+t.image.width*t.image.height*4*(t.generateMipmaps?4/3:1),0);
          const sum=values.reduce((a,v)=>a+v,0);
          return {q:loadedQuality,buffer:[world.width,world.height],...r.info.memory,rigs:park.rigs.size,
            programs:r.info.programs.length,calls:r.info.render.calls,triangles:r.info.render.triangles,
            MiB_buffers:+([...buffers].reduce((n,b)=>n+b.byteLength,0)/1048576).toFixed(2),
            MiB_texture_estimate:+(sz/1048576).toFixed(2),frames:values.length,
            over50ms:values.filter(x=>x>50).length,meanHz:+(values.length*1000/sum).toFixed(2),
            p95ms:Math.round(values[Math.floor(.95*values.length)]||0),lost:gl.isContextLost()};
        }""")
        print(label,json.dumps(result),flush=True)
        assert not result["lost"] and not errors,errors
        return result
    def select(animal):
        p.tap("#"+animal)
        p.wait_for_selector("#hud[data-species="+animal+"]")
        p.wait_for_function("park.renderer.info.render.frame>=2")
    if soak:
        p.tap("#duck")
        p.wait_for_selector("#hud[data-state=Swimming]")
        if p.is_visible("#skipLesson"):p.tap("#skipLesson")
        p.tap("#cue")
        p.wait_for_function("book.duck.meals===1")
        p.tap("#cue")
        start=time.monotonic()
        for j in range(1,11):
            p.wait_for_timeout(max(0,60000*j-1000*(time.monotonic()-start)))
            assert js("active && !sheet.open && !document.hidden")
            result=sample("minute "+str(j))
            assert result["frames"]>0
            if j in [1,3,5,7,9]:p.tap("#camera")
            if j in [2,6,8]:p.tap("#cue")
            if j==4:p.set_viewport_size(dict(width=844,height=390))
            if j==7:p.set_viewport_size(dict(width=390,height=844))
        print("Wall time",round(time.monotonic()-start,1))
    else:
        p.tap("#roam")
        rounds=[]
        for j in range(4):
            for animal in ["cockatoo","duck","fox"]:
                select(animal)
                p.wait_for_timeout(1400)
                got=sample(str(j)+" "+animal)
                p.tap("#pause")
                p.tap("#home")
            rounds.append(got)
        for key in ["rigs","geometries","textures","programs"]:
            assert rounds[-1][key] <= rounds[1][key]+1, (key,rounds)
    print(engine,browser.version,"PASS")
    browser.close()
