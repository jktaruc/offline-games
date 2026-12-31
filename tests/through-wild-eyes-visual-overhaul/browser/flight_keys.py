"""Fly in real time using keyboard and menu input in an isolated browser.

Read-only game telemetry steers the pilot. No positions, clocks, game actions,
mission flags or saves are set by the runner. Use --manual to turn off the
game's assist option. The separate --logic test skips WebGL draw calls.
"""
import argparse, json, time, os
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright

class Silent(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

READ = """() => {
 const g=__twe, a=g.animal, c=g.pair.company, trip=c?.trip;
 const n=g.objTarget, t=trip?.state.step==='home'?trip.home?.tree:trip?.meal?.tree;
 const direction=n?Math.atan2(a.pos.x-n.x,a.pos.z-n.z)-a.yaw:0;
 const $=id=>document.getElementById(id);
 return {time:g.t,state:a.state,height:a.pos.y-g.env.floor(a.pos.x,a.pos.z),
   speed:a.speed,vy:a.vy,bank:a.roll,leg:trip?.state.step,assist:g.save.settings.assist,
   auto:g.autopilot?.on,paused:g.paused,goal:$('objText').innerText,call:$('bCall').innerText,
   homeHeight:trip?.state.step==='home' && n ? n.y-g.env.floor(a.pos.x,a.pos.z):null,
   distance:n?Math.hypot(a.pos.x-n.x,a.pos.z-n.z):null,
   turn:Math.atan2(Math.sin(direction),Math.cos(direction)),
   aligned:/Home|Blossom/.test($('bLand').textContent), tree:a.site?.tree, wanted:t, land:$('bLand').textContent,
   search:c?.scout?.phase, uses:c?.scout?.node?.uses,
   family:c?.members.map(m=>[m.a.state,Math.round(a.pos.distanceTo(m.a.pos))]),
   warning:c?.warning,toast:$('toast').classList.contains('on')?$('toast').textContent:'',
   events:g.save.species[a.species.id].wild?.family?.journal??[],
   complete:!!c?.returnNotice, active:document.activeElement.id,
   build:TWE.build,fixes:g.nanFixes||0,mode:g.mode}
}"""

def flight(browser, url, args, sp):
    ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True)
    page=ctx.new_page()
    page.set_default_timeout(90000)
    start=time.monotonic()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    def note(*items):
        print(sp,round(time.monotonic()-start,1),*items,flush=True)
    report={'sp':sp,'skipDraws':args.logic,'engine':'webkit' if args.webkit else 'chromium','history':[],'keys':[],'errors':errors,'passed':False}
    def log():
        (args.out/(sp+'.json')).write_text(json.dumps(report,indent=1,ensure_ascii=False))
    try:
        if args.logic:
            # On a machine with no GPU, let the browser run its normal RAF loop
            # and issue all game updates but skip triangle draws. Keep a
            # separate ordinary run for the visual checks.
            page.add_init_script("""{
              const proto = WebGL2RenderingContext.prototype;
              for(const name of ['drawArrays','drawElements','drawRangeElements','drawArraysInstanced','drawElementsInstanced']) {
                const original = proto[name];
                proto[name] = function(...args) {
                  if (!window.TWE?.started || window.restoreDraws) return original.apply(this,args);
                };
              }
            }""")
        page.goto(url+'?q=low',wait_until='domcontentloaded')
        page.locator('#ldCockatoo' if sp=='cockatoo' else '#ldBat').click(timeout=160000)
        note('chose species')
        page.keyboard.press('m')
        note('menu')
        if args.manual:
            page.locator('#qAssist').uncheck()
        page.locator('#wildGuide > summary').click()
        page.locator('#wildBody button').filter(has_text='Nearest').first.click()
        page.mouse.click(202,377)
        page.wait_for_function('!!window.__twe?.pair?.company?.trip')
        held=set()
        def controls(keys,press=None):
            if press: page.keyboard.press(press)
            for key in sorted(held-keys):
                page.keyboard.up(key)
                held.remove(key)
            for key in sorted(keys-held):
                page.keyboard.down(key)
                held.add(key)
        prev=None
        last=-100
        ground=None
        last_strike=-100
        timeout=time.monotonic()+args.seconds
        while time.monotonic()<timeout:
            s=page.evaluate(READ)
            t=s['time']
            if s['auto'] or s['paused'] or s['fixes'] or (args.manual and s['assist']): raise AssertionError(s)
            leg=s.get('leg')
            d=s['distance']
            state=s['state']
            lawn=sp=='cockatoo' and leg=='meal'
            keys=set()
            press=None
            # An approach is still airborne. Allow the objective HUD to
            # refresh after actual contact before the pilot tries again.
            if state in ('ground','perch','hang'):
                if ground is None: ground=t
            else:
                ground=None
            if s['complete']:
                report['passed']=any(i['event']=='taught' for i in s['events']) and any(i['event']=='shared' for i in s['events'])
            elif state=='fly' and d is not None:
                h=7 if lawn else 12
                # On a return to a tall tree a fixed cruise altitude can
                # pass below the branch. Aim at its height on final approach.
                if sp=='cockatoo' and leg=='home' and d<65 and s.get('homeHeight') is not None:
                    h=max(7,min(26,s['homeHeight']))
                steer=s['turn']-.36*s['bank']
                if abs(steer)>.07: keys.add('a' if steer>0 else 'd')
                if s['height']<h+1 or s['speed']<4: keys.add('Space')
                pitch=h-s['height']-.8*s['vy']
                if abs(pitch)>2.4: keys.add('w' if pitch>0 else 's')
                if t-last_strike>.65:
                    if lawn and d<max(6,min(26,.16*s['speed']*s['height']))+1 and abs(s['turn'])<.65:press='q'
                    elif not lawn and s['aligned']:press='e'
            elif state in ('ground','perch','hang') and leg:
                if leg=='meal' and s['call'].strip().lower()=='wait':pass
                elif leg=='meal' and s['call'].strip().lower()=='share':
                    if t-ground>.8 and t-last_strike>.65:press='r'
                elif leg=='home' and ('settle' in s['goal'] or (t-ground<.8 and d is not None and d<10 and state!='ground')):pass
                elif t-ground>.32: keys.add('Space')
            if press:last_strike=t
            if keys!=held or press:
                controls(keys,press)
                report['keys'].append([round(t,3),sorted(keys),press])
            signature=(state,leg,s['goal'],s['toast'])
            if signature!=prev or t-last>=1 or press or s['complete']:
                prev=signature
                last=t
                note(round(t,1),leg,state,round(d or 0),round(s['height']),round(s['turn'],2),press,s['goal'],s['toast'])
                report['history'].append(s)
                log()
            if s['complete']:break
            time.sleep(.055)
        controls(set())
        note('finished',report['passed'],errors[:2])
        if report['passed'] and args.scout:
            note('opening scout search')
            page.keyboard.press('m')
            timeout=time.monotonic()+args.seconds
            if not page.locator('#wildGuide').evaluate('(el)=>el.open'):
                page.locator('#wildGuide > summary').click()
            page.locator('#wildBody button').filter(has_text='for food').first.click()
            page.mouse.click(203,381)
            stream=report['scout']=[]
            while time.monotonic()<timeout:
                s=page.evaluate(READ)
                if not stream or s['search']!=stream[-1]['search'] or s['time']-stream[-1]['time']>=2:
                    stream.append(s)
                    note('scout',s['search'],s['family'],s.get('uses'),s['goal'])
                    log()
                if s['search']=='waiting':
                    if 'recall' in s['call'].lower() and not report.get('recalled'):
                        page.keyboard.press('r')
                        report['recalled']=True
                if s['search']=='with' and len(stream)>1:break
                time.sleep(.12)
            assert report.get('recalled') and stream[-1]['search']=='with' and stream[-1]['family'][0][1]<=12,stream[-1]
            feeding=next(row for row in stream if row['search']=='waiting')
            assert 0<feeding['uses']==stream[0]['uses']-1,feeding
            assert all(not row['auto'] and not row['fixes'] for row in stream)
        if args.memory:
            before=page.evaluate("__twe.rec().wild.memory")
            assert before["home"] and any(e.get("shares")==1 for e in before["food"])
            assert any(e.get("returns")==1 for e in before["friends"])
            if args.scout:
                assert any(e.get("finds")==1 for e in before["friends"])
            report['beforeReload']=before
            log()
            page.reload(wait_until="domcontentloaded")
            page.locator('#ldCockatoo' if sp=='cockatoo' else '#ldBat').tap()
            page.locator('#bMenu').tap()
            page.locator('#wildGuide > summary').tap()
            page.locator('#wildMemory > summary').tap()
            after=page.evaluate("__twe.rec().wild.memory")
            assert before==after,(before,after)
            stock=page.evaluate("""()=>__twe.rec().wild.memory.food.map(e=>{
                const n=__twe.res.nodes.find(n=>n.kind+'@'+Math.round(n.x*10)+'/'+Math.round(n.z*10)===e.key);
                return [e.key,n.uses,n.regrow];
            })""")
            assert stock==[[e["key"],e["left"],e["due"]-after["hours"]] for e in after["food"]]
            report["restoredStock"]=stock
            report['afterReload']=after
            report['guide']=page.locator('#wildMemory').inner_text()
            assert ('Cloud' if sp=='cockatoo' else 'Silk') in report['guide']
            if args.scout:
                assert ('Wattle' if sp=='cockatoo' else 'Nectar') in report['guide']
            page.locator('#wildMemory').evaluate("e=>e.scrollIntoView({block:'start'})")
            page.wait_for_timeout(350)
            page.screenshot(path=str(args.out/(sp+'-memory.png')))
            btn=page.locator('#wildMemory button').filter(has_text='Revisit').first
            assert btn.bounding_box()['height']>=44
            await_patch=before['food'][0]['key']
            btn.tap()
            page.wait_for_function("!!__twe.pair.company?.trip && __twe.dyn.cur?.family")
            report['revisit']=page.evaluate('__twe.pair.company.trip.state.patch')
            assert report['revisit']==await_patch,(await_patch,report['revisit'])
            assert page.evaluate('__twe.rec().wild.memory.food')==before['food']
            note('same memory, new flight',report['revisit'])
        if args.logic:
            page.evaluate('window.restoreDraws=true')
            page.wait_for_timeout(500)
        page.screenshot(path=str(args.out/(sp+'.png')))
        assert not errors and report['passed'], report['history'][-1]
    finally:
        log()
        ctx.close()

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('root',type=Path)
    ap.add_argument('out',type=Path)
    ap.add_argument('sp',nargs='*',default=['cockatoo','flyingfox'])
    ap.add_argument('--logic',action='store_true',help='Skip GPU draw submission during flight for slow software rasterizers. Simulation and DOM are unchanged.')
    ap.add_argument('--webkit',action='store_true')
    ap.add_argument('--memory',action='store_true',help='Reload after returning home and revisit the most productive stop from World memory')
    ap.add_argument('--scout',action='store_true',help='Send the scout to feed, recall it and verify the reunion')
    ap.add_argument('--manual',action='store_true',help='Switch off the normal flight assistance preference in the menu')
    ap.add_argument('--seconds',type=float,default=900,help='Wall time limit per flight or scout outing')
    args=ap.parse_args()
    if any(sp not in ('cockatoo','flyingfox') for sp in args.sp):
        ap.error('Choose cockatoo or flyingfox')
    args.out.mkdir(parents=True,exist_ok=False)
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Silent,directory=args.root.resolve()))
    Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/through-wild-eyes-visual-overhaul/'
    try:
        with sync_playwright() as p:
            b=p.webkit.launch(executable_path=p.webkit.executable_path,headless=True) if args.webkit else p.chromium.launch(executable_path=os.getenv('TWE_CHROMIUM'),args=['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--disable-breakpad','--disable-gpu-compositing'])
            try:
                for sp in args.sp:flight(b,url,args,sp)
            finally:b.close()
    finally:
        server.shutdown()
        server.server_close()
