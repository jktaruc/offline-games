"""Teach no skills or memories. Fly and finish Lost in the Storm from a fresh profile."""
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


def log(*items):
    print(round(time.monotonic() - started, 2), *items, flush=True)


def write(name, data):
    (args.evidence / name).write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding='utf-8')


def check_species(page, sp, row):
    def saved(animal):
        return page.evaluate("""id => JSON.parse(localStorage.getItem('twe-visual-overhaul-save'))
            .species[id]?.wild?.family ?? null""", animal)

    def tap(id):
        page.locator('#' + id).tap()
        log(sp, 'tap', id)

    def observe(stage, command='status()'):
        state = page.evaluate('stormPilot.' + command)
        row[stage] = state
        log(sp, stage, state['step'], state['state'], state['targetMetres'], state['gap'],
            state['goal'], state.get('social'), state.get('message'))
        write('storm.json', report)
        assert state['species'] == sp and not (state['auto'] or state['fixes'] or state['paused']), state
        return state

    other = 'flyingfox' if sp == 'cockatoo' else 'cockatoo'
    resting = 'perch' if sp == 'cockatoo' else 'hang'
    # Establish the ordinary start only before opening a mission. No changes
    # to weather, positions, objectives, memories or companions during play.
    page.evaluate("""sp => {
      const g = __twe;
      if (g.paused) g.hud.closeMenu();
      g.setMode('free');
      g.setSpecies(sp);
      g.placeAtStart(g.animal);
    }""", sp)
    before = observe('initial', 'advance(6)')
    assert before['step'] is None and before['state'] == resting and before['rescued'] == 0, before
    previous = saved(other)
    tap('bMenu')
    if not page.locator('#wildGuide').evaluate('el => el.open'):
        page.locator('#wildGuide > summary').tap()
    button = page.locator('#wildBody button').filter(has_text='Lost in the Storm')
    row['choices'] = page.locator('#wildBody button').all_text_contents()
    assert button.count() == 1, row['choices']
    button.tap()
    first = observe('starting', 'advance(12)')
    assert first['step'] == 'search' and first['state'] == resting, first
    assert first['targetMetres'] is None and first['call'] == 'Call', first
    tap('bCall')
    heard = observe('answer', 'advance(18)')
    assert heard['step'] == 'search' and heard['targetMetres'] is not None, heard
    assert heard['targetMetres'] > 22 and heard['rescued'] == 0, heard

    tap('bPrimary')
    flight = observe('takeoff', 'advance(30)')
    assert flight['state'] == 'fly', flight
    tap('bSense')
    sensed = observe('sense', 'advance(15)')
    assert sensed['step'] == 'search' and sensed['targetTree'] == heard['targetTree'], sensed
    near = observe('search', "fly('search')")
    assert near['result'] == 'reassure' and near['gap'] <= 22 and near['rescued'] == 0, near
    assert near['call'] == 'Guide', near
    tap('bCall')
    escort = observe('escort', 'advance(15)')
    assert escort['step'] == 'escort' and escort['targetTree'] is not None, escort
    assert escort['targetTree'] != heard['targetTree'] and escort['rescued'] == 0, escort

    # Capture normal rendering and refresh the input HUD before each tap.
    observe('flightFrame', 'draw()')
    page.screenshot(path=str(args.evidence / (sp + '-storm.png')))
    approach = observe('approach', "fly('escort')")
    assert approach['result'] == 'land' and approach['selected'] == approach['targetTree'], approach
    tap('bLand')
    sheltered = observe('sheltered', 'settle()')
    assert sheltered['step'] is None and sheltered['rescued'] == 1, sheltered
    assert sheltered['state'] == sheltered['companion'] == resting, sheltered
    assert sheltered['tree'] == approach['targetTree'] == sheltered['friendTree'], sheltered
    assert all(sheltered['shelter']), sheltered
    observe('reunion', 'reunion()')
    frame = observe('reunionFrame', 'draw()')
    page.screenshot(path=str(args.evidence / (sp + '-reunion.png')))
    assert frame['rescued'] == 1 and frame.get('social') == 'reunion', frame
    family = row['saved'] = saved(sp)
    events = [e for e in family['journal'] if e['event'] == 'rescued' and e['role'] == 'friend']
    assert len(events) == 1 and events[0]['gen'] == family['gen'], family
    assert 'rescued' in family['bonds']['friend'], family
    assert previous == saved(other), (previous, saved(other))
    row['otherFamilyUnchanged'] = True
    row['passed'] = True


def run(browser, url):
    context = browser.new_context(viewport={'width': 390, 'height': 844},
                                  has_touch=True, is_mobile=True, device_scale_factor=1)
    page = context.new_page()
    page.set_default_timeout(120000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('response', lambda r: errors.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    page.goto(url, wait_until='domcontentloaded')
    page.wait_for_function('window.TWE && (TWE.tReady || TWE.failed)', timeout=280000, polling=300)
    assert page.evaluate('!!TWE.tReady && !TWE.failed')
    metadata = page.evaluate("""() => ({build:TWE.build, browser:navigator.userAgent,
        gl:__twe.renderer.getContext().getParameter(__twe.renderer.getContext().VERSION)})""")
    write('browser.json', {**metadata, 'reflectionReused': args.reuse_reflection})
    log('ready', metadata)
    page.evaluate("""reuse => {
      document.getElementById('ldCockatoo').click();
      const g=window.__twe;
      g.renderer.setAnimationLoop(null);
      if (reuse) {
        const sky=g.W.atmo, map={texture:sky.env.texture,dispose(){}};
        sky.env=map;sky.pmrem.fromScene=()=>map;
      }
    }""", args.reuse_reflection)
    page.evaluate(Path(__file__).with_name('pilot-storm.js').read_text(encoding='utf-8'))
    for sp in ('cockatoo', 'flyingfox'):
        row = report[sp] = {'passed': False}
        try:
            check_species(page, sp, row)
        except Exception as exc:
            row['error'] = repr(exc)[:1700]
            log(sp, 'FAILED', row['error'])
        finally:
            write('storm.json', report)
            write('errors.json', errors)
    assert not errors, errors
    assert all(item['passed'] for item in report.values()), 'Review storm.json for the failed phase'
    log('PASS both companions rescued, memories saved and species isolated')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path, help='Prebuilt game with shared park folder')
    parser.add_argument('evidence', type=Path, help='New folder to write the report and captures')
    parser.add_argument('--reuse-reflection', action='store_true', help='Retain the initial sky reflection on software GPUs')
    parser.add_argument('--webkit', action='store_true')
    args = parser.parse_args()
    args.evidence.mkdir(parents=True, exist_ok=False)
    started = time.monotonic()
    report, errors = {}, []
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=args.root)) as http:
        Thread(target=http.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = (pw.webkit.launch(executable_path=pw.webkit.executable_path,timeout=90000) if args.webkit else pw.chromium.launch(
                    executable_path=os.environ.get('TWE_CHROMIUM'), timeout=90000, args=[
                        '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
                        '--use-gl=angle', '--use-angle=swiftshader', '--no-zygote', '--disable-breakpad',
                        '--disable-accelerated-2d-canvas', '--disable-gpu-compositing']))
                try:
                    run(browser, f'http://127.0.0.1:{http.server_port}/through-wild-eyes-visual-overhaul/?q=low')
                finally:
                    browser.close()
        finally:
            http.shutdown()
