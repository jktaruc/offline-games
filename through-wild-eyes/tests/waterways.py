"""Play every structured Duck route with real controls and a fixed physics clock."""
import os, sys, pathlib
from playwright.sync_api import sync_playwright
from driver import instrument

browser = sys.argv[1]
with sync_playwright() as api:
    b = getattr(api,browser).launch(executable_path=os.environ.get(browser.upper()),
            args=["--enable-unsafe-swiftshader"] if browser=="chromium" else [])
    p = b.new_page(is_mobile=True,has_touch=True,viewport=dict(width=390,height=844),service_workers="block")
    p.set_default_timeout(35000)
    js = p.evaluate
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    instrument(p)
    p.goto(os.getenv("TWE_URL","http://localhost:3000/through-wild-eyes/"))
    def tap(*ids):
        for key in ids: p.tap("#"+key)
    def step(t=.05):
        return js("""t=>{let s;for(let j=0;j<Math.round(t*20);j++) s=sim.step(.05);return s[0]}""",t)
    def shot(name):
        if os.getenv("TWE_SHOTS"):
            p.wait_for_load_state("networkidle")
            js("()=>new Promise(done=>requestAnimationFrame(()=>{sim.capture();requestAnimationFrame(()=>{sim.capture();done()})}))")
            p.screenshot(path=str(pathlib.Path(os.environ["TWE_SHOTS"])/(name+".jpg")),quality=90)
    def start(mode):
        tap(mode,"duck")
        if mode=="survival":
            p.tap("#intensities button[value=normal]")
            tap("ok")
        else:
            p.wait_for_selector("#briefing")
            tap("ok")
        p.wait_for_selector('#hud[data-species=duck]')
        step(.4)
    def finish(day=0):
        for attempt in range(33):
            g=js("trip.goal && [trip.index,trip.goal.event,trip.goal.site,trip.days,trip.family]")
            if not g or day and g[3]>=day: return
            i,action,site,_,family=g
            label=p.inner_text("#actionText")
            print(i,action,site,label)
            if family:
                assert js("guide.escorting && $('flap').hidden")
            if label=="Take off":
                tap("flap")
                assert step(3) in ["Flying","Gliding"]
                tap("cue")
                step(17)
            elif " m" in label:
                tap("cue")
                if action=="guide":
                    step(4)
                    assert js("guide.escorting")
                    shot("duck-family")
                for n in range(44):
                    step(2)
                    if " m" not in p.inner_text("#actionText") or js("trip.goal?.event")!=action: break
            else:
                tap("cue")
                step(2)
            assert not errors,errors
        raise AssertionError(js("[trip.goal,sim.position,$('hint').textContent]"))
    start("life")
    assert js("guide.young && $('flap').hidden")
    shot("duck-first-swim")
    finish()
    p.wait_for_selector("#finish")
    assert js("book.duck.family && book.duck.life.round===1")
    tap("again")
    p.wait_for_selector("#briefing")
    assert js("trip.round===1 && trip.goal.site===3")
    tap("ok","pause","home")
    for r in range(4):
        start("adventure")
        assert js("trip.round")==r
        if r==2:
            tap("cue")
            step(.5)
            tap("pause")
            p.reload()
            start("adventure")
            assert js("trip.family && guide.escorting")
        finish()
        p.wait_for_selector("#finish")
        tap("ok")
    start("survival")
    finish(2)
    tap("pause","home")
    backup = js("readBackup(JSON.stringify(snapshot()))")
    assert backup["progression"]["duck"]["survival"]["normal"]["best"]==2
    assert backup["adventures"]["duck"]["round"]==4
    assert backup["progression"]["duck"]["life"]["round"]==1
    tap("book")
    with p.expect_download() as request:
        tap("exportSave")
    path = request.value.path()
    p.set_input_files("#saveFile",path)
    p.wait_for_selector("#replaceSave")
    with p.expect_navigation(wait_until="domcontentloaded"):
        tap("replaceSave")
    start("survival")
    assert js("trip.days===2 && book.duck.adventures===4")
    assert not errors,errors
    print(browser,"Duck story, descendant, all four adventures, family reload, two survival days PASS")
    b.close()
