"""Touch interactions, clock, food, water, save migration and recovery in Living World."""

import os
import re
import sys
from playwright.sync_api import sync_playwright
from driver import instrument

engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
with sync_playwright() as api:
    browser = getattr(api, engine).launch(
        executable_path=os.getenv(engine.upper()),
        args=["--enable-unsafe-swiftshader"] if engine == "chromium" else [],
    )
    page = browser.new_page(
        is_mobile=True,
        has_touch=True,
        service_workers="block",
        viewport=dict(width=390, height=844),
    )
    page.set_default_timeout(25000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on(
        "console", lambda m: errors.append(m.text[:180]) if m.type == "error" else None
    )
    instrument(page)
    page.goto("http://localhost:3000/through-wild-eyes/")
    js = page.evaluate
    js(
        """localStorage.setItem("through-wild-eyes.v1", JSON.stringify({version:1,quality:0,sound:false,sensitivity:1.4}))"""
    )
    page.reload()
    previous = js("localStorage.getItem('through-wild-eyes.v1')")
    assert js(
        "prefs.quality===0 && !prefs.sound && prefs.sensitivity===1.4 && prefs.living"
    )

    def check_text():
        labels = js(
            """[document.title,document.body.textContent,...Array.from(document.querySelectorAll('[aria-label],[title],[alt]'), e=>[e.ariaLabel,e.title,e.alt,e.getAttribute('aria-label')].join(' '))].join(' ')"""
        )
        assert not re.search(
            r"Parramatta|Old Government House|George Street|Sydney", labels, re.I
        )

    def tap(*ids):
        for id in ids:
            page.locator("#" + id).tap()

    def start(id):
        tap(id)
        page.wait_for_selector('#hud[data-species="' + id + '"]')
        check_text()

    def step(seconds=0):
        return js("t=>sim.step(t)[0]", seconds)

    def cue():
        step()
        return page.inner_text("#actionText")

    def drink(skim):
        js("sim.reset(1);simulation.animal.water=40")
        step()
        tap("water")
        step()
        tap("cue", "flap")
        step(1)
        text = cue()
        print("Water", text)
        assert text == ("Skim & drink" if skim else "Land & drink")
        tap("cue")
        assert step(0.05) == ("Skimming" if skim else "Landing")
        assert js("simulation.animal.water<41")
        arrival = js("""()=>{for(let i=0;i<600;i++) {
            const state=sim.step(1/60)[0];
            if(simulation.animal.water>99)return [state,sim.position.y,sim.ground]
        }}""")
        print("Contact", arrival)
        assert arrival[0] == ("Flying" if skim else "Landed")
        assert abs(arrival[1] - (-0.345 if skim else arrival[2])) < 0.001
        if skim:
            assert step(0.2) == "Flying" and js("sim.position.y>-.345")

    def meal():
        tap("cue")
        step(0.25)
        assert cue() == "Feeding…"
        step(1.2)

    check_text()
    start("cockatoo")
    assert cue() == "Crack seeds"
    tap("cue")
    step(0.25)
    tap("flap")
    step(1.5)
    assert js("simulation.animal.meals===0")
    js("sim.reset(0)")
    step()
    meal()
    assert js("simulation.animal.meals===1 && simulation.animal.food>96")
    print("After seeds", cue())
    assert "berries" in cue()
    tap("cue", "flap")
    step(0.8)
    assert "Perch" in cue()
    tap("cue")
    assert step(0.1) == "Perching"
    assert step(9) == "Perched"
    assert js("sim.contact===3 && simulation.animal.branch===3")
    assert cue() == "Eat berries"
    meal()
    before = js("simulation.minutes")
    tap("sleep")
    assert js("simulation.minutes") == before + 30
    drink(False)
    tap("pause", "showMap")
    assert page.is_visible("#legend")
    tap("ok", "home")
    page.set_viewport_size(dict(width=844, height=390))
    start("fox")
    assert cue() == "Sip nectar"
    meal()
    assert js("simulation.animal.pollen===1")
    print("After nectar", cue())
    tap("cue", "flap")
    step(1.2)
    print("Next tree", cue())
    assert "Hang" in cue()
    tap("cue")
    assert step(0.1) == "Gripping"
    assert step(10) == "Hanging"
    assert cue() == "Sip nectar", cue()
    meal()
    assert js("simulation.animal.pollinated===1")
    drink(True)
    tap("pause", "home", "roam")
    start("cockatoo")
    assert page.is_hidden("#needs") and page.is_hidden("#cue")
    before = js("simulation.minutes")
    step(30)
    assert js("simulation.minutes") == before
    tap("pause", "home", "living")
    page.reload()
    start("cockatoo")
    assert js(
        "sim.contact===1 && simulation.animal.meals===2 && simulation.slots.fox.pollinated===1 && !simulation.active"
    )
    tap("sleep")
    step()
    assert js("simulation.time==='06:00' && simulation.active")
    # Dawn and midday share the day schedule but use different lighting.
    assert js("park.nature.water.material.uniforms.twilight.value===0.12")
    step(61)
    assert js("simulation.hour===8 && park.nature.water.material.uniforms.twilight.value===0")
    assert js("localStorage.getItem('through-wild-eyes.v1')") == previous
    assert js("JSON.parse(localStorage.getItem('through-wild-eyes.v2')).version===2")
    assert not errors, errors
    print(engine, "PASS")
    browser.close()
