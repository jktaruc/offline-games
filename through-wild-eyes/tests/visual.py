"""Fixed-camera regression and optional simulation-time capture. No runtime debug API."""

import base64, os, sys, subprocess
from pathlib import Path
from io import BytesIO
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
out = root / "docs" / "benchmark"
reference = root / "docs" / "visual-review" / "reference"
write = "--update" in sys.argv
wingbeat = "--wingbeat" in sys.argv
pip = "--pip" in sys.argv
movie = "--movie" in sys.argv or wingbeat or pip
source = (root / "motion.js").read_text()
anchor = "return { run, stop, reset, select, drawMap };"
hook = """
 window.frame = (i) => {
   if(i===0){reset(species.start);clock=0;}
   if(i===5)yawDrag=-0.82;
   if(i===11)yawDrag=0;
   if(i===14){launch();keys.add("Space")}
   if(i===25)steer=.65;
   if(i===33){keys.delete("Space");steer=0}
   if(i===43)descend(true);
   for(let k=0;k<5;k++)physics(1/60);
   draw(1/12);
   return [state,canvas.toDataURL("image/jpeg",.94).split(",")[1]]
 };
"""
if wingbeat:
    # Both chase views at one fifth speed. Keep the production pose and flight loop.
    hook = """
 window.frame = (i) => {
   if(i===0){reset(species.start);clock=0;keys.add("Space");launch()}
   physics(1/60);
   draw(1/60);
   return [state,canvas.toDataURL("image/jpeg",.94).split(",")[1]]
 };
"""
if pip:
    # One complete 7-second idle, followed by an actual launch, bank, glide
    # and assisted return. Only the input schedule and clock are scripted.
    hook = """
 window.frame = (i) => {
   if(i===0){clock=0;reset(species.start)}
   if(i===106){launch();keys.add("Space")}
   if(i===118)steer=.5;
   if(i===128){keys.delete("Space");steer=0}
   if(i===149)descend(true);
   if(i)for(let k=0;k<4;k++)physics(1/60);
   draw(1/15);
   return [state,canvas.toDataURL("image/jpeg",.95).split(",")[1]]
 };
"""
assert anchor in source
with sync_playwright() as a:
    b = a.chromium.launch(
        executable_path=os.getenv("CHROMIUM"), args=["--enable-unsafe-swiftshader"]
    )
    p = b.new_page(
        service_workers="block",
        is_mobile=True,
        has_touch=True,
        viewport=dict(width=432, height=768) if pip else dict(width=704, height=396),
    )
    p.set_default_timeout(90000)
    p.add_init_script(
        "const rAF=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='tick'?0:rAF(f)"
    )
    p.route(
        "**/motion.js",
        lambda r: r.fulfill(
            body=source.replace(anchor, hook + anchor), content_type="text/javascript"
        ),
    )
    p.goto("http://localhost:3000/through-wild-eyes/")
    p.locator("#roam").tap()
    if movie:
        enc = subprocess.Popen(
            [
                "ffmpeg",
                "-loglevel",
                "error",
                "-y",
                "-framerate",
                "15" if pip else "12",
                "-f",
                "image2pipe",
                "-vcodec",
                "mjpeg",
                "-i",
                "-",
                "-pix_fmt",
                "yuv420p",
                "-vcodec",
                "libx264",
                "-crf",
                "21",
                "-threads",
                "2",
                "-movflags",
                "+faststart",
                str(out / ("pip.mp4" if pip else "wingbeat.mp4" if wingbeat else "flight.mp4")),
            ],
            stdin=subprocess.PIPE,
        )
    for animal, rest in [("fox", "Hanging"), ("cockatoo", "Perched")]:
        if pip and animal != "cockatoo":
            continue
        p.locator("#" + animal).tap()
        p.wait_for_selector("#hud[data-state=" + rest + "]")
        p.wait_for_load_state("networkidle")
        ticks = {3: "contact", 8: "side", 15: "launch", 29: "bank", 40: "glide"}
        if animal == "fox":
            ticks[66] = "grip-turn"
        if animal == "cockatoo":
            p.wait_for_function("park.scene.userData.coat.uniforms.ready.value===1")
        if wingbeat:
            ticks = {}
        if pip:
            ticks = {0: "portrait"}
        states = set()
        for i in range(247 if pip else 90 if wingbeat else 122 if movie else max(ticks) + 1):
            state, raw = p.evaluate("i=>frame(i)", i)
            states.add(state)
            jpg = base64.b64decode(raw)
            if i in ticks:
                file = reference / (animal + "-" + ticks[i] + ".jpg")
                if not write and ("--original" in sys.argv or not file.exists()):
                    file = out / file.name
                print(file.name, state, flush=True)
                if write:
                    file.write_bytes(jpg)
                else:
                    ref = Image.open(file).convert("RGB")
                    diff = ImageChops.difference(
                        ref, Image.open(BytesIO(jpg)).convert("RGB")
                    )
                    for region in ([(68, 142, 370, 634)] if pip else [(0, 0, 704, 396), (266, 96, 438, 300)]):
                        assert max(ImageStat.Stat(diff.crop(region)).mean) < 9, (
                            file.name
                        )
            if movie:
                enc.stdin.write(jpg)
        if wingbeat:
            assert states == {"Flying"}, states
        elif movie:
            assert state == rest and len(states) >= 4, states
        p.locator("#pause").tap()
        p.locator("#home").tap()
    if movie:
        enc.stdin.close()
        assert enc.wait() == 0
    b.close()
