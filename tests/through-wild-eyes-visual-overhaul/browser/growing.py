"""Watch a local family, teach a practice youngster, release it and meet it again."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
from threading import Thread
import time

from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def log(*values):
    print(round(time.monotonic() - started, 2), *values, flush=True)


def write(name, data):
    (args.evidence / name).write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding='utf-8')


def saved(page):
    # Only the two new records and campaign progress are compared. The
    # existing flight counters and saved camera position can legitimately move.
    return page.evaluate("""() => {
      const s=JSON.parse(localStorage.getItem('twe-visual-overhaul-save'));
      return Object.fromEntries(Object.entries(s.species).map(([id,v])=>[id,{
        life:v.life,growth:v.wild?.growth,neighbours:v.wild?.neighbours}]));
    }""")


def check_species(page, sp, row):
    bird = sp == 'cockatoo'
    other = 'flyingfox' if bird else 'cockatoo'
    resting = 'perch' if bird else 'hang'
    name = 'Pip' if bird else 'Fig'

    def tap(control):
        page.locator('#' + control).tap(timeout=25000)
        log(sp, 'tap', control)

    def choose(label):
        if not page.evaluate('__twe.paused'):
            tap('bMenu')
        if not page.locator('#wildGuide').evaluate('el => el.open'):
            page.locator('#wildGuide > summary').tap()
        menu = page.locator('#wildBody')
        button = menu.get_by_role('button', name=label, exact=True)
        assert button.count() == 1, (label, menu.inner_text()[:1400])
        box = button.bounding_box()
        assert box and min(box['width'], box['height']) >= 43.9, (label, box)
        button.tap(timeout=25000)
        log(sp, 'choose', label)
        assert not page.evaluate('__twe.paused'), menu.inner_text()[:1400]

    def observe(key, command='status()'):
        state = row[key] = page.evaluate('growingPilot.' + command)
        child = state.get('child') or {}
        local = state.get('neighbours') or {}
        log(sp, key, state['time'], state['player']['state'], state['stage'], state.get('phase'),
            child.get('state'), child.get('gap'), state['call'], local.get('phase'), state['toast'])
        write('growing.json', report)
        assert state['species'] == sp
        return state

    def wait(event, seconds, key=None):
        state = observe(key or event, f"wait('{event}',{seconds})")
        assert state['hit'], (event, state['trail'][-4:], state['objective'])
        return state

    def frame(label):
        data = observe(label + 'Frame', 'draw()')
        page.screenshot(path=str(args.evidence / f'{sp}-{label}.png'))
        layout = data['layout'] = page.evaluate(Path(__file__).with_name('layout.js').read_text(encoding='utf-8'))
        if any(layout[k] for k in ('bad','small','hits','overlap')):
            log(sp, label, 'layout alert', layout)
        return data

    def fly(stage):
        tap('bPrimary')
        aimed = observe(stage + 'Aim', f"fly('{stage}')")
        assert aimed.get('control') in ('bLand', 'bAlt'), (stage, aimed['trail'][-4:])
        tap(aimed['control'])

    # Use the ordinary Free Roam start and leave all positions, conditions,
    # food, save contents and story progress to the game thereafter.
    page.evaluate("""sp => {
        const g=__twe;
        if(g.paused) g.hud.closeMenu();
        g.setMode('free');g.setSpecies(sp);g.placeAtStart(g.animal);
    }""", sp)
    if args.tablet:
        page.set_viewport_size({'width': 768, 'height': 1024} if bird else {'width': 1024, 'height': 768})
    row['viewport'] = page.viewport_size
    initial = observe('initial', 'advance(8)')
    assert initial['player']['state'] == resting
    before = saved(page)

    if args.kin and bird:
        # The extended multi-generation run takes several minutes of game
        # time. Use the in-game Calm setting to exercise both families.
        tap('bMenu')
        page.locator('#qWeather').select_option('calm')
        tap('menuX')
    choose('Watch neighbours')
    observe('watching', 'look()')
    neighbours = frame('neighbours')['neighbours']
    assert neighbours['adult']['onScene'] and neighbours['young']['onScene'], neighbours
    alert = wait('alert', 35)
    assert alert['neighbours']['alert']
    tap('bCall')
    helped = observe('helped', 'advance(8)')['neighbours']
    assert helped['helped'] and not page.evaluate('!!__twe.pair.members'), helped
    meal = wait('neighbourMeal', 155)
    assert any(r.get('state') == 'fly' for r in meal['trail'])
    assert meal['neighbours']['meals'] > 0

    choose('Start a practice family')
    start = observe('lesson', 'advance(6)')
    assert start['stage'] == 'lesson' and start['practice'] and start['child']['onScene']
    fly('lesson')
    share = wait('share', 155)
    assert share['call'] == 'Share' and share['player']['state'] == ('ground' if bird else 'hang')
    tap('bCall')
    shared = observe('shared', 'advance(14)')
    assert shared['stage'] == 'home', shared
    assert shared['uses'] == share['uses'] - 1
    frame('share')
    fly('home')
    ready = wait('ready', 155)
    assert ready['player']['state'] == resting and ready['patch'] == share['patch'], ready['stage']

    observe('poised', 'advance(27)')
    choose('First solo flight')
    solo = observe('departing', 'advance(2)')
    assert solo['stage'] == 'out'
    frame('departure')
    observed = [solo]
    for stage in ('feed', 'return', 'proved'):
        observed.append(wait(stage, 155))
    samples = [sample for phase in observed[1:] for sample in phase['trail']]
    assert all(r['player'] == resting for r in samples)
    assert any(r['stage'] == 'out' and r['state'] == 'fly' for r in samples)
    assert any(r['stage'] == 'return' and r['state'] == 'fly' for r in samples)
    assert row['feed']['child']['state'] == ('ground' if bird else 'hang')
    assert row['proved']['child']['state'] == resting
    assert row['return']['uses'] == row['feed']['uses'] - 1
    row['longestSeparation'] = max(r['gap'] for r in samples)
    # A movement of 2 m in one 1/30 s frame would imply a leap of 60 m/s.
    row['largestSoloStep'] = max(p['maximumStep'] for p in observed[1:])
    assert row['largestSoloStep'] < 2, row['largestSoloStep']

    choose('Let ' + name + ' go')
    free = observe('released', 'advance(5)')
    assert free['stage'] == 'wild'
    near = wait('nearby', 155)
    assert any(r['state'] == 'fly' for r in near['trail']), near['trail'][-3:]
    assert near['child']['gap'] < 50 and near['stage'] == 'wild'
    tap('bCall')
    greeted = observe('calling', 'advance(3)')
    assert greeted['stage'] in ('greet','visit'), greeted
    visit = wait('visit', 155)
    assert visit['visits'] == 1 and visit['child']['state'] == resting
    assert visit['child']['gap'] < near['child']['gap'] and visit['child']['onScene']
    assert max(near['maximumStep'], visit['maximumStep']) < 2
    observe('settled', 'advance(26)')
    frame('visit')
    wait('wild', 15, 'independentAgain')
    if args.kin:
        relatives = wait('kin', 355)
        assert relatives['trips'] >= 2 and relatives['visits'] == 1
        transitions = []
        for event in relatives['trail']:
            if not transitions or transitions[-1] != event['phase']:
                transitions.append(event['phase'])
        assert transitions.count('feed') >= 2 and transitions.count('home') >= 2, transitions
        row['independentPhases'] = transitions
        landed = wait('kinPerched', 35)
        row['grandchildFlightSeconds'] = round(relatives['kinAirSeconds'] + landed['kinAirSeconds'], 2)
        assert max(relatives['kinMaximumStep'], landed['kinMaximumStep']) < 2
        assert row['grandchildFlightSeconds'] > 0, 'Grandchild never flew with its parent'
        assert landed['descendant']['onScene'] and landed['descendant']['state'] == resting
        assert landed['descendant']['scale'] < landed['child']['scale']
        assert landed['descendant']['position'] != landed['child']['position']
        observe('familySettled', 'advance(84)')
        family = frame('grandchild')
        assert family['descendant']['state'] == family['child']['state'] == resting

    if args.families:
        tap('bMenu')
        if not page.locator('#wildGuide').evaluate('el => el.open'):
            page.locator('#wildGuide > summary').tap()
        panel = page.locator('#wildBody')
        assert ('Shy' if bird else 'Adventurous') in panel.inner_text()
        follow = panel.locator('button').filter(has_text='Follow '+name+' · ')
        assert follow.count()==1, panel.inner_text()[:1800]
        target=follow.inner_text().replace('\n',' ')
        row['chosenLabel']=target
        follow.evaluate("e=>e.scrollIntoView({block:'center'})")
        page.wait_for_timeout(280)
        page.screenshot(path=str(args.evidence / f'{sp}-choices.png'))
        assert follow.bounding_box()['height']>=44
        follow.tap()
        outing=observe('headingOut','advance(6)')
        assert outing['leading'] and outing['chosen']!=outing['patch']
        shown=wait('discovery',180)
        assert shown['child']['state']==('ground' if bird else 'hang')
        assert shown['reserve']==shown['chosen']!=shown['patch']
        assert shown['maximumStep']<2 and shown['uses']==outing['uses']
        frame('discovery')
        tap('bMenu')
        body=page.locator('#wildBody')
        assert 'Second route' in body.inner_text()
        end=body.get_by_role('button',name='Stop following',exact=True)
        end.evaluate("e=>e.scrollIntoView({block:'center'})")
        page.wait_for_timeout(250)
        page.screenshot(path=str(args.evidence / f'{sp}-learned.png'))
        end.tap()
        assert not observe('stopped','advance(3)')['leading']
    row['saved'] = after = saved(page)[sp]
    assert after['life'] == before[sp]['life'], (before[sp]['life'],after['life'])
    assert saved(page).get(other) == before.get(other)
    assert after['growth']['visits'] == 1 and after['growth']['practice']
    assert after['neighbours']['helped'] and after['neighbours']['meals'] > 0
    row['passed'] = True


def open_page(ctx, url, offline=False):
    page = ctx.new_page()
    page.set_default_timeout(120000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('response', lambda r: errors.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    result = page.goto(url, wait_until='domcontentloaded')
    if offline:
        assert result.ok and result.from_service_worker
    page.wait_for_function('window.TWE && (TWE.tReady || TWE.failed)', timeout=280000, polling=300)
    assert page.evaluate('!!TWE.tReady && !TWE.failed')
    metadata = page.evaluate("""() => ({build:TWE.build, browser:navigator.userAgent, seed:__twe.eco.seed,
        gl:__twe.renderer.getContext().getParameter(__twe.renderer.getContext().VERSION)})""")
    log('ready', metadata)
    if not offline:
        write('browser.json', {**metadata, 'reflectionReused': args.reuse_reflection,
                               'weatherSetting': 'Calm' if args.kin else 'Default'})
    page.evaluate("""reuse => {
      document.getElementById('ldCockatoo').click();
      const g=window.__twe;
      g.renderer.setAnimationLoop(null);
      if (reuse) {
        const sky=g.W.atmo,map={texture:sky.env.texture,dispose(){}};
        sky.env=map;sky.pmrem.fromScene=()=>map;
      }
    }""", args.reuse_reflection)
    page.evaluate(Path(__file__).with_name('growing-pilot.js').read_text(encoding='utf-8'))
    return page


def reopen(ctx, page, url):
    page.wait_for_function('!!navigator.serviceWorker.controller', timeout=50000)
    cached = page.evaluate("""async () => {
        const key=(await caches.keys()).find(k=>k.includes(TWE.build));
        const entries=await (await caches.open(key)).keys();
        return {key, count:entries.length};
    }""")
    before = saved(page)
    page.close()
    http.shutdown()
    http.server_close()
    ctx.set_offline(True)
    log('server stopped, offline', cached)
    tab = open_page(ctx, url, offline=True)
    assert tab.evaluate('!navigator.onLine')
    after = saved(tab)
    states = {}
    for sp in ('cockatoo','flyingfox'):
        assert before[sp] == after[sp], (before[sp], after[sp])
        states[sp] = state = tab.evaluate("""sp => {
            const g=__twe;
            g.setSpecies(sp);
            return growingPilot.advance(15);
        }""", sp)
        assert state['stage'] == 'wild' and state['visits'] == 1, state
        if args.kin:
            assert state['kin'] and state['descendant']['onScene']
        if args.families:
            assert state['reserve']==before[sp]['growth']['reserve']!=state['patch']
        assert state['neighbours']['helped'] and state['neighbours']['meals'] > 0
    write('offline.json', {'serverStopped':True, 'fromWorker':True, 'cache':cached,
                           'before':before, 'after':after, 'restored':states})
    log('PASS offline family visits and neighbour relationships restored')


def run(browser, url):
    size = {'width': 768, 'height': 1024} if args.tablet else {'width': 390, 'height': 844}
    ctx = browser.new_context(viewport=size, has_touch=True, is_mobile=True, device_scale_factor=1)
    page = open_page(ctx, url)
    for sp in ('cockatoo','flyingfox'):
        row = report[sp] = {'passed':False}
        try:
            check_species(page, sp, row)
        except Exception as exc:
            row['error'] = repr(exc)[:1700]
            log(sp, 'FAILED', row['error'])
        finally:
            write('growing.json', report)
            write('errors.json', errors)
    assert all(row['passed'] for row in report.values()), 'Review growing.json'
    if args.offline:
        reopen(ctx, page, url)
        write('errors.json', errors)
    assert not errors, errors
    log('PASS both lessons, solo meals, visits, local family calls and campaign isolation')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path, help='Prebuilt game with shared park folder')
    parser.add_argument('evidence', type=Path, help='New report and capture folder')
    parser.add_argument('--reuse-reflection', action='store_true', help='Reuse the initial sky reflection on software GPUs')
    parser.add_argument('--webkit', action='store_true')
    parser.add_argument('--tablet', action='store_true', help='768 × 1024 then 1024 × 768 CSS pixels')
    parser.add_argument('--kin', action='store_true', help='Choose Calm and observe two extra trips and the grandchild')
    parser.add_argument('--offline', action='store_true', help='Test warm restart after stopping the server')
    parser.add_argument('--families',action='store_true',help='Follow each independent youngster to a different feeding site')
    args = parser.parse_args()
    args.evidence.mkdir(parents=True, exist_ok=False)
    started = time.monotonic()
    report, errors = {}, []
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=args.root)) as http:
        Thread(target=http.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = (pw.webkit.launch(executable_path=pw.webkit.executable_path,timeout=90000) if args.webkit else pw.chromium.launch(
                    executable_path=os.environ.get('TWE_CHROMIUM'), timeout=90000, args=[
                        '--disable-dev-shm-usage','--enable-unsafe-swiftshader','--ignore-gpu-blocklist',
                        '--use-gl=angle','--use-angle=swiftshader','--no-zygote','--disable-breakpad',
                        '--disable-accelerated-2d-canvas','--disable-gpu-compositing']))
                try:
                    run(browser, f'http://127.0.0.1:{http.server_port}/through-wild-eyes-visual-overhaul/?q=low')
                finally:
                    browser.close()
        finally:
            http.shutdown()
