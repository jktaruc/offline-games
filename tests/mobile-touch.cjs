/* Launch a local static HTTP server at the repo root, then run:
   RONIN_URL=http://127.0.0.1:8770 node tests/mobile-touch.cjs
   Requires Playwright Chromium. Set CHROME_BINARY for a non-default executable. */
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PW_MODULE||'playwright');
const host=process.env.RONIN_URL||'http://127.0.0.1:8770';
const moduleJs=fs.readFileSync(path.join(__dirname,'../shared/ronin-mobile-input.js'),'utf8');
const files=Object.keys(require('../tools/mobile-touch-targets.json'));
const device={deviceScaleFactor:1,isMobile:true,hasTouch:true};
const box={width:390,height:800};
const scenario=`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<style>body{margin:0;height:2200px}#surface{height:330px;background:#9cc;display:grid;align-items:end;grid-template-columns:1fr 1fr}button{height:86px} #menu{padding:30px;background:#fff}input{margin-bottom:30px}</style>
<div id=surface data-ronin-play><button id=steer>Steer</button><button id=gas>Gas</button></div>
<div id=menu><input id=entry aria-label=entry><button id=menuBtn data-ronin-tap>Menu</button></div>
<script id=ronin-touch-config type=application/json>{}</script><script>${moduleJs}</script>
<script>
 const held=new Set(), zoom=[];let releases=0,taps=0,peak=0,active=new Map();
 surface.addEventListener('pointerdown',e=>{held.add(e.pointerId);peak=Math.max(peak,held.size);active.set(e.pointerId,[e.clientX,e.clientY]);});
 surface.addEventListener('pointermove',e=>{
  if(!active.has(e.pointerId))return;
  active.set(e.pointerId,[e.clientX,e.clientY]);
  if(active.size===2){const [a,b]=[...active.values()];zoom.push(Math.hypot(a[0]-b[0],a[1]-b[1]));}
 });
 for(const t of ['pointerup','pointercancel'])surface.addEventListener(t,e=>{held.delete(e.pointerId);active.delete(e.pointerId);});
 steer.onclick=()=>taps++;
 document.addEventListener('ronin:input-reset',()=>releases++);
 window.readTest=()=>({taps,peak,held:held.size,releases,scale:visualViewport.scale,zoom:zoom.slice(),scroll:scrollY});
</script>`;
async function launch(){return chromium.launch({executablePath:process.env.CHROME_BINARY||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});}
async function events(b,viewport,embed=false){
 const ctx=await b.newContext({...device,viewport,serviceWorkers:'block'});
 try{
  const p=await ctx.newPage();
  await ctx.route('**/__ronin_fixture',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:scenario}));
  await ctx.route('**/__ronin_embed',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:`<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><style>body{margin:0} iframe{border:0;width:100vw;height:97vh}</style><iframe title=game src="${host.replace('127.0.0.1','localhost')}/__ronin_fixture"></iframe>`}));
  await p.goto(host+(embed?'/__ronin_embed':'/__ronin_fixture'));
  const q=embed?p.frames().find(f=>f.url().endsWith('/__ronin_fixture')):p;
  await q.waitForFunction(()=>!!window.readTest);
  const select=async()=>q.evaluate(()=>({
   surface:getComputedStyle(document.querySelector('#surface')).touchAction,
   input:getComputedStyle(document.querySelector('input')).touchAction,
   inputSelect:getComputedStyle(document.querySelector('input')).userSelect,
   menu:getComputedStyle(document.querySelector('#menu')).touchAction,
  }));
  A.deepEqual(await select(),{surface:'none',input:'auto',inputSelect:'text',menu:'auto'});
  const steer=await q.locator('#steer').boundingBox(), gas=await q.locator('#gas').boundingBox();
  const controls=[{id:1,x:steer.x+steer.width/2,y:steer.y+40},{id:2,x:gas.x+gas.width/2,y:gas.y+40}];
  const session=await ctx.newCDPSession(p), touch=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
  for(let i=0;i<7;i++){await touch('touchStart',[controls[0]]);await touch('touchEnd',[]);}
  let state=await q.evaluate(()=>window.readTest());A.equal(state.taps,7);A.equal(state.scale,1);
  await touch('touchStart',[controls[0]]);await touch('touchStart',controls);
  await touch('touchMove',[{...controls[0],x:controls[0].x-16},{...controls[1],x:controls[1].x+18}]);
  await touch('touchMove',[{...controls[0],x:controls[0].x-32},{...controls[1],x:controls[1].x+31}]);
  state=await q.evaluate(()=>window.readTest());
  A.equal(await q.evaluate(()=>document.documentElement.hasAttribute('data-ronin-gesture')),true);
  A.equal(state.held,2);A.equal(state.peak,2);A.ok(state.zoom.at(-1)>state.zoom[0]);A.equal(state.scale,1);A.equal(state.scroll,0);
  await q.evaluate(()=>window.dispatchEvent(new Event('orientationchange')));
  await touch('touchCancel',[]);
  state=await q.evaluate(()=>window.readTest());A.equal(state.held,0);A.equal(state.releases,1);A.equal(state.taps,7);
  A.equal(await q.evaluate(()=>document.documentElement.hasAttribute('data-ronin-gesture')),false);
  const kit=await q.evaluate(()=>{
    const R=window.RoninMobileInput;
    let time=10,released=0,down=0;
    const fifo=R.buffer({ttl:100,limit:2,clock:()=>time});
    fifo.offer('attack'); fifo.offer('jump'); fifo.offer('interact');
    const bounded=!fifo.peek('attack')&&fifo.take('jump')&&!fifo.take('jump');
    time=120; const expired=!fifo.peek('interact');
    const target=document.createElement('button');document.body.append(target);
    const binder=R.engineAdapter('vanilla',{target,pointer:{capture:false,down(){down++},cancel(){released++}}});
    const pointer=id=>new PointerEvent('pointerdown',{bubbles:true,pointerId:id,pointerType:'touch',buttons:1});
    target.dispatchEvent(pointer(5));target.dispatchEvent(pointer(5));target.dispatchEvent(pointer(6));
    const active=binder.pointer.size;
    window.dispatchEvent(new Event('blur'));
    const neutral=binder.pointer.size===0;binder.dispose();target.remove();
    const pref=R.preferences('test-runtime-only'); pref.set({size:'large',camera:6});
    const saved=pref.get().size==='large'&&pref.get().camera===1.45;
    localStorage.removeItem('ronin-mobile-input/v1/test-runtime-only');
    return {bounded,expired,down,active,released,neutral,saved};
  });
  A.deepEqual(kit,{bounded:true,expired:true,down:2,active:2,released:2,neutral:true,saved:true});
  const cancellation=await q.evaluate(()=>{
    const game=document.querySelector('#surface'),menu=document.querySelector('input');
    const allowed=(element,type)=>element.dispatchEvent(new Event(type,{bubbles:true,cancelable:true}));
    const context=new PointerEvent('contextmenu',{bubbles:true,cancelable:true,pointerType:'touch'});
    return [allowed(game,'gesturestart'),allowed(menu,'gesturestart'),allowed(game,'dragstart'),
      allowed(menu,'selectstart'),game.dispatchEvent(context)];
  });
  A.deepEqual(cancellation,[false,true,false,true,false]);
  const entry=q.getByRole('textbox',{name:'entry'}); await entry.fill('Keeps text editing');A.equal(await entry.inputValue(),'Keeps text editing');
  if(!embed&&viewport.height>500){
   await touch('touchStart',[{id:1,x:12,y:710}]);
   await touch('touchMove',[{id:1,x:12,y:680}]);await touch('touchMove',[{id:1,x:12,y:525}]);await touch('touchEnd',[]);
   await q.waitForFunction(()=>scrollY>0);
  }
  console.log('Rapid tap, multitouch, app pinch, rotation reset, callout/drag and editable menu:',viewport,embed?'cross-origin iframe':'top-level');
 }finally{await ctx.close();}
}
async function corpus(b){
 const ctx=await b.newContext({...device,viewport:box,serviceWorkers:'block'});
 try{
  const p=await ctx.newPage(), failures=[];
  for(const file of files){
   try{
    const response=await p.goto(host+'/'+file,{waitUntil:'domcontentloaded',timeout:25000});
    A.ok(response?.ok());
    await p.waitForFunction(()=>!!window.RoninTouch&&!!document.querySelector('style[data-ronin-touch]'),{}, {timeout:8000});
    const v=await p.evaluate(()=>({viewport:document.querySelector('meta[name=viewport]')?.content||'',enc:document.characterSet}));
    A.ok(!/user-scalable=no|maximum-scale=1(?:[., ]|$)/.test(v.viewport));
    // Some older SVG-only pages specify no charset in their own markup.
    if(file==='guildbound/party/index.html'||file.includes('greed-and-graves'))A.equal(v.enc,'UTF-8');
    const config=await p.evaluate(()=>JSON.parse(document.querySelector('#ronin-touch-config').textContent));
    for(const viewport of [box,{width:852,height:393}]){
     await p.setViewportSize(viewport);
     const result=await p.evaluate(config=>{
      const mark=document.querySelector('style[data-ronin-touch]');
      if(!mark?.sheet?.cssRules?.length)return {ok:false};
      document.querySelectorAll(config.surfaces);
      if(config.tap)document.querySelectorAll(config.tap);
      const starts=window.RoninMobileInput.active?.activePointers;
      const samples=[...document.querySelectorAll(config.surfaces)].filter(x=>!x.closest('[hidden]')).slice(0,3);
      const protectedByCSS=samples.every(x=>getComputedStyle(x).touchAction==='none');
      const guard=samples.every(x=>!x.dispatchEvent(new Event('gesturestart',{bubbles:true,cancelable:true}))&&
        !x.dispatchEvent(new PointerEvent('contextmenu',{bubbles:true,cancelable:true,pointerType:'touch'})));
      return {ok:starts===0&&protectedByCSS&&guard};

     },config);
     A.ok(result.ok);

    }
    console.log('Loaded in portrait and landscape',file);
   }catch(e){failures.push([file,String(e)]);}
  }
  A.deepEqual(failures,[]);
 }finally{await ctx.close();}
}
async function offline(b){
 const target=['jeepney-city-ubelt','cube-quest','tideborn','sari-sari','greed-and-graves-19','monsterborn','guildbound/party','parramatta-park-v3','through-wild-eyes-v3','stillwater'];
 for(const game of (process.env.RONIN_OFFLINE_GAMES?.split(',')||target)){
  const ctx=await b.newContext({...device,viewport:box});
  try{
   const p=await ctx.newPage();
   const explorer=game==='parramatta-park-v3'||game==='through-wild-eyes-v3';
   await p.goto(host.replace('127.0.0.1','localhost')+'/'+game+'/'+(explorer?'?q=low&autostart':''),{waitUntil:'load',timeout:40000});
   await p.waitForFunction(()=>navigator.serviceWorker.controller&&!!window.RoninTouch,{}, {timeout:50000});
   if(game==='stillwater')await p.waitForFunction(async()=>{
    const root=new URL('./',location.href);
    return (await Promise.all(['index.wasm','index.pck'].map(f=>caches.match(new URL(f,root))))).every(Boolean);
   },{}, {timeout:60000});
   await ctx.setOffline(true); await p.reload({waitUntil:'domcontentloaded',timeout:40000});
   await p.waitForFunction(()=>!!window.RoninTouch,{}, {timeout:9000});
   if(explorer)await p.waitForFunction(()=>window.PPV2?.started||window.TWE?.started,{}, {timeout:75000});
   console.log('Warm offline reload',game);
  }finally{await ctx.close();}
 }
}
(async()=>{const b=await launch();try{
 const mode=process.argv[2]||'all';
 if(mode==='all'||mode==='events'){await events(b,box);await events(b,{width:852,height:393});await events(b,box,true);}
 if(mode==='all'||mode==='corpus')await corpus(b);
 if(mode==='all'||mode==='offline')await offline(b);
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
