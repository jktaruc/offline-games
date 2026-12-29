"""River movement, assisted feeding, save round trip and fixed views on V2.
Set --update for Chromium reference captures after checking the results.
"""
import base64
import os
from io import BytesIO
from pathlib import Path
import sys
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright
from driver import instrument

engine = sys.argv[1] if len(sys.argv)>1 else "chromium"
tablet = "--tablet" in sys.argv
out = Path(__file__).resolve().parents[1] / "docs" / "visual-review" / "reference"
if "--original" in sys.argv and "--update" not in sys.argv:
    out = out.parents[1] / "benchmark"
with sync_playwright() as api:
    b = getattr(api, engine).launch(executable_path=os.getenv(engine.upper()),
        args=["--enable-unsafe-swiftshader"] if engine=="chromium" else [])
    size = dict(width=768, height=1024) if tablet else dict(width=390, height=844)
    p=b.new_page(is_mobile=True,has_touch=True,viewport=size,service_workers="block")
    if tablet:
        p.add_init_script("""const context = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(k,...args){
            return k==='webgl2'?null:context.call(this,k,...args);
          };""")
    p.set_default_timeout(50000)
    errors=[]
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda m: errors.append(m.text[:200]) if m.type=="error" else None)
    instrument(p)
    p.goto("http://localhost:3000/through-wild-eyes/")
    js=p.evaluate

    def tap(*ids):
        for key in ids:
            p.locator("#"+key).tap()

    def step(seconds=0):
        return js("""s=>{
          let state;
          for(let j=0;j<Math.max(1,Math.round(s*20));j++)state=sim.step(s ? .05 : 0);
          return state;
        }""", seconds)
    def shot(frame, hud=False):
        info,raw=js("""()=>{
          sim.capture();
          return [park.renderer.info.render,park.renderer.domElement.toDataURL("image/jpeg",.94).split(",")[1]];
        }""")
        print(frame,info['calls'],info['triangles'])
        assert info["calls"] < 65
        if engine!="chromium" or tablet:
            return
        jpg=base64.b64decode(raw)
        path=out/("duck-"+frame+".jpg")
        if "--update" in sys.argv:
            path.write_bytes(jpg)
            if hud:
                p.screenshot(path=str(out/("duck-"+frame+"-hud.jpg")),quality=94)
        else:
            diff=ImageChops.difference(Image.open(path),Image.open(BytesIO(jpg)))
            assert max(ImageStat.Stat(diff.crop((60,245,345,610))).mean)<10,frame

    assert "Cockatoo" in p.locator("#cockatoo").text_content()
    assert "Pip" not in p.locator("body").text_content()
    assert "Pip" not in p.locator("#cockatoo").get_attribute("aria-label")
    for mode in ["adventure","life","survival"]:
        tap(mode)
        assert p.is_visible("#duck") and p.is_enabled("#duck")
    tap("living","duck")
    p.wait_for_selector('#hud[data-state="Swimming"]')
    p.wait_for_load_state("networkidle")
    if tablet:
        assert js("loadedQuality===0 && !park.renderer.capabilities.isWebGL2")
    assert step(.1)[2]==-.4 and p.is_hidden("#perch")
    assert js("park.ecosystem && typeof park.ecosystem.draw==='function'")
    assert p.inner_text("#actionText")=="Dabble"
    shot("swim",True)
    tap("cue")
    assert step(.85)[0]=="Dabbling"
    shot("dabble")
    assert js("guide.water.dip>.99 && !book.duck.meals")
    assert step(1)[0]=="Swimming"
    assert js("book.duck.meals===1 && simulation.animal.food>90 && simulation.animal.beds[0]>simulation.minutes")
    assert js("guide.escorting && !book.duck.family")
    tap("cue")
    step(4)
    assert js("""()=>{
        const pair=park.scene.children.filter(m=>m.name==='Duckling' && m.visible);
        return pair.length===2 && pair.every(m=>m.position.distanceTo(sim.position)<1 &&
          park.H(m.position.x,m.position.z)<-.4);
    }""")
    if "--brood" in sys.argv:
        js("sim.capture()")
        p.screenshot(path=str(out/"ducklings.jpg"),quality=94)
    step(8)
    assert p.inner_text("#actionText")=="Dabble",step()
    assert js("book.duck.swim>16 && sim.position.distanceTo(new THREE.Vector3(208,-.4,84))<2.35")
    tap("cue")
    step(2)
    assert js("book.duck.meals===2 && book.duck.sites.length===2")
    assert js("book.duck.family")
    tap("water","sleep")
    assert js("book.duck.drinks===1 && simulation.animal.energy===100")
    tap("camera")
    assert step()[8] and js("!park.rigs.get('duck').root.visible && sim.camera.position.y>-.4")
    tap("camera","pause","showMap")
    assert p.is_visible("#waterKey") and p.is_hidden("#treeKey")
    tap("ok","viewBook")
    assert "splashdowns" in p.inner_text("#skills")
    tap("ok","home")
    saved=js('readBackup(JSON.stringify(snapshot())).world.slots.duck.pond')
    p.reload()
    tap("duck")
    p.wait_for_selector('#hud[data-state="Swimming"]')
    assert step()[1:4]==[saved[0],-.4,saved[1]]
    assert js("book.duck.meals===2 && book.duck.family && !guide.escorting")
    tap("pause","home","roam","duck")
    assert p.is_hidden("#needs")
    before=js("simulation.minutes")
    p.set_viewport_size(dict(width=1024,height=768) if tablet else dict(width=844,height=390))
    p.wait_for_function("world.width>world.height")
    # Drag the actual on-screen stick, then check momentum after release.
    box=p.locator("#stick").bounding_box()
    x=box["x"]+box["width"]/2
    y=box["y"]+box["height"]/2
    p.mouse.move(x,y)
    p.mouse.down()
    p.mouse.move(x,y-45)
    paddle=step(1.3)
    p.mouse.up()
    coast=step(.7)
    assert 0<coast[4]<paddle[4] and coast[1]>paddle[1],(coast,paddle)
    step(2)
    tap("flap")
    assert step(.55)[0]=="Water run"
    shot("run")
    assert step(1.55)[0]=="Gliding"
    shot("glide")
    tap("land")
    assert step(.25)[0]=="Landing"
    tap("flap")
    assert step(.2)[0]=="Flying"
    tap("land")
    arrival=step(12)
    assert arrival[0]=="Swimming" and arrival[2]==-.4 and js("sim.ground<-.53")
    assert js("book.duck.flights===1")
    print("Splashdown",arrival[:4])
    # Reject a water run directly beneath the footbridge.
    js("sim.position.set(222.9,-.4,98.25)")
    tap("flap")
    assert step(.2)[0]=="Swimming" and "open water" in p.inner_text("#hint")
    js("sim.reset(0)")
    p.keyboard.down("w")
    step(35)
    p.keyboard.up("w")
    assert js("sim.ground<-.53 && simulation.minutes==="+str(before))
    for k in [0,1,2]:
        js("k=>sim.reset(k)",k)
        p.keyboard.press("Space")
        assert step(2.8)[0]=="Gliding"
        p.keyboard.press("l")
        assert step(15)[0]=="Swimming" and js("sim.ground<-.53")
    tap("pause","home","living","cockatoo")
    assert step()[0]=="Perched"
    assert p.inner_text("#actionText")=="Crack seeds"
    tap("pause","home","fox")
    assert step()[0]=="Hanging" and p.inner_text("#actionText")=="Sip nectar"
    # Compare actual transformed primary tips for three seconds of powered flight.
    stroke = js("""()=>{
        const rig=park.rigs.get('duck');
        const body=rig.root.children[0];
        const ends=body.children.filter(c=>c.isGroup && Math.abs(c.position.x)===.055)
           .map(arm=>{
              const hand=arm.children[0], g=hand.children[0].geometry.attributes.position;
              let k=0;
              for(let i=1;i<g.count;i++)if(g.getX(i)>g.getX(k))k=i;
              const tip=new THREE.Vector3().fromBufferAttribute(g,k);
              return ()=>body.worldToLocal(hand.localToWorld(tip.clone()));
           });
        let mismatch=0,low=1,high=-1;
        for(let i=0;i<180;i++){
          rig.pose(1/60,i/60,false,true,0,0,0,false);
          rig.root.updateMatrixWorld(true);
          const [a,b]=ends.map(point=>point());
          mismatch=Math.max(mismatch,Math.abs(a.y-b.y),Math.abs(a.z-b.z),Math.abs(a.x+b.x));
          low=Math.min(low,a.y);high=Math.max(high,a.y);
        }
        rig.root.visible=false;
        return [mismatch,high-low];
    }""")
    assert stroke[0] < .0001 and stroke[1] > .35, stroke
    print("Wingtip mismatch and stroke in metres",stroke)
    assert not errors,errors
    print(engine, "PASS")
    b.close()
