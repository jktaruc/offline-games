"""Teach a route, pilot the young flyer, reunite and inspect a family tree in a private build."""
import argparse
from functools import partial
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread
import time
from playwright.sync_api import sync_playwright
import growing as base

HERE = Path(__file__).resolve().parent
SPECIES = ('cockatoo', 'flyingfox')


def open_game(context, url, offline=False):
    tab = base.open_page(context, url, offline)
    tab.evaluate((HERE / 'legacy-pilot.js').read_text(encoding='utf-8'))
    return tab


def saved(tab):
    # Ignore camera, world clock and flight statistics that may move when
    # switching species. Compare all milestones and both family records.
    return tab.evaluate("""() => {
      const s=JSON.parse(localStorage.getItem('twe-visual-overhaul-save'));
      if(s.schema!==5) throw Error('Unexpected save schema');
      return Object.fromEntries(Object.entries(s.species).map(([id,v])=>[id,{
        life:v.life,growth:v.wild?.growth,family:v.wild?.family,
        neighbours:v.wild?.neighbours,ecosystem:v.wild?.ecosystem}]));
    }""")


def species_check(page, sp, row):
    bird = sp == 'cockatoo'
    name, parent, other = ('Pip','Sunny','flyingfox') if bird else ('Fig','Ember','cockatoo')
    resting, meal_state = ('perch','ground') if bird else ('hang','hang')

    def tap(control):
        page.locator('#' + control).tap(timeout=25000)
        base.log(sp, 'tap', control)

    def guide():
        if not page.evaluate('__twe.paused'):
            tap('bMenu')
        if not page.locator('#wildGuide').evaluate('el => el.open'):
            page.locator('#wildGuide > summary').tap()
        return page.locator('#wildBody')

    def choose(text):
        panel = guide()
        button = panel.get_by_role('button', name=text, exact=True)
        assert button.count() == 1, (text, panel.inner_text()[:1600])
        box = button.bounding_box()
        assert box and min(box['width'], box['height']) >= 43.9, (text, box)
        button.tap(timeout=25000)
        base.log(sp, 'choose', text)
        assert not page.evaluate('__twe.paused'), panel.inner_text()[:1600]

    def sample(key, method='status()'):
        s = row[key] = page.evaluate('legacyPilot.' + method)
        peer = s.get('companion') or {}
        base.log(sp, key, s['time'], s['stage'], s['pilot'], s['player']['state'],
                 peer.get('state'), peer.get('gap'), s.get('uses'), s['land'], s['toast'])
        base.write('legacy.json', report)
        assert s['species'] == sp and s['mode'] == 'free'
        if 'hit' in s:
            assert s['hit'], (key, s['trail'][-5:], s['objective'])
        return s

    def capture(label):
        s = sample(label + 'Frame', 'draw()')
        page.screenshot(path=str(args.evidence / f'{sp}-{label}.png'))
        layout = s['layout'] = page.evaluate((HERE / 'layout.js').read_text(encoding='utf-8'))
        if any(layout[k] for k in ('bad','small','hits','overlap')):
            base.log(sp, label, 'layout alert', layout)
        return s

    def teach(phase):
        tap('bPrimary')
        aim = sample(phase + 'Aim', f"teach('{phase}')")
        assert aim.get('control') in ('bLand','bAlt'), (phase, aim['trail'][-4:])
        tap(aim['control'])

    def fly(leg):
        tap('bPrimary')
        if leg == 'out':
            halfway = sample('outbound', "pilot('out',true)")
            assert halfway.get('control') == 'capture', halfway['trail'][-4:]
            assert halfway['largestStep'] < 2 and halfway['companion']['gap'] > 35
            flight = capture('flight')
            assert flight['player']['state'] == 'fly'
        aim = sample(leg + 'Aim', f"pilot('{leg}')")
        assert aim.get('control') in ('bAlt','bLand'), (leg, aim['trail'][-4:], aim['objective'])
        assert aim['largestStep'] < 2 and aim['pilot'] == leg
        tap(aim['control'])

    # From this ordinary Free Roam starting branch, the pilot touches no game
    # positions, settings, events or saved progress. Calm is chosen in the menu.
    page.evaluate("""sp => {
      const g=__twe;
      if(g.paused)g.hud.closeMenu();
      g.setMode('free'); g.setSpecies(sp); g.placeAtStart(g.animal);
    }""", sp)
    if args.tablet:
        page.set_viewport_size({'width':768,'height':1024} if bird else {'width':1024,'height':768})
    row['viewport'] = page.viewport_size
    assert sample('initial','advance(8)')['player']['state'] == resting
    if bird:
        tap('bMenu')
        page.locator('#qWeather').select_option('calm')
        tap('menuX')
    assert page.evaluate("__twe.save.settings.weather==='calm' && __twe.presetName==='low'")
    before = saved(page)

    choose('Start a practice family')
    start = sample('lesson','advance(6)')
    assert start['stage'] == 'lesson' and start['practice'] and start['companion']['onScene']
    teach('lesson')
    share = sample('share', "lesson('share')")
    assert share['player']['state'] == meal_state and share['call'] == 'Share'
    tap('bCall')
    shared = sample('shared','advance(14)')
    assert shared['stage'] == 'home' and shared['uses'] == share['uses'] - 1
    capture('share')
    teach('home')
    ready = sample('ready',"lesson('ready')")
    assert ready['player']['state'] == resting and ready['patch'] == share['patch']
    sample('poised','advance(27)')
    choose('Fly as ' + name)
    solo = sample('solo','advance(20)')
    assert solo['pilot'] == 'out' and solo['playerSize'] < 1
    assert solo['identity'].startswith(name) and solo['companion']['state'] == resting
    assert solo['companion']['onScene'] and solo['grip'] != solo['otherGrip']
    assert solo['player']['scale'] < solo['companion']['scale']
    capture('departure')
    fly('out')
    landed = sample('landed',"wait('meal',30)")
    assert landed['player']['state'] == meal_state and landed['sameFood'] and landed['pilot'] == 'out'
    assert landed['companion']['gap'] > 40 and landed['companion']['state'] == resting
    tap('bLand')
    assert sample('eating','advance(20)')['feeding']
    capture('meal')
    fed = sample('fed',"wait('return',10)")
    assert fed['uses'] == landed['uses'] - 1, (landed['uses'], fed['uses'])
    assert not fed['feeding'] and fed['playerSize'] < 1
    fly('return')
    home = sample('back',"wait('home',30)")
    assert home['player']['state'] == resting and home['pilot'] == 'return'
    tap('bCall')
    greeting = sample('greeting',"wait('greet',15)")
    assert greeting['playerSize'] < 1
    sample('settled','advance(35)')
    visit = capture('reunion')
    assert visit['player']['state'] == visit['companion']['state'] == resting
    assert visit['player']['tree'] == visit['companion']['tree']
    assert visit['grip'] != visit['otherGrip'] and visit['companion']['gap'] > 0
    proved = sample('handback',"wait('handback',20)")
    assert proved['playerSize'] == 1 and proved['flown'] and not proved['pilot']
    assert proved['stage'] == 'proved' and proved['player']['state'] == resting
    assert proved['companion']['scale'] < proved['player']['scale']
    sample('family','advance(35)')
    capture('home')

    guide()
    lineage = page.locator('#wildLineage')
    assert lineage.count() == 1
    if not lineage.evaluate('el=>el.open'):
        lineage.locator(':scope > summary').tap()

    def select_relative(relative):
        button = lineage.locator('button').filter(has=page.get_by_text(relative, exact=True))
        box = button.bounding_box()
        assert box and min(box['width'], box['height']) >= 43.9, (relative, box)
        button.tap(timeout=25000)
        assert button.get_attribute('aria-pressed') == 'true'
        profile = lineage.locator('#wildLineageProfile')
        assert relative in profile.inner_text()
        scores = profile.locator('.sk > span').all_text_contents()
        assert len(scores) == 4 and all(0 <= int(v) <= 100 for v in scores), scores
        return scores

    row['traits'] = {parent:select_relative(parent), name:select_relative(name)}
    references = lineage.locator('#wildLineageProfile .sk i').evaluate_all(
        "marks=>marks.map(el=>el.getAttribute('aria-label'))")
    assert len(references) == 4 and all(
        parent in ref and ref.endswith(score)
        for ref, score in zip(references, row['traits'][parent])), references
    row['tree'] = lineage.evaluate("""el=>{
      const box=document.querySelector('#menu .panel');
      el.scrollIntoView({block:'start'});
      box.scrollTop-=12;
      return {text:el.innerText,width:el.clientWidth,content:el.scrollWidth,
              height:el.clientHeight,menu:box.clientWidth,menuContent:box.scrollWidth};
    }""")
    page.screenshot(path=str(args.evidence / f'{sp}-tree.png'))
    tree = row['tree']
    assert name in tree['text'] and parent in tree['text'], tree
    assert all(word in tree['text'].lower() for word in
               ('curiosity','confidence','endurance','sociability')), tree['text']
    assert tree['content'] <= tree['width'] + 1 and tree['menuContent'] <= tree['menu'] + 1, tree
    habitat = page.locator('#wildHabitat')
    if not habitat.evaluate('el=>el.open'):
        habitat.locator(':scope > summary').tap()
    row['habitat'] = habitat.inner_text()
    assert ('lawn' if bird else 'flowering gum') in row['habitat'], row['habitat']
    choose('Let ' + name + ' go')
    assert sample('released','advance(18)')['stage'] == 'wild'
    row['saved'] = after = saved(page)[sp]
    assert after['growth']['practice'] and after['growth']['flown'] and not after['growth'].get('pilot')
    assert after['life'] == before[sp]['life'], (before[sp]['life'], after['life'])
    assert saved(page).get(other) == before.get(other)
    row['passed'] = True


def reopen(context, page, url):
    page.wait_for_function('!!navigator.serviceWorker.controller', timeout=50000)
    cached = page.evaluate("""async () => {
      const key=(await caches.keys()).find(k=>k.includes(TWE.build));
      return {key,count:(await (await caches.open(key)).keys()).length};
    }""")
    before = saved(page)
    page.close()
    http.shutdown()
    http.server_close()
    context.set_offline(True)
    base.log('local server down, offline', cached)
    tab = open_game(context, url, offline=True)
    assert tab.evaluate('!navigator.onLine')
    after, restored = saved(tab), {}
    for sp in SPECIES:
        assert before[sp] == after[sp], (before[sp],after[sp])
        state = restored[sp] = tab.evaluate("""sp=>{
          __twe.setSpecies(sp);
          return legacyPilot.advance(18);
        }""", sp)
        assert state['stage'] == 'wild' and state['flown'] and not state['pilot']
        assert state['playerSize'] == 1 and state['companion']['onScene']
        tab.locator('#bMenu').tap()
        for selector in ['#wildGuide','#wildLineage']:
            if not tab.locator(selector).evaluate('el=>el.open'):
                tab.locator(selector+' > summary').tap()
        scores = tab.locator('#wildLineageProfile .sk > span').all_text_contents()
        assert scores == report[sp]['traits']['Pip' if sp=='cockatoo' else 'Fig'], scores
        state['traits'] = scores
        tab.locator('#menuX').tap()
    base.write('offline.json', {'serverStopped':True,'fromWorker':True,'cache':cached,
                                  'before':before,'after':after,'restored':restored})
    base.log('PASS returned offline for both families with both players restored')


def run(browser, url):
    size = {'width':768,'height':1024} if args.tablet else {'width':390,'height':844}
    context = browser.new_context(viewport=size, has_touch=True, is_mobile=True, device_scale_factor=1)
    page = open_game(context, url)
    for sp in SPECIES:
        row = report[sp] = {'passed':False}
        try:
            species_check(page, sp, row)
        except Exception as exc:
            row['error'] = repr(exc)[:1800]
            base.log(sp, 'FAILED', row['error'])
            page.screenshot(path=str(args.evidence / f'{sp}-failure.png'))
        finally:
            base.write('legacy.json', report)
            base.write('errors.json', base.errors)
    assert all(row['passed'] for row in report.values()), 'Review legacy.json'
    if args.offline:
        reopen(context, page, url)
        base.write('errors.json', base.errors)
    assert not base.errors, base.errors
    base.log('PASS two lessons, player-flown solos, reunions, trees, releases and campaign isolation')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root',type=Path,help='Prebuilt game and shared park folder')
    parser.add_argument('evidence',type=Path,help='New folder for JSON and screenshots')
    parser.add_argument('--reuse-reflection',action='store_true')
    parser.add_argument('--webkit',action='store_true')
    parser.add_argument('--tablet',action='store_true')
    parser.add_argument('--offline',action='store_true')
    args = base.args = parser.parse_args()
    args.kin = True  # growing.open_page uses this flag to report Calm weather.
    args.evidence.mkdir(parents=True,exist_ok=False)
    base.started, base.errors, report = time.monotonic(), [], {}
    with ThreadingHTTPServer(('127.0.0.1',0),partial(base.Quiet,directory=args.root)) as http:
        Thread(target=http.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = (pw.webkit.launch(executable_path=pw.webkit.executable_path,timeout=90000)
                           if args.webkit else pw.chromium.launch(executable_path=os.getenv('TWE_CHROMIUM'),
                           timeout=90000,args=['--disable-dev-shm-usage','--enable-unsafe-swiftshader',
                            '--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader',
                            '--no-zygote','--disable-breakpad','--disable-accelerated-2d-canvas',
                            '--disable-gpu-compositing']))
                try:
                    run(browser, f'http://127.0.0.1:{http.server_port}/through-wild-eyes-visual-overhaul/?q=low')
                finally:
                    browser.close()
        finally:
            http.shutdown()
