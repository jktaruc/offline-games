"""Deterministic browser simulation for controller and contact checks.
Intercept scripts only on the test page. Run play.py for real-time WebGL tests.
"""

import os
from pathlib import Path
from playwright.sync_api import sync_playwright

src = (Path(__file__).resolve().parents[1] / "motion.js").read_text()
hook = """
  window.sim = {
   step(seconds) {
     for(let j=0; j<Math.round(seconds*60); j++) physics(1/60);
     draw(.05);
     return [state,position.x,position.y,position.z,velocity,rise,roll,heading,first]
   },
   sites: perches.map(({pos})=>[pos.x,pos.y,pos.z,obstacle(pos.x,pos.z)]),
   reset, camera, position, get ground(){return H(position.x,position.z)},
   get snap(){return perches.some(p=>p.pos.distanceTo(position)<.001)}
  };
  renderer.render=()=>{};
"""
src = src.replace("return { run, stop, reset }", hook + "return { run, stop, reset }")
assert "window.sim" in src
with sync_playwright() as a:
    b = a.chromium.launch(
        executable_path=os.getenv("CHROMIUM"), args=["--enable-unsafe-swiftshader"]
    )
    page = b.new_page(
        service_workers="block",
        is_mobile=True,
        has_touch=True,
        viewport={"width": 390, "height": 844},
    )
    page.route(
        "**/motion.js",
        lambda route: route.fulfill(body=src, content_type="text/javascript"),
    )
    page.add_init_script(
        "const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name=='tick'?0:raf(f)"
    )
    page.goto("http://localhost:3000/wild-parramatta-park/")
    page.locator("#play").tap()
    page.wait_for_function("!!window.sim")

    def step(t):
        return page.evaluate("t=>sim.step(t)", t)

    def hit(selector):
        box = page.locator(selector).bounding_box()
        return dict(x=box["x"] + box["width"] / 2, y=box["y"] + box["height"] / 2)

    screen = page.context.new_cdp_session(page)

    def touch(phase, points):
        screen.send(
            "Input.dispatchTouchEvent", dict(type="touch" + phase, touchPoints=points)
        )

    # Keep the flap button depressed while steering with a second finger.
    start = step(0)
    assert start[0] == "Perched" and page.evaluate("sim.snap")
    flap = dict(**hit("#flap"), id=1)
    stick = dict(**hit("#stick"), id=2)
    touch("Start", [flap])
    touch("Start", [flap, stick])
    stick["x"] += 38
    touch("Move", [flap, stick])
    f = step(1)
    print("two fingers", start, f)
    assert f[0] == "Flying" and f[2] > start[2] + 2 and f[7] > start[7] + 0.5
    touch("End", [])
    assert step(1)[0] == "Gliding"
    print("glide", step(1))
    assert step(2)[5] < 0
    page.locator("#camera").tap()
    page.wait_for_function("document.querySelector('#camera').innerText.trim()==='1st'")
    assert step(0)[8]
    page.locator("#land").tap()
    page.wait_for_function(
        "document.querySelector('#hint').innerText.includes('cancel')"
    )
    assert step(0.1)[0] == "Landing"
    page.keyboard.press("Space")
    assert step(0.1)[0] == "Flying"
    page.keyboard.press("l")
    assert step(10)[0] == "Landed"
    assert page.evaluate("Math.abs(sim.ground-sim.position.y)<.001")
    sites = page.evaluate("sim.sites.map(([x,y,z,o])=>y>o)")
    assert len(sites) == 24 and all(sites), sites
    for site in range(len(sites)):
        page.evaluate("i=>sim.reset(i)", site)
        page.keyboard.press("Space")
        assert step(0.75)[0] == "Gliding"
        page.keyboard.press("p")
        arrival = step(10)
        assert arrival[0] == "Perched" and page.evaluate("sim.snap"), (site, arrival)
    print("24 short flights and branch contacts OK")
    for delay in (1.9, 2.5, 3.1, 4.1):
        page.evaluate("sim.reset(0)")
        page.keyboard.press("Space")
        step(delay)
        page.keyboard.press("l")
        assert step(0.1)[0] == "Landing"
        assert step(10)[0] == "Landed" and page.evaluate(
            "Math.abs(sim.ground-sim.position.y)<.001"
        )
    print("Four roofline landing approaches OK")
    page.keyboard.press("c")
    for i in range(3):
        page.evaluate("i=>sim.reset(i)", i)
        page.keyboard.down("Space")
        for j in range(60):
            f = step(1)
            assert 111 < f[1] < 527 and 21 < f[3] < 361 and -0.4 < f[2] <= 51, f
        page.keyboard.up("Space")
        page.keyboard.press("l")
        assert step(12)[0] == "Landed", step(0.1)
    print("climb, glide, cancel, ground contact, flight limits and keyboard OK")
