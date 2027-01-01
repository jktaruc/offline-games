"""Visual Overhaul browser checks. Use a disposable loopback build and profile."""
from pathlib import Path
import argparse, json, os, re, time
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
import contextlib

class Quiet(SimpleHTTPRequestHandler):

    def log_message(self, *args):
        pass

@contextlib.contextmanager
def session(root, extras=()):
    global server
    server = s = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=root))
    Thread(target=s.serve_forever, daemon=True).start()
    origin = f'http://127.0.0.1:{s.server_port}'
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path=os.environ.get('TWE_CHROMIUM'), args=['--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader', '--no-zygote', '--disable-breakpad', '--disable-accelerated-2d-canvas', '--disable-gpu-compositing', *extras], timeout=90000)
            try:
                yield (b, origin + '/through-wild-eyes-visual-overhaul/')
            finally:
                b.close()
    finally:
        s.shutdown()
        s.server_close()

base = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('root', type=Path, help='Build containing Visual Overhaul and its sibling park')
parser.add_argument('evidence', type=Path, help='A new directory for results')
parser.add_argument('--reuse-reflection', action='store_true', help='Use one sky reflection during fixed-step simulation checks on software GPUs.')
parser.add_argument('--suite', choices=['routes', 'mobile', 'follow', 'touch', 'notices', 'stories', 'modes', 'family', 'career', 'sessions', 'offline', 'reload', 'cold', 'adventures', 'showcase', 'social', 'progression', 'all'], default='all')
parser.add_argument('--showcase-preset', choices=['low', 'high'], default='low',
                    help='Quality for --suite showcase. Other suites use their usual presets.')
args = parser.parse_args()
if args.showcase_preset != 'low' and args.suite != 'showcase':
    parser.error('--showcase-preset high requires --suite showcase')
out = args.evidence
out.mkdir(parents=True, exist_ok=False)
start = time.monotonic()

def say(*s):
    print(round(time.monotonic() - start, 2), *s, flush=True)

def output(name, data):
    (out / name).write_text(json.dumps(data, indent=2, ensure_ascii=False))

def ready(sp='cockatoo', width=390, height=844, autostart=False):
    global p, ctx, errors, logs
    ctx = b.new_context(viewport={'width': width, 'height': height}, is_mobile=True, has_touch=True, device_scale_factor=1)
    errors = []
    logs = []
    p = ctx.new_page()
    p.set_default_timeout(12000)
    p.on('pageerror', lambda e: (say('ERROR', str(e)[:350], e.stack[:350]) if len(errors) < 5 else None, errors.append(e.stack)))
    p.on('console', lambda c: (say(c.type, c.text[:250]) if c.type in ['error', 'warning'] and len(logs) < 15 else None, logs.append([c.type, c.text[:300]])))
    p.on('response', lambda r: say('bad status', r.status, r.url[-80:]) if r.status >= 400 else None)
    p.on('crash', lambda: say('CRASH'))
    say('page')
    p.goto(url + '?q=' + args.showcase_preset + ('&species=' + sp + '&autostart=1' if autostart else ''), wait_until='domcontentloaded', timeout=90000)
    say('loaded')
    p.wait_for_function('TWE.tReady||TWE.failed', timeout=280000, polling=300)
    say('ready', p.evaluate('[TWE.build,TWE.tReady,TWE.failed]'))
    assert p.evaluate('!!TWE.tReady && !TWE.failed')
    output('browser.json', p.evaluate("""() => ({
        build: TWE.build, browser: navigator.userAgent,
        gl: __twe.renderer.getContext().getParameter(__twe.renderer.getContext().VERSION)
    })"""))

def ev(expr):
    return p.evaluate('(async()=>{const g=window.__twe,a=g?.animal,$=id=>document.getElementById(id);return (' + expr + ')})()')

def do(expr):
    return p.evaluate('(async()=>{const g=window.__twe,a=g?.animal,$=id=>document.getElementById(id);' + expr + '})()')

def snap(name):
    p.screenshot(path=str(out / (name + '.png')), timeout=95000)
    say('snap', name)

def tap(id):
    p.locator('#' + id).tap(timeout=70000)
    say('tapped', id)

def what():
    say(ev('[g.started,g.mode,a?.species.id,a?.state,g.t,g.paused,g.renderer.info.render.calls,g.renderer.info.render.triangles,document.body.innerText.slice(0,420)]'))

def freeze():
    """Keep the initialized 3D scene, then let tests drive the built-in fixed step."""
    do('g.renderer.setAnimationLoop(null);window.tick=(n=1)=>{g.step(n);g.hud.update(.22)};window.redraw=()=>g.frame()')

    if args.reuse_reflection:
        # Preserve the initial WebGL texture during time jumps, as in the preset
        # matrix. This affects reflections only, never controls, game time or physics.
        do("const sky=g.W.atmo, map={texture:sky.env.texture,dispose(){}};sky.env=map;sky.pmrem.fromScene=()=>map")
        say('Using the initial environment reflection in this fixed-step session.')

def begin(sp='cockatoo'):
    ready(sp)
    do("$('" + ('ldBat' if sp == 'flyingfox' else 'ldCockatoo') + "').click();g.renderer.setAnimationLoop(null)")
    freeze()
    what()

def step(n=1):
    ev(f'tick({n})')

def size(w, h):
    p.set_viewport_size({'width': w, 'height': h})
    p.wait_for_timeout(180)

def runjs(s):
    return p.evaluate((base / (s + '.js')).read_text())

def layout_matrix():
    summary = []
    for sp in ['cockatoo', 'flyingfox']:
        do(f"g.setMode('free');g.setSpecies('{sp}');g.setMode('survival');g.onAction('primary-down');tick(5);g.hud.openMenu();if(!$('qUpDown').checked)$('qUpDown').click();$('qText').value='larger';$('qText').onchange();$('wildGuide').open=true;g.hud.closeMenu();g.dyn.guide(true);tick(5)")
        for w, h in [(390, 844), (320, 568), (375, 667), (667, 375), (844, 390), (1280, 720)]:
            size(w, h)
            for hand in [False, True]:
                do('if($("qLefty").checked!==' + json.dumps(hand) + ')$("qLefty").click();g.hud.update(.25)')
                # Keep a combined family/level notice present through the size change.
                # An active warning or steering instruction must remain readable too.
                do("g.hud.toast('Silk learned the route. Social confidence improved to level 1.',60000);if(!g.hud.prompt)g.hud.say('Hungry: find food')")
                p.wait_for_timeout(375)
                check = runjs('layout')
                check['lefty'] = hand
                check['prompt'], check['objective'] = ev("[$('prompt').innerText,!$('obj').hidden]")
                assert check['prompt'] and check['objective'],check
                summary.append(check)
                if any((check[k] for k in ['hits', 'small', 'bad', 'overlap'])):
                    say('layout alert', check)
        say(sp, 'layout complete')
    do("clearTimeout(g.hud._tt);$('toast').classList.remove('on')")
    size(390, 844)
    (out / 'layout-test.json').write_text(json.dumps(summary, indent=2))

def notice_matrix():
    """Keep the homecoming prompt alive through rotation and hand changes."""
    rows = []
    for sp in ('cockatoo', 'flyingfox'):
        do(f'''g.setMode('free');g.setSpecies('{sp}');g.placeAtStart(g.animal);
          g.save.settings.tips=false;g.hud.openMenu();
          if (!$('qUpDown').checked) $('qUpDown').click();
          $('qText').value='larger';$('qText').onchange();g.hud.closeMenu();tick(3)''')
        for w, h in [(390, 844), (320, 568), (375, 667), (667, 375), (844, 390),
                     (704, 840), (768, 1024), (1024, 768), (1280, 720)]:
            size(w, h)
            for hand in (False, True):
                do('if($("qLefty").checked!==' + json.dumps(hand) + ')$("qLefty").click();g.hud.update(.25)')
                p.wait_for_timeout(180)
                result = runjs('notices')
                assert (result['sp'], result['w'], result['h'], result['lefty']) == (sp, w, h, hand), result
                if rows and rows[-1]['sp'] == sp:
                    assert result['carried'], result
                rows.append(result)
                if result['blocks']:
                    say('notice overlap', result)
        output('notices.json', rows)
    do("clearTimeout(g.hud._tt);$('toast').classList.remove('on')")
    size(390, 844)
    say('notice checks', len(rows))
    assert not any(r['blocks'] for r in rows)

def padtest():
    """Real Chromium touch events, including simultaneous fingers and cancel."""
    from contextlib import suppress
    client = ctx.new_cdp_session(p)

    def event(kind, points):
        client.send('Input.dispatchTouchEvent', dict(type='touch' + kind, touchPoints=[dict(x=x, y=y, id=i) for i, (x, y) in enumerate(points)]))

    def mid(id):
        x, y, w, h = ev("(()=>{let {x,y,width,height}=$('" + id + "').getBoundingClientRect();return [x,y,width,height]})()")
        return (x + w / 2, y + h / 2)

    def inspect():
        return ev('(()=>{const I=g.input.read();return [I.flap,I.ascend,I.descend,Math.round(I.x*100),g.input.stick.id,I.zoom]})()')
    seen = []
    for sp in ['cockatoo', 'flyingfox']:
        do(f"g.setMode('free');g.setSpecies('{sp}');g.placeAtStart(g.animal);g.save.settings.tips=false;tick(5)")
        for side in [False, True]:
            do('if($("qLefty").checked!==' + json.dumps(side) + ')$("qLefty").click();if(!$("qUpDown").checked)$("qUpDown").click();g.hud.update(.25)')
            p.wait_for_timeout(150)
            for name in ['bUp', 'bDown']:
                event('Start', [mid(name)])
                p.wait_for_timeout(80)
                result = inspect()
                event('End', [])
                p.wait_for_function('!__twe.input.held.up&&!__twe.input.held.down', timeout=3500)
                end = inspect()
                assert result[1:3] == [name == 'bUp', name == 'bDown'] and end[1:3] == [False, False], (name, result, end)
            x, y = mid('stickBase')
            flap = mid('bPrimary')
            event('Start', [(x, y)])
            event('Start', [(x, y), flap])
            event('Move', [(x + 30, y - 10), flap])
            step(5)
            read = inspect()
            event('Cancel', [])
            p.wait_for_function('!__twe.input.held.primary&&__twe.input.stick.id===null', timeout=3500)
            end = inspect()
            say('touch', sp, side, read, end)
            assert read[0] and abs(read[3]) > 10 and (not end[0]) and (end[3:5] == [0, None])
            event('Start', [flap])
            p.wait_for_timeout(70)
            p.evaluate("window.dispatchEvent(new Event('blur'))")
            assert not inspect()[0]
            event('Cancel', [])
            event('Start', [(x, y)])
            size(844, 390)
            assert inspect()[4] is None
            with suppress(Exception):
                event('Cancel', [])
            size(390, 844)
            seen.append([sp, side, read, end])
    (out / 'touches.json').write_text(json.dumps(seen, indent=2))

def trip(sp, shots=True):
    """Pilot both legs with simulated stick input and tap the share button."""
    route = ev("setupTrip('" + sp + "')")
    say(route)
    triplog = [route]

    def record(phase):
        state = ev("[a.state,a.site?.tree,g.food?.kind,g.dyn.cur?.id,$('objText').innerText,$('toast').textContent,g.pair.company?.trip?.state.step,g.pair.members?.map(x=>x.a.state),g.nanFixes||0]")
        triplog.append([phase, state])
        say(phase, state)

    def fly(goal):
        r = ev("pilot('" + goal + "',38)")
        triplog.append([goal, r])
        say(goal, r[:3])
    fly('meal')
    step(235)
    record('at meal')
    if shots:
        do('redraw()')
        snap(sp + '-meal')
    tap('bCall')
    step(4)
    record('decision')
    if ev("g.pair.company?.trip?.state.step==='home'"):
        fly('home')
        step(245)
        record('back home')
        check = runjs('layout')
        check['return'] = ev("[$('toast').textContent,$('toast').classList.contains('on'),!!g.dyn.cur?.family]")
        output(sp + '-return-layout.json',check)
        assert 'learned the route' in check['return'][0] and check['return'][1:] == [True,False],check
        assert not [hit for hit in check['overlap'] if 'toast' in hit] and 'toast' not in check['bad'],check
        if shots:
            do('redraw()')
            snap(sp + '-home')
    f = ev('g.rec().wild.family')
    triplog.append(f)
    say(sp, 'result', f['bonds'], f['trip'], len(errors))
    (out / (sp + '-results.json')).write_text(json.dumps(triplog, indent=2))

def stories(animals=['cockatoo', 'flyingfox'], chapters=range(6)):
    for sp in animals:
        for i in chapters:
            entry = ev(f'chapter("{sp}",{i})')
            say(entry)
            (out / (sp + str(i) + '.json')).write_text(json.dumps(entry))

def careers():
    scores = []
    for sp in ['cockatoo', 'flyingfox']:
        for i in range(3):
            result = ev(f'challenge("{sp}",{i})')
            say(result)
            scores.append(result)
            (out / 'career-browser.json').write_text(json.dumps(scores))

def sessions(animals=('cockatoo', 'flyingfox'), tasks=('survival', 'explore', 'scenic', 'lab', 'daily', 'generation')):
    runjs('stories')
    runjs('sessions')
    results = []
    for sp in animals:
        for task in tasks:
            row = ev(f'checkSession("{sp}","{task}")')
            say(row)
            results.append(row)
            output('sessions.json', results)
    return results

def cold_start():
    """Stop the HTTP server, verify the full cache, then start both 3D stories."""
    global ctx, p, errors
    errors = []
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    p = ctx.new_page()
    p.set_default_timeout(120000)
    p.on('pageerror', lambda error: errors.append(str(error)))
    say('open')
    p.goto(url + '?fallback=1', wait_until='domcontentloaded')
    p.wait_for_function('navigator.serviceWorker.controller')
    manifest = p.evaluate("fetch('manifest.json').then(r=>r.json())")
    build = manifest['build']
    say('ready', build)
    paths = ['index.html', '../parramatta-park-v3/data/manifest.json?v=' + build, '../parramatta-park-v3/data/park_v1.json'] + [i + ('?v=' + build if i.endswith('.js') else '') for i in manifest['files']] + manifest['shared']['code'] + [i + '?v=' + manifest['shared']['build'] for i in manifest['shared']['assets']]
    server.shutdown()
    server.server_close()
    say('server stopped')
    ctx.set_offline(True)
    say('offline')
    p = ctx.new_page()
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.on('requestfailed', lambda req: say('failed', req.url[-100:]))
    resp = p.goto(url + '?fallback=1', wait_until='domcontentloaded', timeout=90000)
    say('fresh tab', resp.status, resp.from_service_worker)
    misses = p.evaluate('async files=>{const errs=[];for(let i=0;i<files.length;i+=6)await Promise.all(files.slice(i,i+6).map(async path=>{try{const r=await fetch(path);if(!r.ok||!(await r.arrayBuffer()).byteLength)errs.push(path)}catch(e){errs.push(path)}}));return errs}', paths)
    status = dict(build=build, servedByWorker=resp.from_service_worker, online=ev('navigator.onLine'), files=len(paths), missing=misses, status=resp.status, serverStopped=True)
    say(status)
    output('cache.json', status)
    assert not misses and (not status['online']) and resp.from_service_worker
    say('full offline load')
    resp = p.goto(url + '?q=low', wait_until='commit', timeout=100000)
    say('commit', resp.status, resp.from_service_worker)
    p.wait_for_function('window.TWE && (TWE.tReady||TWE.failed)', timeout=225000, polling=300)
    say('ready', ev('[TWE.tReady,TWE.failed]'))
    assert ev('!!TWE.tReady')
    do("$('ldBat').click();g.renderer.setAnimationLoop(null)")
    freeze()
    step(3)
    for sp in ['flyingfox', 'cockatoo']:
        state = do(f"g.setMode('free');g.setSpecies('{sp}');g.hud.openMenu();$('mStory').click();tick(3);g.persist();return [g.story?.step.id,g.story?.seed,g.animal.state]")
        say('offline step', sp, state)
        status[sp] = state
    output('offline-3d.json', status)
    assert status['cockatoo'][0] == 'fly' and status['flyingfox'][0] == 'depart'
    assert not errors, errors

def adventures():
    runjs('adventures')
    rows = []
    for expr in ['riverCheck()', "tourCheck('cockatoo')", "tourCheck('flyingfox')"]:
        row = ev(expr)
        say(row)
        rows.append(row)
        output('adventures.json', rows)
    assert all(row['passed'] for row in rows) and not errors

def offline(same_tab=False):
    """Verify that two independent saves resume after closing the first tab or refreshing it, with the server down."""
    global p
    do("g.setMode('free');g.save.settings.tips=false;g.persist();\n for(const sp of ['cockatoo','flyingfox']){\n  g.setSpecies(sp);g.setMode('story',{restart:true});tick(3);g.persist();g.setMode('free');\n }\n g.persist()")
    p.wait_for_function('navigator.serviceWorker.controller!=null', timeout=40000)
    query = "() => {const x=JSON.parse(localStorage.getItem('twe-visual-overhaul-save'));return ['cockatoo','flyingfox'].map(s=>{let y=x.species[s];return [s,y.life.gen,y.wild.story?.step,y.wild.story?.seed,y.wild.family?.links.length]})}"
    before = p.evaluate(query)
    say('saved', before)
    routes = {}
    if args.suite == 'routes':
        flown = json.loads((out / 'follow.json').read_text())
        for sp in ('cockatoo', 'flyingfox'):
            routes[sp] = flown[sp]['follow']['arrival']['patch']
    if not same_tab:
        p.close()
        say('closed original tab')
    server.shutdown()
    server.server_close()
    say('server stopped')
    if not same_tab:
        p = ctx.new_page()
        p.on('pageerror', lambda error: errors.append(str(error)))
        p.on('requestfailed', lambda req: say('failed', req.url[-110:]))
        p.on('console', lambda msg: say(msg.type,msg.text[:190]) if msg.type in ['error','warning'] else None)
        say('new tab')
    ctx.set_offline(True)
    say('offline')
    resumed = {}
    try:
        if same_tab:
            response = p.reload(wait_until='commit', timeout=180000)
        else:
            response = p.goto(url + '?q=low', wait_until='commit', timeout=180000)
        say('navigation', response.status, response.from_service_worker)
        p.wait_for_function('window.TWE', polling=250, timeout=150000)
        for attempt in range(20):
            state = ev("[TWE.tReady,TWE.failed,TWE.frac,$('ldStatus').textContent,$('fallback').classList.contains('on')]")
            say('loading',state)
            if state[0] or state[1] or state[4]:
                break
            p.wait_for_timeout(7000)
        assert state[0],state
        say('offline page', response.status, response.from_service_worker, ev('[TWE.tReady,TWE.failed,navigator.onLine]'))
        assert ev('!TWE.failed && !navigator.onLine') and response.from_service_worker
        after = p.evaluate(query)
        assert before == after, (before, after)
        do("$('ldCockatoo').click();g.renderer.setAnimationLoop(null)")
        freeze()
        if routes:
            checked = {}
            for sp, name in [('cockatoo', 'Cloud'), ('flyingfox', 'Silk')]:
                row = do(f"""g.setMode('free');g.setSpecies('{sp}');tick(2);
                  g.hud.openMenu();$('wildGuide').open=true;
                  const f=g.rec().wild.family;
                  const buttons=Array.from($('wildBody').querySelectorAll('button'),b=>b.textContent);
                  g.hud.closeMenu();
                  return {{learned:f.learned?.friend, guided:f.journal.some(e=>e.role==='friend' && e.event==='guided'),
                    follow:buttons.find(t=>t.startsWith('Follow {name}'))}}""")
                say('offline guide', sp, row)
                checked[sp] = row
                output('offline-routes.json', checked)
                assert row.get('learned') == routes[sp] and row['guided'] and row.get('follow'), row
        for sp in ['cockatoo', 'flyingfox']:
            state = do(f"g.setMode('free');g.setSpecies('{sp}');g.hud.openMenu();$('mStory').click();tick(2);return [g.story?.step.id,g.story?.seed,g.animal.state]")
            assert state[:2] == next((row[2:4] for row in before if row[0] == sp)), state
            resumed[sp] = state
            say('offline resumed', sp, state)
        (out / 'offline-check.json').write_text(json.dumps(dict(status=response.status, fromWorker=response.from_service_worker, serverStopped=True, sameTab=same_tab, resumed=resumed, before=before, after=after, build=ev('TWE.build'), errors=errors[:3])))
    finally:
        ctx.set_offline(False)

def fly_and_share(sp, data, learned=False):
    if not learned:
        data["mealPilot"] = ev("pilot('meal', 50)")
    else:
        result = ev("routeTest.follow(true)")
        if result["capture"]:
            data["frame"] = result["pose"]
            snap(sp + "-following")
            result = ev("routeTest.follow(false)")
        samples = data["samples"] = result["samples"]
        # Require at least 0.6 s of consecutive, simultaneous flight
        # with the friend closer to the selected meal than the player.
        streak = longest = 0
        for row in samples:
            ahead = row["player"] == row["friend"] == "fly" and row["ahead"] >= 2
            streak = streak + 1 if ahead else 0
            longest = max(longest, streak)
        data["longestLeadSeconds"] = round(.2*longest, 1)
        say(sp, "longest observed lead", data["longestLeadSeconds"], "s")
        assert longest >= 3 and all(s.get("lead") == "friend" for s in samples), samples[-3:]
        assert data.get("frame", {}).get("marker"), "No visible guide during the lead"
    arrival = data["arrival"] = ev("routeTest.settle('meal')")
    say(sp, "at meal", arrival)
    assert arrival.get("step") == "meal" and ev("g.pair.company.trip.canOffer()"), arrival
    assert ev("$('bCall').getAttribute('aria-label')") == "Share"
    tap("bCall")
    step(4)
    shared = data["shared"] = ev("routeTest.status()")
    assert shared.get("step") == "home" and shared["shared"], shared
    assert shared["portions"] == arrival["portions"] - 1, shared
    data["homePilot"] = ev("pilot('home', 55)")
    home = data["home"] = ev("routeTest.settle('home')")
    say(sp, "returned", home)
    assert not home["onTrip"] and not home.get("step") and home["taught"], home
    assert home["learned"] == arrival["patch"] and home["guided"] == int(learned), home
    assert not home["marker"] and not home["fixes"] and not home["autopilot"], home


def teach_then_follow(sp, name, row):
    first, second = row["teach"], row["follow"]
    first["choice"] = ev(f"setupTrip('{sp}')")
    assert first["choice"][:2] == ["free", "family"], first
    first["start"] = ev("routeTest.status()")
    assert not first["start"].get("lead") and not first["start"]["taught"], first
    fly_and_share(sp, first)
    tap("bMenu")
    do("$('wildGuide').open=true")
    button = p.locator('#wildBody button').filter(has_text=re.compile('^Follow ' + name + r'\b'))
    second["choices"] = p.locator('#wildBody button').all_text_contents()
    assert ev("g.paused") and button.count() == 1, second["choices"]
    button.tap(timeout=90000)
    step(40)
    start = second["start"] = ev("routeTest.status()")
    say(sp, "follow selection", start)
    assert start.get("lead") == "friend" and start["patch"] == first["home"]["learned"], start
    assert start["step"] == "meal" and not start["paused"] and not start["autopilot"], start
    fly_and_share(sp, second, True)
    assert second["arrival"]["patch"] == first["arrival"]["patch"], second["arrival"]
    saved = row["saved"] = ev("JSON.parse(localStorage.getItem('twe-visual-overhaul-save')).species[a.species.id].wild.family")
    assert saved["trip"] is None and any(e["event"] == "guided" and e["role"] == "friend"
                                         for e in saved["journal"]), saved
    row["passed"] = True


def social():
    """Use real touch input on both docks and check the rendered camera projection."""
    results = {}
    for sp in ('cockatoo', 'flyingfox'):
        do(f"g.setMode('free');g.setSpecies('{sp}',{{quiet:true}});g.clock.set({8 if sp=='cockatoo' else 22});g.applyLighting()")
        do("""
          g.eco.weather.phase='clear';
          window.socialStep=n=>{
            for(let i=0;i<n;i++)g.advance(.05);
            g.lens.refresh(g.birdLife.focus,g.foxLife.focus);
          };
          socialStep(72);
          const shot=g.animal.species.id==='cockatoo'?g.birdLife.focus:g.foxLife.play.focus;
          if(!g.lens.options.includes(shot))throw Error('Missing pair');
          g.lens.open(shot);
          g.timer.getDelta=()=>.05;
        """)
        p.wait_for_timeout(450)
        for w,h in ((390,844),(844,390)):
            size(w,h)
            key = f'{sp}-{w}'
            rows = results[key] = {}
            for button, panel in [('lensName','lensNotes'),('lensSignal','signalPanel')]:
                tap(button)
                do("socialStep(1)")
                rect = do("""
                  const panel=$('%s'), s=g.lens.begin(.05);
                  if(!s || panel.hidden)throw Error('Panel did not open');
                  try {
                    const r=panel.getBoundingClientRect();
                    g.camera.updateMatrixWorld();
                    const c=s.focus.clone().project(g.camera);
                    const x=innerWidth*(c.x+1)/2,y=innerHeight*(1-c.y)/2;
                    const margin=innerWidth>innerHeight ? x-r.right : y-r.bottom;
                    return {x,y,margin,top:r.top,bottom:r.bottom,left:r.left,right:r.right};
                  } finally { s.end() }
                """ % panel)
                rows[panel]=rect
                assert rect['margin']>25 and 0<rect['x']<w and 0<rect['y']<h, rect
                assert rect['top']>=-1 and rect['bottom']<=h+1 and rect['left']>=-1 and rect['right']<=w+1, rect
                if panel=='lensNotes':
                    tap(button)
                    do('socialStep(1)')
            p.locator('#signalActions [data-signal="contact"]').tap(timeout=60000)
            assert ev("g.communication.cue?.action==='contact'")
            do("socialStep(25)")
            assert ev("g.communication.cue?.answering")
            if w>h:
                do("redraw()")
                snap('answer-'+sp)
            rows['response']=do("""
              const {group,index}=g.communication.cue;
              socialStep(76);
              const {name,reply,action}=g.communication.last;
              return {name,reply,action,known:g.communication.recognises(group,index)};
            """)
            assert rows['response']['known'] and rows['response']['reply']=='yes', rows
            say('Social', key, rows['response'])
            output('social.json',results)
        do("g.lens.close()")


def learned_routes():
    # Start with a fresh profile so neither companion knows a route yet.
    p.set_default_timeout(120000)
    runjs("pilot")
    runjs("follow")
    results = {}
    for sp, name in [("cockatoo", "Cloud"), ("flyingfox", "Silk")]:
        row = results[sp] = dict(teach={}, follow={}, passed=False)
        try:
            teach_then_follow(sp, name, row)
        except Exception as error:
            row["error"] = repr(error)[:1000]
            say(sp, "FAILED", row["error"])
        finally:
            output("follow.json", results)
            output("errors.json", errors)
    assert not errors, errors
    assert all(r["passed"] for r in results.values()), "Review follow.json for the failed leg"
    say("PASS both companions taught, followed and recorded")


with session(args.root) as (b, url):
    if args.suite in ('cold', 'adventures'):
        cold_start()
        if args.suite == 'adventures':
            adventures()
        raise SystemExit()
    begin()
    step(4)

    def want(s):
        mobile = ('touch', 'notices', 'offline')
        groups = {'progression': ('stories', 'career', 'sessions', 'offline'),
                  'mobile': mobile, 'routes': mobile}
        return args.suite in (s, 'all') or s in groups.get(args.suite, ())
    try:
        if args.suite in ('follow', 'routes', 'all'):
            learned_routes()
        if want('touch'):
            padtest()
            layout_matrix()
            matrix = json.loads((out / 'layout-test.json').read_text())
            assert all((not (q['hits'] or q['bad'] or q['small'] or q['overlap']) for q in matrix))
        if want('notices'):
            notice_matrix()
        if want('family'):
            runjs('pilot')
            for species in ['cockatoo', 'flyingfox']:
                trip(species)
                assert ev("g.rec().wild.family.trip===null&&g.rec().wild.family.bonds.friend.includes('taught')")
        if want('modes'):
            results = runjs('modes')
            output('modes.json', results)
            assert all((item[2] for item in results))
        failures = []
        if want('stories'):
            runjs('pilot')
            runjs('stories')
            stories()
            for species in ['cockatoo', 'flyingfox']:
                for i in range(6):
                    if not json.loads((out / (species + str(i) + '.json')).read_text()).get('passed'):
                        failures.append((species, i))
        if want('career'):
            runjs('challenges')
            careers()
            if not all(r.get('done') for r in json.loads((out / 'career-browser.json').read_text())):
                failures.append('career')
        if want('sessions'):
            rows = sessions()
            if not all(row['passed'] for row in rows):
                failures.append('sessions')
        if args.suite == 'social':
            social()
        if want('showcase'):
            rows = {'preset': ev('g.presetName')}
            assert rows['preset'] == args.showcase_preset, rows
            for scenario in ('river', 'cockatoo', 'flyingfox', 'flight'):
                rows[scenario] = p.evaluate((base / 'showcase.js').read_text(), scenario)
                say(scenario, rows[scenario])
                output('showcase.json', rows)
            if args.suite == 'showcase':
                # Compare the newly hydrated game records, not just the same
                # in-memory objects or a fresh read of localStorage.
                proof = '''() => {
                  const s = __twe.save.species;
                  return [s.flyingfox.story.dusk, s.cockatoo.state, s.flyingfox.state];
                }'''
                before = p.evaluate(proof)
                assert before[0]['wins'] == rows['river']['wins'] and before[1:] == ['perch', 'hang'], before
                p.reload(wait_until='domcontentloaded', timeout=90000)
                p.wait_for_function('window.TWE && (TWE.tReady || TWE.failed)', timeout=280000, polling=300)
                assert ev('!!TWE.tReady && !TWE.failed')
                rows['reloaded'] = p.evaluate(proof)
                assert rows['reloaded'] == before, (before, rows['reloaded'])
                output('showcase.json', rows)
        if want('adventures'):
            adventures()
        if args.suite == 'reload':
            offline(same_tab=True)
        elif want('offline'):
            offline()
        assert not errors, errors[:3]
        assert not failures, failures
    finally:
        output('errors.json', errors)
