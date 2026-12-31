"""Cross the park in each direction, using ordinary menu, sense and call buttons."""
from pathlib import Path
from http.server import ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import growing as base
import argparse, os, time, json

def state(p,n=0,draw=False):
    return p.evaluate("""([n,draw])=>{
        const g=__twe,a=g.animal,k=g.park;
        for(let i=0;i<n;i++)g.advance(1/30);
        g.hud.update(.25);
        if(draw)g.frame();
        const screen=v=>{let t=v.clone().project(g.camera);return [Math.round((t.x+1)*innerWidth*.5),Math.round((1-t.y)*innerHeight*.5),t.z<1]};
        return {sp:a.species.id,view:[innerWidth,innerHeight],t:g.t,state:a.state,imm:k.immersive,
          sense:g.instincts.cue(),motes:g.instincts.plume?.mesh.count,position:a.pos.toArray(),
          card:k.card(),prompt:document.querySelector('#obj').innerText,guest:k.visitors.nearby().map(r=>({
          name:r.name,sp:r.sp,screen:screen(r.pos),gap:a.pos.distanceTo(r.pos),state:r.actor.state,
          tree:r.actor.site?.tree,onScene:r.actor.model.root.parent===g.scene && r.actor.model.root.visible})),
          active:k.tracking,found:k.found,met:k.log.meetings,paused:g.paused,fixes:g.nanFixes};
    }""",[n,draw])

def run(ctx,url,server,args):
    p=base.open_page(ctx,url)
    def tap(sel):
        e=p.locator(sel)
        e.scroll_into_view_if_needed(timeout=17000)
        b=e.bounding_box()
        assert b and min(b['height'],b['width'])>=43.9,(sel,b)
        e.tap(timeout=20000)
    def menu():
        tap('#bMenu')
        assert p.locator('#wildHabitat').count()==1, 'Expected just one habitat panel'
        for sel in ('#wildGuide','#onePark'):
            if not p.locator(sel).evaluate("e=>e.open"):tap(sel+' > summary')
    def snap(sp,key,n=6):
        r=state(p,n,True)
        assert not r['fixes'] and not r['paused']
        report[sp+'-'+key]=r
        base.log(sp,key,r['sp'],r['prompt'],r.get('sense'),r['guest'])
        base.write('park.json',report)
        dest=args.evidence/(sp+'-'+key+'.png')
        if args.painted:
            from painted import capture
            r['readback']=capture(p,dest)
        else:
            p.screenshot(path=str(dest),timeout=90000)
        return r
    try:
        state(p,18)
        for sp in ['cockatoo','flyingfox']:
            if sp=='flyingfox':
                tap('#bMenu')
                tap('#animals [data-id="flyingfox"]')
                state(p,152)
            tap('#bSense')
            r=snap(sp,'senses',18)
            assert r['sp']==sp and r['sense']
            if sp=='flyingfox':assert r['sense']['kind']=='scent' and r['motes']>0
            menu()
            p.locator('#onePark').evaluate("e=>e.scrollIntoView({block:'start'})")
            p.wait_for_timeout(250)
            p.screenshot(path=str(args.evidence/(sp+'-guide.png')))
            tap('#menuX')
        for sp,name in [('cockatoo','Ember'),('flyingfox','Sunny')]:
            if args.tablet and sp=='flyingfox':p.set_viewport_size({'width':1024,'height':768})
            menu()
            tap('#visitFamily')
            r=snap(sp,'visit',22)
            assert r['sp']==sp and r['guest'] and r['guest'][0]['name']==name and r['guest'][0]['onScene'],r
            assert r['guest'][0]['gap']<=70 and name in r['prompt']
            assert p.locator('#marks .smark:visible').count()==0, 'previous species markers leaked'
            tap('#bSense')
            assert state(p,10)['found']
            tap('#bCall')
            r=snap(sp,'answer',18)
            assert name in r['prompt'] and sp in r['met'] and r['guest'][0]['onScene']
            state(p,170)
        menu()
        p.locator('#parkImmersive').check()
        tap('#menuX')
        r=snap('flyingfox','immersive',8)
        assert r['imm'] and not p.locator('#mini').is_visible() and p.locator('#bMenu').is_visible()
        menu()
        p.locator('#parkImmersive').uncheck()
        tap('#menuX')
        state(p,10)
        assert p.locator('#mini').is_visible()
        if args.offline:
            p.wait_for_function('!!navigator.serviceWorker.controller')
            expected=p.evaluate('JSON.parse(localStorage.getItem("twe-visual-overhaul-save")).onePark')
            assert len(expected['meetings'])==2
            cache=p.evaluate("""async()=>{const key=(await caches.keys()).find(k=>k.includes(TWE.build));const keys=await (await caches.open(key)).keys();return {key,count:keys.length}}""")
            p.close()
            server.shutdown();server.server_close()
            ctx.set_offline(True)
            base.log('server stopped',cache)
            p=base.open_page(ctx,url,True)
            r=state(p,18)
            assert r['met']==expected['meetings'] and r['guest'] and r['guest'][0]['name']=='Ember'
            menu()
            text=p.locator('#onePark').inner_text()
            assert 'Sunny greeted Ember' in text and 'Ember greeted Sunny' in text
            report['offline']={'cache':cache,'expected':expected,'restored':r,'menu':text}
        assert not base.errors,base.errors
        report['passed']=True
        base.log('PASS visits both ways, senses, meetings, immersive switch')
    except Exception:
        if not p.is_closed():
            base.log('Failure',p.evaluate('document.body.innerText.slice(0,550)'),base.errors[:2])
            p.screenshot(path=str(args.evidence/'failure.png'))
        raise
    finally:
        base.write('park.json',report);base.write('errors.json',base.errors)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('root',type=Path)
    parser.add_argument('evidence',type=Path)
    for option in ['webkit','tablet','painted','offline','reuse-reflection']:parser.add_argument('--'+option,action='store_true')
    args=base.args=parser.parse_args()
    args.kin=False
    args.evidence.mkdir(parents=True,exist_ok=False)
    base.started,base.errors,report=time.monotonic(),[],{}
    with ThreadingHTTPServer(('127.0.0.1',0),partial(base.Quiet,directory=args.root)) as http:
        Thread(target=http.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as pw:
                b=pw.webkit.launch(executable_path=pw.webkit.executable_path,timeout=90000) if args.webkit else pw.chromium.launch(executable_path=os.getenv('TWE_CHROMIUM'),timeout=90000,args=['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--no-zygote','--disable-breakpad','--disable-gpu-compositing'])
                try:
                    size={'width':768,'height':1024} if args.tablet else {'width':390,'height':844}
                    ctx=b.new_context(viewport=size,is_mobile=True,has_touch=True,device_scale_factor=1)
                    run(ctx,'http://127.0.0.1:'+str(http.server_port)+'/through-wild-eyes-visual-overhaul/?q=low',http,args)
                finally:b.close()
        finally:http.shutdown()
