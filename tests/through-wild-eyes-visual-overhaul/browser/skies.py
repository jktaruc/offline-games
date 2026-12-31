"""Fly both updrafts and escape each predator using real gameplay rules, menus and flight controls."""
from pathlib import Path
from http.server import ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import growing as base
import argparse, os, time, json

def state(p,n=0,cmd='',draw=False):
    return p.evaluate("""([n,cmd,draw])=>{
        const g=__twe,a=g.animal,x=g.sky,i=g.input,s=i.stick,p=x.target,clamp=v=>Math.max(-1,Math.min(v,1));
        let dy=0,seen=0,peak=0;
        try{
          for(let j=0;j<n;j++) {
            if(cmd==='target'){
              if(!p)throw Error('Missing updraft');
              const dx=a.pos.x-p.x,dz=a.pos.z-p.z;
              if(Math.hypot(dx,dz)<11 && a.wildAir?.lift>a.F.sink+.4)break;
              const d=Math.atan2(dx,dz)-a.yaw;
              s.id=99;
              s.x=clamp(-1.35*Math.atan2(Math.sin(d),Math.cos(d))+.75*a.roll);
              s.y=Math.max(-.4,clamp((p.y-a.pos.y)*.3-.16*a.vy));
              i.held.primary=true;
            }
            if(cmd==='bank'||cmd==='climb'){
              s.id=99;s.x=cmd==='bank'?1:0;s.y=cmd==='climb'?1:0;
              i.held.primary=cmd==='climb';
            }
            const y=a.pos.y;
            g.advance(1/30);
            if(!a.flapping)dy+=a.pos.y-y;
            seen+=!a.flapping&&a.wildAir?.lift>a.F.sink?1:0;
            peak=Math.max(peak,a.wildAir?.lift||0);
            if((cmd==='bank'||cmd==='climb') && !x.danger)break;
          }
        }finally{s.id=null;s.x=s.y=0;i.held.primary=false}
        g.hud.update(.25);if(draw)g.frame();
        const h=x.hunt.live,m=x.hunt.model;
        const v=h?.pos.clone().project(g.camera);
        // Count visible projected leaf centres in the band between the HUD
        // and flight controls, excluding the character in the middle.
        const leaves=x.seeds?.mesh,projected=[];
        if(draw&&leaves?.visible){
          const mat=leaves.matrix.clone(),point=a.pos.clone(),scale=point.clone();
          for(let j=0;j<leaves.count;j++){
            leaves.getMatrixAt(j,mat);
            point.setFromMatrixPosition(mat);
            const size=scale.setFromMatrixScale(mat).x/point.distanceTo(g.camera.position);
            point.project(g.camera);
            if(point.z>=0&&point.z<1&&Math.abs(point.x)<.99&&Math.abs(point.y)<.54&&
               (Math.abs(point.x)>.43||Math.abs(point.y)>.12)&&size>.005)
              projected.push([point.x,point.y].map(n=>+n.toFixed(3)));
          }
        }
        const info={sp:a.species.id,state:a.state,now:g.t,fixes:g.nanFixes,paused:g.paused,projected,
          view:[innerWidth,innerHeight],cue:x.cue(),card:x.card(),prompt:document.querySelector('#obj').innerText,
          active:x.danger?.kind,guest:h?.kind,elapsed:h?.age,air:a.wildAir,position:a.pos.toArray(),peak,dy,seen,
          seeds:x.seeds?.mesh.visible?x.seeds.mesh.count:0,
          log:g.rec().wild?.sky,drift:x.enabled,auto:x.roaming,rig:m?.root.parent===g.scene&&m.root.visible,
          shadow:m?.shadow.visible,screen:v&&[Math.round((1+v.x)*innerWidth*.5),Math.round((1-v.y)*innerHeight*.5),v.z<1]};
        if(!a.pos.toArray().every(Number.isFinite)||g.nanFixes)throw Error('Invalid position');
        return info;
    }""",[n,cmd,draw])


def show_section(p,section):
    select=p.locator('#wildSection')
    select.select_option(value=section)
    p.locator('#wildIndex button').tap(timeout=20000)
    assert p.locator('#'+section).evaluate("""e=>{
        const r=e.getBoundingClientRect();
        return (!e.matches('details')||e.open) && e.contains(document.activeElement)
            && r.top>=0 && r.top<innerHeight && __twe.paused;
    }"""),section


def survival(p,args):
    # Use a surveyed lawn for repeatability. Only the starting position is
    # supplied, then the normal Survival clock, encounter scheduler and
    # energy meters run uninterrupted. No forced predator or outcome.
    for sp in ('cockatoo','flyingfox'):
        result=p.evaluate("""async sp=>{
            const g=__twe;
            if(g.animal.species.id!==sp)g.setSpecies(sp,{quiet:true});
            g.save.settings.intensity='normal';
            g.setMode('survival');
            const {practiceStart}=await import('./js/wild-danger.js?v='+TWE.build);
            const p=practiceStart(g,'cat'),a=g.animal,x=g.sky;
            if(!p)throw Error('No clear grass');
            a.placeOnGround(p.x,p.z,p.yaw);
            // Rendering is paused in the pilot. Keep the ordinary HUD clock
            // running, or the thirty-second introduction first opens during
            // the chase and covers the warning and the menu button.
            const started=g.t,step=()=>{g.advance(1/30);g.hud.update(1/30);};
            for(let i=0;i<1110&&!x.danger;i++)step();
            const info={sp,mode:g.mode,wait:g.t-started,state:a.state,reason:x.reason(),
                weather:g.eco.weather.phase,automatic:x.roaming,active:x.danger?.kind,
                practice:x.danger?.practice,cue:x.cue(),card:x.card(),job:g.dyn.cur?.id};
            for(let i=0;i<78&&x.danger;i++)step();
            g.hud.update(.3);g.frame();
            return info;
        }""",sp)
        report[sp+'-survival']=result
        base.log('Survival warning',result)
        assert result['mode']=='survival' and result.get('active')=='cat' and result['card']['fixed']
        assert result['automatic'] and not result['practice'] and 29<result['wait']<36
        assert not p.locator('#tip').is_visible()
        assert p.locator('#obj.skyWarn').is_visible()
        p.screenshot(path=str(args.evidence/(sp+'-survival.png')))
        outcome=p.evaluate("""()=>{
            const g=__twe,x=g.sky;
            let before;
            for(let i=0;i<180&&x.danger;i++){
                before={...g.needs.v};g.advance(1/30);g.hud.update(1/30);
            }
            const result={before,after:{...g.needs.v},title:x.card()?.title};
            for(let i=0;i<140;i++){g.advance(1/30);g.hud.update(1/30);}
            return {...result,log:g.rec().wild?.sky,cleared:!x.hunt.live};
        }""")
        report[sp+'-survival-result']=outcome
        base.log('Close call',outcome)
        assert outcome.get('title')=='Close call' and outcome['log']['close']==1 and outcome['cleared']
        cost=outcome['before']['energy']-outcome['after']['energy']
        assert 8.8<cost<=9.1 and outcome['after']['health']==outcome['before']['health']
        assert 11<outcome['before']['safety']-outcome['after']['safety']<13
        p.locator('#bMenu').tap()
        if not p.locator('#wildGuide').evaluate('e=>e.open'):
            p.locator('#wildGuide > summary').tap()
        show_section(p,'wildMemory')
        entry=p.locator('#wildMemory').inner_text()
        report[sp+'-memory']=entry
        assert 'Cat ·' in entry and '24 game hours' in entry,entry
        assert p.evaluate("""()=>{
            const save=JSON.parse(localStorage.getItem('twe-visual-overhaul-save'));
            return save.species[__twe.animal.species.id].wild.memory.alerts.filter(e=>e.kind==='cat').length===1;
        }""")
        p.screenshot(path=str(args.evidence/(sp+'-memory.png')))
        p.locator('#menuX').tap()
    assert not base.errors,base.errors
    report['passed']=True
    base.log('PASS both automatic Survival pursuits and close call costs')

def run(ctx,url,server,args):
    p=base.open_page(ctx,url)
    def tap(sel):
        el=p.locator(sel)
        el.scroll_into_view_if_needed(timeout=15000)
        b=el.bounding_box()
        assert b and min(b['height'],b['width'])>=43.9,(sel,b)
        el.tap(timeout=20000)
    def menu():
        tap('#bMenu')
        for sel in ('#wildGuide','#skyGuide'):
            if not p.locator(sel).evaluate('e=>e.open'):tap(sel+' > summary')
        assert p.locator('#skyGuide').count()==1
    def snap(sp,key,n=0,cmd=''):
        r=state(p,n,cmd,True)
        base.log(sp,key,r['state'],r['prompt'],r.get('screen'),round(r['dy'],2))
        report[sp+'-'+key]=r
        base.write('skies.json',report)
        assert r['sp']==sp and not r['paused']
        path=args.evidence/(sp+'-'+key+'.png')
        if args.painted:
            from painted import capture
            r['frames']=capture(p,path)
        else:p.screenshot(path=str(path),timeout=90000)
        return r
    try:
        state(p,20)
        if args.survival:return survival(p,args)
        for sp in ['cockatoo','flyingfox']:
            bird=sp=='cockatoo'
            if not bird:
                if args.tablet:p.set_viewport_size({'width':1024,'height':768})
                tap('#bMenu')
                tap('#animals [data-id="flyingfox"]')
                state(p,32)
            menu()
            sections=p.locator('#wildSection option').evaluate_all('all=>all.map(e=>e.value)')
            assert len(sections)==len(set(sections))==11,sections
            report[sp+'-index']=sections
            p.locator('#wildIndex').evaluate("e=>e.scrollIntoView({block:'start'})")
            p.screenshot(path=str(args.evidence/(sp+'-index.png')))
            for section in sections[1:]+sections[:1]:
                show_section(p,section)
            p.wait_for_timeout(210)
            p.screenshot(path=str(args.evidence/(sp+'-guide.png')))
            assert p.locator('#skyWind').is_checked() and not p.locator('#skyRoam').is_checked()
            p.locator('#skyWind').uncheck()
            assert p.locator('#skyLift').is_disabled()
            p.locator('#skyWind').check()
            tap('#skyLift')
            assert state(p,5).get('card')
            tap('#bPrimary')
            pilot=state(p,460,'target')
            report[sp+'-approach']=pilot
            assert pilot['state']=='fly' and pilot['air']['lift']>1.3,pilot
            rise=snap(sp,'lift',64)
            assert rise['dy']>1 and rise['seen']>32 and rise['seeds']>0 and rise['log']['best']>=10,rise
            for k,kind in enumerate(['cat','raptor'] if bird else ['raptor','cat']):
                menu()
                tap('#skyCat' if kind=='cat' else '#skyRaptor')
                pre=snap(sp,'warning' if k==0 else kind+'-warning',92 if kind=='cat' else 31)
                assert pre['active']==kind and pre['rig'] and pre['screen'][2],pre
                assert 0<pre['screen'][0]<pre['view'][0] and .25*pre['view'][1]<pre['screen'][1]<.6*pre['view'][1],pre
                assert p.locator('#bCall').inner_text().lower()=='warn'
                tap('#bCall')
                if kind=='cat':tap('#bPrimary')
                post=snap(sp,'escape' if k==0 else kind+'-escape',110,'climb' if kind=='cat' else 'bank')
                assert post['card']['title']=='Safe again' and post['log']['drills']==k+1,post
                state(p,165)
                assert p.evaluate("!__twe.rec().wild.memory?.alerts.some(e=>['cat','raptor'].includes(e.kind))")
        menu()
        p.locator('#skyRoam').check()
        tap('#menuX')
        assert state(p,6)['auto']
        if args.offline:
            p.wait_for_function('!!navigator.serviceWorker.controller')
            expected=p.evaluate("Object.values(__twe.save.species).filter(r=>r.wild?.sky).map(r=>r.wild.sky)")
            assert len(expected)==2
            cache=p.evaluate("""async()=>{const key=(await caches.keys()).find(k=>k.includes(TWE.build));const keys=await (await caches.open(key)).keys();return {key,count:keys.length}}""")
            p.close();server.shutdown();server.server_close()
            # WebKit's network emulation can block navigation before the
            # service worker sees it. The origin is already shut down and
            # open_page also verifies a successful service worker response.
            if not args.webkit:
                ctx.set_offline(True)
            base.log('stopped server',cache)
            p=base.open_page(ctx,url,True)
            r=state(p,6)
            assert not r.get('active') and r['auto']
            actual=p.evaluate("Object.values(__twe.save.species).filter(r=>r.wild?.sky).map(r=>r.wild.sky)")
            assert actual==expected
            report['offline']={'cache':cache,'restored':actual}
        assert not base.errors,base.errors
        report['passed']=True
        base.log('PASS both rising air routes, four escapes, toggles and flight records')
    except Exception:
        if not p.is_closed():
            base.log('Failure',p.evaluate('document.body.innerText.slice(0,600)'),base.errors[:2])
            p.screenshot(path=str(args.evidence/'failure.png'))
        raise
    finally:
        base.write('skies.json',report);base.write('errors.json',base.errors)
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('root',type=Path)
    parser.add_argument('evidence',type=Path)
    for option in ['survival','webkit','tablet','painted','offline','reuse-reflection']:parser.add_argument('--'+option,action='store_true')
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
