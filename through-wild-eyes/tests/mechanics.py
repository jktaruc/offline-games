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
   frame() {
     tick(then+100);
     return [velocity,rise];
   },
   sites: perches.map(({pos})=>[pos.x,pos.y,pos.z,obstacle(pos.x,pos.z)]),
   reset, camera, position, get ground(){return H(position.x,position.z)},
   get contact(){return perches.findIndex(p=>Math.hypot(p.pos.x-position.x,p.pos.y+species.grip-position.y,p.pos.z-position.z)<.001)},
   get snap(){return this.contact>=0},
   get target(){return focus?.id},
   get sitesVisible(){return [...rigs.values()].filter(r=>r.root.visible).length}
  };
  renderer.render=()=>{};
"""
src = src.replace(
    "return { run, stop, reset, select, drawMap }",
    hook + "return { run, stop, reset, select, drawMap }",
)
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
    page.goto("http://localhost:3000/through-wild-eyes/")
    page.locator("#cockatoo").tap()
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
        assert page.evaluate("sim.contact") == -1
        target = page.evaluate("sim.target")
        page.keyboard.press("p")
        arrival = step(10)
        assert arrival[0] == "Perched" and target == page.evaluate("sim.contact"), (
            site,
            arrival,
        )
    print("24 short flights and branch contacts OK")
    for delay in (1.9, 2.5, 3.1, 4.1):
        page.evaluate("sim.reset(0)")
        page.keyboard.press("Space")
        step(delay)
        page.keyboard.press("l")
        assert step(0.1)[0] == "Landing"
        # A 100 ms frame is six substeps. Floating-point leftovers once
        # produced a near-zero divisor and implausible velocity spikes.
        for velocity, rise in page.evaluate("Array.from({length:10},()=>sim.frame())"):
            assert 0 <= velocity < 40 and abs(rise) < 40, (velocity, rise)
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

    def switch(animal):
        for el in ("pause", "home", animal):
            page.locator("#" + el).tap()
        page.wait_for_function(
            "id=>document.querySelector('#hud').dataset.species===id", arg=animal
        )
        assert page.evaluate("sim.sitesVisible") == 1

    def trace():
        page.evaluate("sim.reset(1)")
        start = step(0)
        page.keyboard.down("Space")
        page.keyboard.down("d")
        up = step(0.2)
        v = step(0.8)
        page.keyboard.up("d")
        page.keyboard.up("Space")
        g = step(2)
        assert g[0] == "Gliding" and g[5] < 0
        return [
            round(k, 3) for k in (up[2] - start[2], v[4], v[7] - start[7], g[4], g[5])
        ]

    bird = trace()
    switch("fox")
    fox = trace()
    print("Launch dy, speed, turn rad, glide speed and sink", bird, fox)
    assert (
        fox[0] < 0 < bird[0]
        and bird[1] > fox[1]
        and bird[2] > fox[2]
        and bird[3] > fox[3]
    )
    for i in range(24):
        page.evaluate("i=>sim.reset(i)", i)
        assert page.evaluate("sim.contact") == i
        page.keyboard.press("Space")
        assert step(1.1)[0] == "Gliding"
        target = page.evaluate("sim.target")
        page.keyboard.press("p")
        assert step(0.15)[0] == "Gripping"
        assert step(12)[0] == "Hanging" and page.evaluate("sim.contact") == target
    page.keyboard.press("Space")
    step(1.5)
    page.keyboard.press("l")
    assert step(0.15)[0] == "Gripping"
    page.keyboard.down("Space")
    assert step(0.1)[0] == "Flying"
    f = step(33)
    page.keyboard.up("Space")
    assert f[2] <= 51 and 111 < f[1] < 527 and 21 < f[3] < 361
    page.keyboard.press("l")
    assert step(65)[0] == "Hanging" and page.evaluate("sim.snap")
    switch("cockatoo")
    assert step(0)[0] == "Perched"
    print("24 fox grips, abort, long return and repeat switch OK")
