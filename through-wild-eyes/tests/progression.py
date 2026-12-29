"""Use real touch events, simulated flight time and the actual park to play both stories.
Use --capture for rendered frames. Only the exhaustion test injects a deficit.
"""

from pathlib import Path
import json
import os
import sys
from playwright.sync_api import sync_playwright
from driver import instrument

engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
capture = "--capture" in sys.argv
with sync_playwright() as api:
    b = getattr(api, engine).launch(
        executable_path=os.getenv(engine.upper()),
        args=["--enable-unsafe-swiftshader"] if engine == "chromium" else [],
    )
    p = b.new_page(
        viewport={"width": 390, "height": 844},
        has_touch=True,
        is_mobile=True,
        service_workers="block",
    )
    p.set_default_timeout(52000)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on(
        "console", lambda m: errors.append(m.text[:150]) if m.type == "error" else None
    )
    instrument(p)
    p.goto("http://localhost:3000/through-wild-eyes/")
    js = p.evaluate

    def tap(*ids):
        for key in ids:
            p.locator("#" + key).tap()

    def shot(name):
        if capture:
            # Allow the chase camera and folded pose to settle after the accelerated approach.
            if name.endswith("-family") or name == "day-two":
                js("for(let i=0;i<20;i++)sim.step(0)")
            js("if(window.sim)sim.capture()")
            if name.endswith("-pair"):
                print(
                    name,
                    js(
                        "[park.renderer.info.render.calls,park.renderer.info.render.triangles]"
                    ),
                )
            p.screenshot(
                path=str(
                    Path(__file__).resolve().parents[1]
                    / "docs"
                    / "benchmark"
                    / ("progress-" + name + ".jpg")
                ),
                quality=90,
            )

    def step(seconds=0):
        return js("t=>sim.step(t)[0]", seconds)

    def action():
        return p.inner_text("#actionText")

    def fly():
        if step() in ("Landed", "Perched", "Hanging"):
            tap("cue", "flap")
            step(1)
        for i in range(160):
            if js("document.getElementById('cue').classList.contains('ready')"):
                break
            if "Tap to steer" in p.inner_text("#time"):
                tap("cue")
            if js("sim.position.y<12 && trip.goal.event!=='glide'"):
                tap("flap")
            if capture and js("!!trip.flyingYoung"):
                js("for(let i=0;i<16;i++)sim.step(.05)")
                if i == 3 and js("trip.index===7"):
                    shot(js("trip.id") + "-pair")
            else:
                step(0.8)
        else:
            raise AssertionError((action(), errors))
        tap("cue")
        assert step(0.1) in ("Perching", "Landing", "Gripping", "Skimming"), (
            action(),
            errors,
        )
        for _ in range(35):
            if step(0.25) not in ("Perching", "Landing", "Gripping", "Skimming"):
                break
        else:
            raise AssertionError("landing")

    def begin(animal):
        tap(animal)
        p.wait_for_selector("#briefing,#error")
        assert p.is_hidden("#error"), errors
        if js("trip.index===0"):
            shot(animal + "-intro")
        tap("ok")
        step()

    def home():
        tap("pause", "home")

    tap("life")
    shot("modes")
    for animal in ("cockatoo", "fox"):
        if animal == "fox":
            p.set_viewport_size(dict(width=844, height=390))
            shot("wide")
        begin(animal)
        stages = set()
        while js("!!trip.goal"):
            i, kind, site, stage = js(
                "[trip.index,trip.goal.event,trip.goal.site,trip.stage]"
            )
            print(animal, i, kind, stage, action())
            stages.add(stage)
            key = animal + ("-young" if stage == "Juvenile" else "")
            assert js("k=>park.rigs.get(k)?.root.visible", key), (stage, key)
            assert js("park.rigs.size<=4")
            if kind == "glide" or site is None or js("sim.contact") != site:
                fly()
            if js("trip.index") != i:
                continue
            if kind == "care":
                assert js("sim.sitesVisible===2")
                shot(animal + "-family")
            tap("cue")
            if kind == "meal":
                step(1.3)
            if kind != "home":
                step()
            assert js("trip.index") > i, (i, action(), errors)
            if i == 4:
                home()
                p.reload()
                begin(animal)
                assert js("trip.stage==='Parent' && trip.index===5")
        p.wait_for_selector("#finish")
        assert len(stages) == 5 and js("trip.index===10")
        print("Finished", p.inner_text("#results"))
        shot(animal + "-finish")
        tap("again")
        p.wait_for_selector("#briefing")
        assert js("trip.round===1 && trip.stage==='Juvenile'")
        assert js("sim.sitesVisible===1")
        tap("ok")
        home()
    tap("survival")
    for animal in ("fox", "cockatoo"):
        if animal == "cockatoo":
            p.set_viewport_size(dict(width=390, height=844))
        tap(animal)
        shot("intensity")
        p.locator("#intensities [value=normal]").tap()
        tap("ok")
        step()
        assert js("trip.kind==='survival' && trip.goal.event==='meal'")
        tap("cue")
        step(1.5)
        assert js("trip.goal.event==='drink'")
        fly()
        print(animal, "drank", action())
        assert js("trip.goal.event==='home'")
        fly()
        assert action() == "Settle in"
        tap("cue")
        step()
        assert js("trip.days===1 && trip.best===1")
        shot("day-two")
        home()
    tap("cockatoo", "ok")
    assert js("trip.days===1")
    js("trip.health=1;trip.world.animal.water=0")
    step(1)
    p.wait_for_selector("#rescued")
    assert js("trip.days===0 && trip.best===1 && trip.health===100")
    shot("recovery")
    tap("ok")
    home()
    tap("cockatoo")
    p.locator("#intensities [value=relaxed]").tap()
    tap("ok")
    assert js("trip.best===0")
    home()
    tap("book", "foxTab")
    shot("journal")
    assert "Next generation" in p.inner_text("#awards")
    assert js("book.fox.life.round===1 && book.cockatoo.life.round===1")
    print("backup test", engine)
    if engine == "chromium":
        screen = p.context.new_cdp_session(p)
        for y in [650, 590, 520, 460, 380, 300, 230, 160, 100, 0]:
            screen.send(
                "Input.dispatchTouchEvent",
                {
                    "type": "touchStart"
                    if y == 650
                    else "touchMove"
                    if y
                    else "touchEnd",
                    "touchPoints": [dict(x=150, y=y)] if y else [],
                },
            )
        p.wait_for_function(
            "sheet.scrollTop>0 && document.querySelector('#exportSave').getBoundingClientRect().bottom<innerHeight"
        )
        with p.expect_download() as d:
            tap("exportSave")
        content = d.value.path().read_bytes()
    else:
        content = js("JSON.stringify(snapshot())").encode()
    assert json.loads(content)["progression"]["fox"]["life"]["round"] == 1
    js("localStorage.setItem('ppark-stamps','untouched')")
    for valid in (False, True):
        p.set_input_files(
            "#saveFile",
            dict(
                name="saved.json",
                mimeType="application/json",
                buffer=content if valid else b'{"version":2}',
            ),
        )
        if not valid:
            p.wait_for_function(
                "document.querySelector('#fileStatus').textContent.includes('unchanged')"
            )
            assert p.is_hidden("#replaceSave")
    p.wait_for_selector("#replaceSave")
    # Do not overwrite a change by a second tab after the file was read.
    js("localStorage.setItem(prefKey,'newer')")
    tap("replaceSave")
    assert js("localStorage.getItem(prefKey)==='newer' && $('replaceSave').hidden")
    js("localStorage.removeItem(prefKey)")
    p.reload()
    tap("book")
    p.set_input_files("#saveFile",dict(name="saved.json",mimeType="application/json",buffer=content))
    with p.expect_navigation():
        tap("replaceSave")
    assert js(
        "book.fox.life.round===1 && book.cockatoo.survival.normal.best===1 && localStorage.getItem('ppark-stamps')==='untouched'"
    )
    assert not errors, errors
    b.close()
    print(engine, "PASS")
