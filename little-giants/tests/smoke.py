"""Play through Little Giants with deterministic browser input.
   Requires Python Playwright and Chromium or WebKit. No writes outside test state.
"""
import os
import argparse
import http.server
import functools
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

    def do_GET(self):
        # Simulate a browser reusing a partial stream for the bare media URL.
        # Installing must fetch a separate 200 response for offline playback.
        if self.path.endswith('/game/wish.mp3'):
            data=Path(self.translate_path(self.path)).read_bytes()
            self.send_response(206)
            self.send_header('Content-Type','audio/mpeg')
            self.send_header('Content-Length',str(len(data)))
            self.send_header('Content-Range',f'bytes 0-{len(data)-1}/{len(data)}')
            self.send_header('Accept-Ranges','bytes')
            self.end_headers()
            self.wfile.write(data)
            return
        super().do_GET()

parser=argparse.ArgumentParser()
parser.add_argument('--browser', choices=['chromium','webkit'],default='chromium')
parser.add_argument('--standalone',type=Path)
parser.add_argument('--touch',action='store_true',help='Check Chrome multitouch and offline reload on a served build')
args=parser.parse_args()
if args.touch and (args.browser!='chromium' or args.standalone):
    parser.error('Use --touch on the served build with Chromium')
handler=functools.partial(Quiet, directory=str(Path(__file__).resolve().parents[2]))
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=args.standalone.resolve().as_uri() if args.standalone else 'http://127.0.0.1:%d/little-giants/'%server.server_port
errors=[]
with sync_playwright() as pw:
    opts={}
    if args.browser=='chromium':
        opts['args']=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']
        if os.getenv('CHROMIUM'):opts['executable_path']=os.environ['CHROMIUM']
    browser=getattr(pw,args.browser).launch(headless=True,**opts)
    ctx=browser.new_context(has_touch=True,viewport={'width':390,'height':844})
    page=ctx.new_page()
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('response',lambda r:errors.append(str(r.status)+' '+r.url[:125]) if r.status>=400 else None)
    page.add_init_script("""{
       const raf=window.requestAnimationFrame;
       window.requestAnimationFrame=f=>window.qa && f===qa.loop?0:raf(f);
       let now=1e6;
       window.step=(frames,draw=false)=>{
         const r=qa.map.renderer, render=r.render;
         r.render=()=>{};
         try{while(frames-->0)qa.loop(now+=1000/30)}finally{r.render=render}
         if(draw){if(qa.mode==='flight')qa.map.render(0);else r.render(qa.view.scene,qa.view.camera)}
       };
       window.key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
       window.press=(code,frames=1)=>{key(code,true);step(frames);key(code,false)};
       window.walkTo=(x,s,jump=false)=>{
          if(jump)press('Space');
          for(let i=0;i<120;i++){
            const p=qa.walk.position(),u=x-p.x,v=s-p.s;
            if(Math.hypot(u,v)<.16)break;
            const keys=[...(Math.abs(u)>.127?[u>0?'KeyD':'KeyA']:[]),...(Math.abs(v)>.127?[v>0?'KeyW':'KeyS']:[])];
            for(const c of keys)key(c,true);step(1);for(const c of keys)key(c,false);
          }
          step(12)
       };
    }""")
    ev=page.evaluate
    def ready():
        page.wait_for_function("!!window.qa||!document.getElementById('reload').hidden",timeout=150000,polling=200)
        assert ev("!!window.qa"),ev("document.getElementById('status').textContent")
    def click(name):ev("document.getElementById('%s').click()"%name)
    if args.standalone:
        # WebKit offline mode blocks even file URLs. Reject network requests at
        # the browser boundary instead, keeping the one local document available.
        def reject(route):
            errors.append('Unexpected network dependency '+route.request.url[:125])
            route.abort()
        ctx.route('http://**/*',reject)
        ctx.route('https://**/*',reject)
        if args.browser=='chromium':ctx.set_offline(True)
    page.goto(url+'?qa=1',wait_until='load',timeout=120000)
    ready()
    if args.touch:
        page.wait_for_function('!!navigator.serviceWorker.controller',timeout=60000,polling=200)
        dev=ctx.new_cdp_session(page)
        def touch(kind,*coords):
            dev.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x,'y':y,'id':i+1} for i,(x,y) in enumerate(coords)]})
        def tap(name):
            page.locator('#'+name).tap()
        tap('start');tap('ok')
        ev('step(2)')
        touch('touchStart',(77,735));ev('step(31)')
        assert ev('qa.walk.describe().found===1')
        touch('touchStart',(77,735),(333,775));ev('step(5)')
        assert ev('qa.walk.position().y>.45')
        touch('touchEnd');ev('step(23)');tap('switch');ev('step(2)')
        assert ev('qa.walk.describe().who===1')
        tap('menu');assert ev('qa.paused')
        tap('ok');assert not ev('qa.paused')
        tap('audio')
        ctx.set_offline(True)
        assert ev("""async()=>{
            const url='game/wish.mp3';
            const full=await fetch(url),part=await fetch(url,{headers:{Range:'bytes=16-79'}});
            const a=new Uint8Array(await full.arrayBuffer()),b=new Uint8Array(await part.arrayBuffer());
            return full.status===200 && part.status===206 && a.length>80 && b.length===64 &&
                   part.headers.get('Content-Range')==='bytes 16-79/'+a.length &&
                   b.every((v,i)=>v===a[16+i]);
        }""")
        print('PASS offline soundtrack, full response and byte range')
        page.reload(wait_until='load',timeout=120000);ready()
        assert ev("document.getElementById('audio').getAttribute('aria-label')==='Turn sound on'")
        print('PASS touch, concurrent jump, switch, pause, persistent mute and cached offline reload')
    click('start');click('ok')
    ev('step(10);walkTo(0,3.25);walkTo(1.35,5.47);walkTo(1.43,6.8,true);walkTo(-1.65,10.67);walkTo(-1.33,12.22)')
    assert ev("qa.walk.describe().found===3&&qa.walk.describe().label==='Push'")
    ev("press('Space');step(47,true)")
    assert ev("qa.walk.describe().stage==='cross'")
    ev("walkTo(-1.3,15.2);press('KeyD',12);step(25)")
    assert ev("qa.walk.position().s<13&&qa.walk.describe().found===3")
    ev("walkTo(-1.3,19.25);walkTo(.88,20.07);press('KeyQ');step(10)")
    assert ev("qa.walk.describe().label==='Talk'")
    ev("press('Space');step(144);walkTo(.02,29);step(1,true)")
    assert ev("qa.walk.describe().label==='Fly'")
    ev("press('Space');step(44)")
    assert ev("qa.paused&&document.getElementById('heading').textContent==='Ready to fly?'")
    print('PASS feathers, jump, bridge, recovery, character switch, ladybird and Pip')
    click('ok')
    assert ev("qa.mode==='flight'")
    checks=ev("""()=>{
      let n=0;
      for(let off=-16;off<=16;off++){
        const at=i=>{const u=Math.max(0,Math.min(1,(i-3)/47));return qa.flight.point(i,off*u*u*(3-2*u)).pos};
        let a=at(0);
        for(let i=1;i<=qa.flight.finish;i++){
          const b=at(i),floor=qa.map.floorAt(a.x,a.z,a.y);
          if(a.y-floor<1.6||qa.map.solids.crosses(a,b,.68,.45))throw Error('Route collision at '+i+' / '+off);
          a=b;n++;
        }
      }
      return n
    }""")
    print('PASS',checks,'sampled flight segments against terrain and model solids')
    ev("""()=>{
      for(let i=0;i<2400&&qa.mode==='flight';i++){
         const target=qa.state.next, delta=target?target.n-qa.state.n:0;
         if(Math.abs(delta)>1.8)press(delta>0?'KeyD':'KeyA');else step(1);
         if(i===300||i===1220)step(1,true)
      }
    }""")
    assert ev("qa.mode==='end'&&qa.score===12"),ev("[qa.mode,qa.score]")
    click('ok')
    ev("step(84);press('Space');step(10,true)")
    assert ev("qa.mode==='flight'&&qa.score===0&&qa.state.wait>0")
    click('menu');click('third')
    assert ev("qa.mode==='home'")
    assert not errors,errors
    print('PASS 12 rings, ending, replay, boost and return to title')
    browser.close()
server.shutdown()
