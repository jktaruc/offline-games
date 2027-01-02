"""Exercise guest handoffs against the station, using a disposable profile.

    python3 tests/through-wild-eyes-visual-overhaul/browser/station.py . /tmp/shell --shell --visits 30
    python3 tests/through-wild-eyes-visual-overhaul/browser/station.py . /tmp/play --visits 2

--shell replaces the engine only, for UI lifecycle and storage checks. Default
runs the real engine and deliberately abandons each story from its pause menu.
Neither measures a completed playthrough or a physical exhibition rehearsal.
"""
import argparse
import json
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


# The shell still runs the published bootstrap, save module, controls and QR.
# This double has no world, objectives, player, win state or gameplay loop.
SHELL = """
import {loadSave,writeSave} from './save.js';
import {Input} from './input.js';
export function boot(){
  const save=loadSave();
  if(save.current!=='flyingfox' || save.settings.audio.master!==.8)throw Error('inherited guest data');
  save.tutorials.shell=true;
  if(!writeSave(save)||!loadSave().tutorials.shell)throw Error('guest profile lost');
  const g=window.__twe={save,presetName:'low',env:{},rig:{},applyTextSize(){},applyAudio(){}};
  const ready=()=>TWE.ready(species=>{
    g.started=TWE.started=true;
    document.body.dataset.shell=species;
    g.input=new Input(document.getElementById('c'),action=>{
      document.body.dataset.action=action;
      TWE.station.intercept(action);
    });
  }, ['cockatoo','flyingfox']);
  if(new URLSearchParams(location.search).has('defer')) window.resumeBoot=ready;
  else ready();
}
"""
SAVE = 'twe-visual-overhaul-save'
INPUT = 'ronin-mobile-input/v1/through-wild-eyes-visual-overhaul'


def run(page, peer, base, args):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    if args.shell:
        page.route('**/js/game.js*', lambda route: route.fulfill(
            status=200, content_type='text/javascript', body=SHELL))
    seed = {'schema': 5, 'settings': {'audio': {'master': .25}, 'lefty': True},
            'species': {'cockatoo': {'wild': {'story': {'step': 3}, 'rescue': {'active': True}}},
                        'flyingfox': {'story': {'dusk': {'wins': 2}}}}}
    peer.route('**/personal', lambda route: route.fulfill(content_type='text/html', body='<p>Personal tab</p>'))
    peer.goto(base+'personal')
    expected = {SAVE: json.dumps(seed), INPUT: '{"sensitivity":1.4}'}
    peer.evaluate('values=>Object.assign(localStorage,values)', expected)
    page.bring_to_front()
    page.add_init_script("""for(const key of ['getItem','setItem','removeItem','clear']){
      const f=Storage.prototype[key];
      Storage.prototype[key]=function(...args){
        if (key==='clear'||/twe-visual-overhaul|ronin-mobile-input/.test(args[0]))
          console.error('guest storage access '+key+' '+args[0]);
        return f.apply(this,args);
      };
    }""")
    page.on('console', lambda m: errors.append(m.text) if m.text.startswith('guest storage access') else None)
    page.goto(base+'?exhibit=1&mode=river&species=duck&autostart=1&bench=1&q=low', wait_until='domcontentloaded')
    tap = lambda selector: page.locator(selector).tap()
    for i in range(args.visits):
        bird = i % 2 == 1
        page.locator('#st-night').wait_for()
        if i == 0:
            page.screenshot(path=args.out/'station.png')
            tap('#stAccess')
            tap('[data-setting=mute]')
            tap('#stResume')
        if i == args.visits // 2:
            seed['species']['flyingfox']['story']['dusk']['wins'] += 1
            expected[SAVE] = json.dumps(seed)
            peer.evaluate('entry=>localStorage.setItem(...entry)', [SAVE, expected[SAVE]])
        tap('#st-feather' if bird else '#st-night')
        selector = ('body[data-shell='+('cockatoo' if bird else 'flyingfox')+']' if args.shell
                    else 'body.'+('featherFlight' if bird else 'nightFlight')+' #obj:visible')
        page.locator(selector).wait_for()
        assert page.evaluate('TWE.feather') == bird
        assert page.evaluate('TWE.dusk') != bird
        assert page.evaluate('__twe.save.settings.audio.master') == (0 if i == 0 else .8)
        if args.shell and i == 0:
            # Tapping Feed must not leave it focused when takeoff hides the button.
            tap('#bLand')
            assert page.locator('body').get_attribute('data-action') == 'land'
            assert page.evaluate("document.activeElement.id") != 'bLand'
            flap = page.locator('#bPrimary').bounding_box()
            page.mouse.move(flap['x'] + flap['width']/2, flap['y'] + flap['height']/2)
            page.mouse.down()
            page.locator('#bLand').evaluate('(button)=>{button.hidden=true}')
            page.wait_for_timeout(100)
            assert page.locator('#bPrimary.held').is_visible()
            page.mouse.up()
            assert not page.locator('#bPrimary.held').count()
        if not args.shell:
            page.wait_for_timeout(2000)
            page.screenshot(path=args.out/f'visit-{i}.png')
            if not bird:
                assert page.locator('#bPrimary').get_attribute('aria-label') == 'Let go'
                tap('#bCall')
                assert page.evaluate('document.activeElement.id') != 'bCall'
                page.keyboard.down('Space')
                try:
                    page.wait_for_function("__twe.animal.state==='fly'", timeout=25000)
                finally:
                    page.keyboard.up('Space')
                print('Tap Call, then Space launched the flying fox', flush=True)
            else:
                for button, label in [('bLand','Share'), ('bCall','Keep')]:
                    assert page.locator('#'+button).get_attribute('aria-label') == label
                assert page.locator('#bPrimary').is_disabled()
                tap('#bLand')
                page.wait_for_function('__twe.feather.shared===true')
                page.locator('#bPrimary:visible').wait_for()
                assert page.locator('#bPrimary').is_enabled()
                print('Share and Keep precede Take off', flush=True)
        if args.shell and i % 3 != 0:
            page.evaluate("document.querySelector('#summary').classList.add('on')")
            page.get_by_role('button', name='Replay this story').wait_for()
            page.wait_for_timeout(520)
            if i == 1:
                page.screenshot(path=args.out/'result-controls-only.png')
                with page.expect_navigation():
                    tap('#sumAgain')
                page.locator(selector).wait_for()
                page.evaluate("document.querySelector('#summary').classList.add('on')")
                page.wait_for_timeout(600)
            with page.expect_navigation():
                tap('#sumFree' if i % 3 == 1 else '#stChoose')
        else:
            tap('#bMenu')
            tap('#stExit')
            with page.expect_navigation():
                tap('#stEnd')
        page.locator('#st-night').wait_for()
        assert peer.evaluate('()=>({...localStorage})') == expected
        assert not errors, errors
        print('Shell' if args.shell else 'Engine', i+1, 'cockatoo' if bird else 'flying fox',
              'guest reset, personal save and preferences intact', flush=True)
    if args.shell:
        page.goto(base+'?exhibit=1&single=1&q=low&idle=0')
        page.locator('#st-night').wait_for()
        assert not page.locator('#st-feather').count()
        assert 'idle=60' in page.url
        tap('#stStaff')
        assert not page.locator('#stIdle,#stReset').count()
        tap('#stResume')
        page.goto(base+'?exhibit=1&staff=1&single=1&q=low')
        tap('#stStaff')
        page.locator('#stIdle').select_option('180')
        with page.expect_navigation():
            tap('#stReset')
        page.wait_for_url('**idle=180')
        page.locator('#st-night').wait_for()
        tap('#stStaff')
        assert not page.locator('#stIdle,#stReset').count()
        page.goto(base+'?exhibit=1&staff=1')
        tap('#stStaff')
        page.locator('#stIdle').select_option('0')
        with page.expect_navigation():
            tap('#stReset')
        page.locator('#st-night').wait_for()
        assert 'staff=' not in page.url and 'idle=60' in page.url
        # Hold the engine behind the cover. A visitor can change their mind
        # and the engine will not take over an open accessibility dialog.
        page.goto(base+'?exhibit=1&defer=1')
        page.wait_for_function('!!window.resumeBoot')
        tap('#st-night')
        tap('#stCancel')
        assert not page.locator('#stQueue').text_content()
        tap('#st-night')
        tap('#st-feather')
        assert 'The Lost Feather' in page.locator('#stQueue').text_content()
        page.evaluate('()=>{const now=Date.now; Date.now=()=>now()+90000;}')
        page.wait_for_timeout(1050)
        assert not page.locator('#stKeep').is_visible(), 'timer started while still loading'
        tap('#stAccess')
        page.evaluate('resumeBoot()')
        assert not page.evaluate('TWE.started')
        tap('#stResume')
        page.locator('body[data-shell=cockatoo]').wait_for()
        tap('#bMenu')
        tap('#stOperator')
        assert not page.locator('#stIdle,#stReset').count()
        tap('#stResume')
        # Skip idle wall time only in this disposable shell. The real timer
        # handler must warn at a guided landing and reset after Keep playing.
        page.evaluate("""()=>{
          const now=Date.now;
          window.offset=0;
          Date.now=()=>now()+window.offset;
          __twe.animal={state:'fly',pos:{x:3,z:0}};
          __twe.feather={step:'shelter',assist:true,landing:()=>true,hint:()=> 'Tap Perch'};
          __twe.objTarget={x:0,z:0};
          __twe.hud={toast(){}};
          window.offset+=61000;
        }""")
        page.locator('#stKeep').wait_for()
        tap('#stKeep')
        assert not page.evaluate('__twe.paused')
        page.evaluate('window.offset+=61000')
        page.locator('#stKeep').wait_for()
        with page.expect_navigation():
            page.evaluate('window.offset+=16000')
        page.locator('#st-night').wait_for()
        print('Staff setup, guest defaults, queue changes, guided warning, resume and idle handoff passed')
        assert peer.evaluate('()=>({...localStorage})') == expected
        assert not errors, errors


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path)
    parser.add_argument('out', type=Path)
    parser.add_argument('--visits', type=int, default=2)
    parser.add_argument('--shell', action='store_true')
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=False)
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=args.root)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.webkit.launch(executable_path=os.environ.get('TWE_WEBKIT'))
                context = browser.new_context(viewport={'width': 740, 'height': 410}, has_touch=True,
                                              is_mobile=True, service_workers='block' if args.shell else 'allow')
                context.set_default_timeout(30000 if args.shell else 200000)
                base = f'http://127.0.0.1:{server.server_port}/through-wild-eyes-visual-overhaul/'
                run(context.new_page(), context.new_page(), base, args)
                browser.close()
        finally:
            server.shutdown()
