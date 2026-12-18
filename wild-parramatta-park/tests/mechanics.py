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

    # Complete the trail through flight controls only. Navigate by the on-screen
    # bearing. No position edits, injected success states or checkpoint skips.
    def tap(button):
        page.locator("#" + button).tap()

    def current():
        return int(page.locator("#mission").get_attribute("data-step"))

    def pilot(until, limit=180):
        for _ in range(limit):
            if until():
                page.keyboard.up("a")
                page.keyboard.up("d")
                return
            turn = page.evaluate("""() => {
              const r = parseFloat(document.querySelector('#bearing').style.transform.slice(7));
              return Math.atan2(Math.sin(r), Math.cos(r));
            }""")
            for key, press in (("a", turn < -0.1), ("d", turn > 0.1)):
                (page.keyboard.down if press else page.keyboard.up)(key)
            last = step(0.1)
        raise AssertionError((page.inner_text("#mission"), last))

    def fly_route():
        assert current() == 1
        page.keyboard.down("Space")
        pilot(lambda: current() == 2)
        # Flapping through the glide region cannot satisfy objective two.
        pilot(lambda: int(page.inner_text("#range").split()[0]) <= 18)
        assert current() == 2
        page.keyboard.up("Space")
        assert step(0.2)[0] == "Gliding" and current() == 3
        pilot(lambda: "ready" in page.locator("#perch").get_attribute("class"))
        tap("perch")
        assert step(0.2)[0] == "Perching" and current() == 3
        assert step(12)[0] == "Perched" and current() == 4
        assert page.evaluate("sim.snap && sim.position.x===250")
        tap("flap")
        pilot(lambda: current() == 5)
        pilot(lambda: "ready" in page.locator("#perch").get_attribute("class"))
        tap("perch")
        assert step(0.2)[0] == "Perching" and current() == 5
        assert step(10)[0] == "Perched" and page.evaluate(
            "sim.position.z===125 && sim.snap"
        )
        assert page.is_visible("#complete")
        print(page.inner_text("#result"))

    tap("pause")
    tap("startTrail")
    step(20)  # Taking time to read the instructions does not start the timer.
    fly_route()
    best = page.evaluate("Number(localStorage.getItem('wild-park-trail-best-v1'))")
    assert 20 < best < 65, best
    tap("ok")
    assert current() == 1
    tap("flap")
    step(7)
    assert current() == 2
    tap("pause")
    assert page.locator("#checklist .done").count() == 1
    assert page.is_hidden("#spots")
    tap("restart")
    fly_route()
    assert (
        page.evaluate("Number(localStorage.getItem('wild-park-trail-best-v1'))") == best
    )
    tap("continueRoam")
    assert page.is_hidden("#mission") and page.evaluate("sim.position.z===125")
    assert page.locator("#hud").get_attribute("data-mode") == "roam"
    print("Park Trail, contact checks, best time, replay, restart and Free Roam OK")
