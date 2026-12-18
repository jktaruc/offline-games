"""Fixed-camera High regression. Run beside smoke.py with Playwright + Pillow.
Use --record only after visual review. Assumes localhost server on port 3000.
"""

import base64
import io
import os
from pathlib import Path
import sys
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

directory = Path(__file__).resolve().parents[2] / "docs" / "park-preview"
with sync_playwright() as api:
    browser = api.chromium.launch(
        executable_path=os.getenv("CHROMIUM"), args=["--enable-unsafe-swiftshader"]
    )
    page = browser.new_page(viewport={"width": 960, "height": 540}, service_workers="block")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text[:180]) if m.type == "error" else None)
    page.add_init_script("""const raf=window.requestAnimationFrame;
    window.requestAnimationFrame=f=>f.name==='tick'?window.step=f:raf(f);
    const revoke=URL.revokeObjectURL;window.drawn=0;
    URL.revokeObjectURL=(url)=>{drawn++;revoke.call(URL,url)};
    const Original=Image;window.images=[];
    window.Image=function(){const i=new Original();images.push(i);return i}""")
    page.goto("http://127.0.0.1:3000/parramatta-park-v2/?view=gate")
    page.wait_for_selector("body[data-ready]", timeout=60000)
    page.wait_for_function(
        "drawn===10 && images.length===10 && images.every(i=>i.complete && i.naturalWidth>=512)"
    )
    # Allow the atlas upload and the following alpha-tested shadow pass to finish.
    page.evaluate("step()")
    for index, stop in enumerate(["gate", "house", "path", "river"]):
        data = page.evaluate(
            """j=>{
          document.querySelectorAll('#stops button')[[0,2,1,3][j]].click();
          step();return document.querySelector('#c').toDataURL('image/jpeg',.95)
        }""",
            index,
        )
        blob = base64.b64decode(data.split(",")[1])
        path = directory / (stop + ".jpg")
        if "--record" in sys.argv:
            path.write_bytes(blob)
        diff = ImageChops.difference(Image.open(io.BytesIO(blob)), Image.open(path))
        delta = max(ImageStat.Stat(diff).mean)
        print(stop, "mean absolute channel error", round(delta, 3))
        assert delta < 5
    assert not errors, errors
    browser.close()
