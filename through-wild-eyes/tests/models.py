"""Inspect the actual animal rigs from fixed angles, including contact poses.
Use --update to deliberately replace the reference sheet after review.
"""

import base64
import os
import sys
from io import BytesIO
from pathlib import Path
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
out = root / "docs" / "benchmark" / "models.jpg"
with sync_playwright() as a:
    b = a.chromium.launch(
        executable_path=os.getenv("CHROMIUM"), args=["--enable-unsafe-swiftshader"]
    )
    p = b.new_page(service_workers="block")
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on(
        "console", lambda m: errors.append(m.text[:500]) if m.type == "error" else None
    )
    p.goto("http://localhost:3000/through-wild-eyes/")
    scripts = ["coat.js", "cockatoo.js"]
    for name in [
        "../parramatta-park-v2/three.min.js",
        *scripts,
        "flying-fox.js",
        "flock.js",
        "species.js",
    ]:
        p.add_script_tag(path=root / name)
    p.evaluate("wildlifeSkin.decode()")
    p.evaluate("pipPlumage(animalMaterial(window.study=new THREE.Scene())); study.userData.coat.userData.pip.decode()")
    data = p.evaluate("""()=>{
    const T=THREE,scene=study, camera=new T.OrthographicCamera(-1,1,1,-1,.01,8);
    const r=new T.WebGLRenderer({antialias:true});r.outputEncoding=T.sRGBEncoding;r.setSize(720,540);
    scene.background=new T.Color(0x405862);
    const light=new T.DirectionalLight(0xfff0ce,1.03);
    light.position.set(63,78,-40);scene.add(light,new T.HemisphereLight(0xdeeefe,0xa59d87,.64));
    const frames=[];
    function snap(x,y,z,ay,az,width) {
      camera.zoom=2/width;
      camera.top=.75;camera.bottom=-.75;camera.updateProjectionMatrix();
      camera.position.set(x,y+ay,z+az);camera.lookAt(0,ay,az);
      r.render(scene,camera);
      frames.push([r.info.render.calls,r.info.render.triangles,r.domElement.toDataURL("image/png").split(",")[1]]);
    }
    for(const id of ["cockatoo","fox"]){
      const bird=id==="cockatoo";
      for(const young of [false,true]){
        const rig=wildlife[id].model(scene,young);
        rig.pose(1,.5,true,false,0,0,0,false);
        const y=bird?.203:-.17;
        if(bird)snap(-1,.12,-.86,.176,0,.78);else snap(1,.13,-.82,y,0,.68);
        if(bird)snap(-1,.02,-.35,.332,-.049,.37);else snap(1,.02,-.14,-.274,-.045,.32);
        for(let i=0;i<45;i++)rig.pose(1/60,i/60,false,false,0,0,0,false);
        snap(.08,1,.82,.13,bird?.025:-.09,1.23);
        rig.root.visible=false;
      }
    }
    const pre=new Set(scene.children);
    const flock=makeFlock({scene,H:()=>0,obstacle:()=>0});
    flock(.05,new T.Vector3(0,5,0),0,false,true);
    const birds=scene.children.filter(m=>!pre.has(m));
    birds[1].visible=false;
    birds[0].position.set(0,0,0);
    birds[0].rotation.set(0,0,0);
    snap(.5,.48,-1,0,0,1.18);
    snap(.1,1,.65,0,0,1.18);
    const skin=scene.userData.coat.uniforms;
    if(!skin.pipReady.value || skin.plumage.value.image.width!==1024) throw Error("Pip missing");
    if(!skin.ready.value || skin.atlas.value.image.width!==1024) throw Error("Atlas missing");
    return frames;
    }""")
    assert not errors, errors
    sheet = Image.new("RGB", (1440, 1800), "#405862")
    for j, (draws, tris, raw) in enumerate(data):
        im = Image.open(BytesIO(base64.b64decode(raw))).convert("RGB")
        xy = ((j % 3) * 480, (j // 3) * 360) if j < 12 else ((j - 12) * 480 + 240, 1440)
        sheet.paste(im.resize((480, 360), Image.Resampling.LANCZOS), xy)
        print(j, draws, tris)
        if j < 12:
            assert draws <= 11 and tris <= 22000
        else:
            assert draws <= 5 and tris <= 3920
    if "--update" in sys.argv:
        sheet.save(out, quality=94)
    elif "--output" in sys.argv:
        sheet.save(sys.argv[sys.argv.index("--output") + 1], quality=94)
    else:
        diff = ImageChops.difference(sheet, Image.open(out))
        for x in range(0, 1440, 240):
            for y in range(0, 1800, 180):
                assert (
                    max(ImageStat.Stat(diff.crop((x, y, x + 240, y + 180))).mean) < 6
                ), (x, y)
    # A player who already installed the offline game can open the review links.
    review = b.new_page()
    base = "http://localhost:3000/through-wild-eyes/"
    review.goto(base)
    review.wait_for_function("navigator.serviceWorker.controller?.state==='activated'")
    for file, mime in [("comparison.jpg", "image/jpeg"), ("wingbeat.mp4", "video/mp4")]:
        response = review.goto(base + "docs/benchmark/" + file + "?v=test", wait_until="commit")
        assert response.ok and response.headers["content-type"].startswith(mime), file
    print("Review links after offline installation PASS")
    # The atlas is extra detail. Losing it must leave an operable colour rig.
    plain = b.new_page(viewport={"width": 390, "height": 844}, service_workers="block")
    plain.route("**/pip.webp", lambda route: route.abort())
    plain.route("**/wildlife.webp", lambda route: route.abort())
    plain.set_default_timeout(65000)
    plain.goto(base)
    plain.click("#roam")
    plain.click("#cockatoo")
    plain.wait_for_selector("#hud[data-state=Perched]")
    plain.wait_for_function("wildlifeSkin.complete && !wildlifeSkin.naturalWidth")
    assert plain.evaluate("park.scene.userData.coat.uniforms.ready.value===0")
    assert plain.evaluate("park.scene.userData.coat.uniforms.pipReady.value===0")
    plain.click("#flap")
    plain.wait_for_selector("#hud[data-state=Gliding]")
    assert plain.is_hidden("#error")
    print("Flight without texture PASS")
    b.close()
