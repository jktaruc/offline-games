"""Controller CPU time at simulated 30 fps without GL work or shader compilation."""
import os
from driver import instrument
from playwright.sync_api import sync_playwright

with sync_playwright() as api:
    b=api.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=["--enable-unsafe-swiftshader"])
    p=b.new_page(service_workers="block",is_mobile=True,has_touch=True,viewport=dict(width=390,height=844))
    p.set_default_timeout(60000)
    instrument(p)
    p.goto("http://localhost:3000/through-wild-eyes/")
    for animal in ["cockatoo","fox","duck"]:
        p.tap("#"+animal)
        p.wait_for_selector("#hud[data-species="+animal+"]")
        if p.is_visible("#skipLesson"):p.tap("#skipLesson")
        if animal=="duck":p.tap("#cue")
        else:p.tap("#flap")
        print(animal,p.evaluate("""()=>{
          const buckets=[];
          for(let k=0;k<61;k++){
            const t=performance.now();
            for(let i=0;i<30;i++)sim.step(1/30,1/30);
            if(k)buckets.push((performance.now()-t)/30);
          }
          buckets.sort((a,b)=>a-b);
          return {medianMs:buckets[30],p95Ms:buckets[56],frames:1800,gameMinutes:simulation.minutes}
        }"""))
        p.tap("#pause")
        p.tap("#home")
    b.close()
