"""Capture a 15 fps fixed-clock run through the same physics and camera as play."""
import base64
import os
from pathlib import Path
import subprocess
from playwright.sync_api import sync_playwright
from driver import instrument

out = Path(__file__).resolve().parents[1] / "docs" / "benchmark" / "duck.mp4"
with sync_playwright() as api:
    b = api.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--enable-unsafe-swiftshader"])
    p = b.new_page(service_workers="block", is_mobile=True, has_touch=True,
                   viewport=dict(width=432, height=768))
    instrument(p)
    p.goto("http://localhost:3000/through-wild-eyes/")
    p.tap("#duck")
    p.wait_for_selector("#hud[data-state=Swimming]")
    p.wait_for_load_state("networkidle")
    enc = subprocess.Popen(["ffmpeg","-loglevel","error","-y","-framerate","15",
        "-f","image2pipe","-i","-","-c:v","libx264","-threads","2","-crf","18",
        "-pix_fmt","yuv420p","-movflags","+faststart",str(out)], stdin=subprocess.PIPE)
    seen = set()
    try:
        for i in range(216):
            if i == 14:
                p.tap("#cue")
            if i == 48:
                p.keyboard.down("w")
            if i == 84:
                p.keyboard.up("w")
                p.keyboard.down("Space")
            if i == 118:
                p.keyboard.up("Space")
            if i == 149:
                p.tap("#land")
            state, jpg = p.evaluate("""()=>{
              const [state]=sim.step(1/15,1/15);
              sim.capture();
              return [state,world.toDataURL("image/jpeg",.95).split(",")[1]];
            }""")
            if state not in seen:
                print(i, state)
                seen.add(state)
            enc.stdin.write(base64.b64decode(jpg))
    finally:
        enc.stdin.close()
        assert enc.wait() == 0
        b.close()
    assert state=="Swimming" and {"Water run","Dabbling","Gliding","Flying","Landing"} <= seen
