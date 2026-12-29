"""Complete both adventures with actual touch input and a deterministic clock.
Run with --capture to use live WebGL rendering for selected frames.
"""

import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from driver import instrument

engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
capture = "--capture" in sys.argv
alternate = "--alternate" in sys.argv
cycle = 2 if "--third" in sys.argv else int(alternate)
glide_chapter = 4 if cycle == 2 else 3
with sync_playwright() as api:
    b = getattr(api, engine).launch(
        executable_path=os.getenv(engine.upper()),
        args=["--enable-unsafe-swiftshader"] if engine == "chromium" else [],
    )
    p = b.new_page(
        viewport={"width": 390, "height": 844},
        device_scale_factor=1,
        is_mobile=True,
        has_touch=True,
        service_workers="block",
    )
    p.set_default_timeout(30000)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on(
        "console", lambda m: errors.append(m.text[:240]) if m.type == "error" else None
    )
    instrument(p)
    p.goto("http://localhost:3000/through-wild-eyes/")
    js = p.evaluate

    def tap(*ids):
        for id in ids:
            p.locator("#" + id).tap()

    def shot(name):
        if capture:
            js("if(window.sim)sim.capture()")
            p.screenshot(
                path=str(
                    Path(__file__).resolve().parents[1]
                    / "docs"
                    / "benchmark"
                    / (name + ".jpg")
                ),
                quality=91,
            )

    def step(t=0):
        return js("t=>sim.step(t)", t)

    def cue():
        return p.inner_text("#actionText")

    def start(animal):
        tap(animal)
        p.wait_for_selector("#briefing,#error")
        assert p.is_hidden("#error"), errors
        assert js("trip.id") == animal
        if js("trip.index") == 0:
            shot(animal + "-brief")
        tap("ok")
        step()

    def fly(animal, chapter):
        # Face the current goal, release to glide and flap to stay over the trees.
        if step()[0] in ("Landed", "Perched", "Hanging"):
            tap("cue", "flap")
            step(1)
        for i in range(120):
            if js("document.getElementById('cue').classList.contains('ready')"):
                break
            if "Tap to steer" in p.inner_text("#time"):
                tap("cue")
            if js("sim.position.y<12") and chapter != glide_chapter:
                tap("flap")
            s = (
                js("Array.from({length:16},()=>sim.step(.05)).pop()")
                if capture
                else step(0.8)
            )
            if i == 3 and chapter == glide_chapter and animal == "cockatoo":
                shot("formation")
        else:
            raise AssertionError((chapter, cue(), s, errors))
        print("Approach", cue(), round(js("trip.seconds")))
        tap("cue")
        state = step(0.1)[0]
        assert state in ["Perching", "Gripping", "Skimming", "Landing"], (state, errors)
        for i in range(35):
            if step(0.25)[0] != state:
                break
        else:
            raise AssertionError("Approach still running")

    if cycle:
        js(
            """n=>localStorage.setItem(prefKey,JSON.stringify({version:2,prefs:{quality:0}, adventures:{version:1,cockatoo:{round:n},fox:{round:n}}}))""",cycle
        )
        p.reload()
    tap("adventure")
    shot("menu-portrait")
    for animal in ("cockatoo", "fox"):
        if animal == "fox":
            p.set_viewport_size(dict(width=844, height=390))
            shot("menu-landscape")
        start(animal)
        assert js("trip.index") == 0
        shot(animal + "-adventure")
        tap("water")
        step()
        tap("chapter")
        step()
        tap("pause", "showMap")
        shot(animal + "-map")
        tap("ok", "ok")
        for chapter in range(7):
            if animal == "cockatoo" and chapter == glide_chapter + 1:
                continue
            assert js("trip.index") == chapter, (chapter, js("trip.index"), errors)
            event = js("trip.goal.event")
            print(animal, chapter, event, cue())
            if event == "rest":
                tap("sleep")
                step(0.2)
            elif event == "glide":
                fly(animal, chapter)
                assert js("trip.gliding") >= 8
            elif event == "land":
                raise AssertionError("Lookout should follow the glide")
            else:
                fly(animal, chapter)
                if event in ("meal", "call", "home"):
                    step()
                    print("Action", cue())
                    tap("cue")
                    if event != "home":
                        step(1.4)
            if chapter == 1:
                tap("pause")
                before = js("trip.world.animal.branch")
                p.reload()
                start(animal)
                assert js("sim.contact") == before
            if chapter == glide_chapter and animal == "cockatoo":
                assert js("trip.index") == glide_chapter + 2
        p.wait_for_selector("#finish")
        print(animal, p.inner_text("#results"))
        assert js("trip.index===trip.steps.length && trip.world.animal.meals>=2")
        if animal == "fox":
            assert js("trip.world.animal.pollinated>=2")
        shot(animal + "-complete")
        tap("again")
        p.wait_for_selector("#briefing")
        assert js("trip.round") == 1 + cycle and js(
            "trip.index===0 && trip.world.animal.meals===0"
        )
        tap("ok", "pause", "home")
    assert js("Object.keys(simulation.slots).length===0")
    assert not errors, errors
    print(engine, "PASS")
    b.close()
