"""Reproducible beta review. Capture game pixels using real controllers and a fixed timestep."""
import base64
import json
import os
from pathlib import Path
import subprocess
import sys

from playwright.sync_api import sync_playwright
from driver import instrument

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
movie = "--video" in sys.argv
frames = []
with sync_playwright() as api:
    browser = api.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--enable-unsafe-swiftshader"])
    for low in [False, True]:
        page = browser.new_page(service_workers="block", is_mobile=True, has_touch=True,
                                viewport=dict(width=390, height=844) if low else dict(width=864, height=486))
        page.set_default_timeout(60000)
        instrument(page)
        page.goto("http://localhost:3000/through-wild-eyes/")
        js = page.evaluate
        tap = lambda key: page.tap("#" + key)
        if low:
            tap("settings")
            page.select_option("#quality","0")
            tap("ok")
        for animal in (["duck"] if low else ["cockatoo", "fox", "duck"]):
            duck = animal == "duck"
            tap("living" if duck else "roam")
            tap(animal)
            page.wait_for_selector("#hud[data-species=" + animal + "]")
            page.wait_for_function("park.nature.water.material.uniforms.ripples.value.image.width>1")
            if not duck:
                page.wait_for_function("park.scene.userData.coat.uniforms.ready.value===1")
            page.wait_for_load_state("networkidle")
            encoder = None
            if movie and not low:
                encoder = subprocess.Popen(["ffmpeg","-loglevel","error","-y","-framerate","12",
                    "-f","image2pipe","-i","-","-c:v","libx264","-threads","2","-crf","20",
                    "-pix_fmt","yuv420p","-movflags","+faststart",str(out/(animal+".mp4"))],stdin=subprocess.PIPE)
            shots = ({8:"low"} if low else {6:"swim",22:"feed",64:"family"} if duck else
                     {8:"perch",49:"house"} if animal=="cockatoo" else {8:"hang",59:"glide"})
            for i in range(136 if encoder else max(shots)+1):
                if duck:
                    if i==12 or i==37: tap("cue")
                    if i==70: tap("flap")
                    if i==100: tap("land")
                else:
                    if i==14: page.keyboard.down("Space")
                    if i==(34 if animal=="cockatoo" else 32): page.keyboard.up("Space")
                    if i==62: tap("perch")
                name = shots.get(i)
                state, raw = js("""capture=>{
                    const result=sim.step(1/12,1/12);
                    if(!capture)return [result,null];
                    sim.capture();
                    return [result,world.toDataURL('image/jpeg',.94).split(',')[1]];
                }""",bool(name or encoder))
                if name:
                    frame = js("""()=>{const r=park.renderer;return {quality:loadedQuality,
                        calls:r.info.render.calls,triangles:r.info.render.triangles, textures:r.info.memory.textures,
                        geometry:r.info.memory.geometries,eye:park.camera.position.toArray()}}""")
                    print(name, state[:4], frame, flush=True)
                    frames.append(dict(name=name, state=state, **frame))
                    (out/(name+".jpg")).write_bytes(base64.b64decode(raw))
                if encoder:
                    encoder.stdin.write(base64.b64decode(raw))
            if encoder:
                encoder.stdin.close()
                assert encoder.wait()==0
            tap("pause")
            tap("home")
        page.close()
    browser.close()
(out/"views.json").write_text(json.dumps(frames,indent=2)+"\n")
