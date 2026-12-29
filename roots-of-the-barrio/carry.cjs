// From the loopback server used by benchmark.cjs. Optional argument records
// fixed-step gameplay at 30 Hz. Real-time input and cadence run separately.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PW_MODULE||'playwright');
const url=(process.env.RONIN_URL||'http://127.0.0.1:8770')+'/roots-of-the-barrio/';
const out=process.argv[2],errors=[];
async function phone(b,w,h,fixed=true){
 const p=await b.newPage({viewport:{width:w,height:h},hasTouch:true,isMobile:true});
 p.on('pageerror',e=>errors.push(e.message));
 if(fixed)await p.addInitScript(()=>window.requestAnimationFrame=()=>0);
 await p.goto(url);
 if(!fixed)await p.waitForFunction('elapsed>0');
 return p;
}
function write(name,png){
 fs.writeFileSync(out+'/'+name+'.png',Buffer.from(png.split(',')[1],'base64'));
}
async function capture(b){
 fs.mkdirSync(out+'/actions',{recursive:true});
 fs.mkdirSync(out+'/gait',{recursive:true});
 const p=await phone(b,390,844);
 for(const [j,item] of ['pechay','bamboo','fish'].entries()){
  await p.evaluate(j=>{
   stopWork();resetGait();s=blank();s.metLola=true;
   player.x=[224,126,736][j];player.y=[385,356,488][j];player.dir=j===1?-1:1;
   if(j)s.harvested=2;
   selectTool(j===2?'rod':'hand');updateHUD();resize();update(0);draw();
  },j);
  for(let i=0;i<120;i++){
   const png=await p.evaluate(({i,j})=>{
    const start=j===2?54:20;
    elapsed=i/30;
    const left=i>=start&&i<start+23,right=i>=start+30&&i<start+55;
    joy.x=left?[0,0,-.68][j]:right?[.65,.72,0][j]:0;
    joy.y=left?[.59,-.62,0][j]:right?[0,0,.54][j]:0;
    update(1/30);
    if(i===6||j===2&&i===34)actNearby();
    const z=zoom,cam=camera;
    zoom=3;camera={x:player.x-(j===2?45+20*clamp((i-47)/16,0,1):65),y:player.y-58};
    draw();
    const c=document.createElement('canvas');c.width=390;c.height=270;
    c.getContext('2d').drawImage(cvs,0,0);
    zoom=z;camera=cam;draw();
    return c.toDataURL();
   },{i,j});
   write('actions/'+String(120*j+i).padStart(3,'0'),png);
   if([12,22,38,64,90].includes(i))await p.screenshot({path:out+'/'+item+'-'+i+'.png'});
  }
  assert(await p.evaluate(k=>s.carried===k&&amt(k)===1&&!work&&!player.walk,item));
 }
 // Same draw path as in the village. Show all four directions side by
 // side for pose inspection, with the same motion under different loads.
 for(let i=0;i<168;i++){
  write('gait/'+String(i).padStart(3,'0'),await p.evaluate(i=>{
   const c=document.createElement('canvas');c.width=768;c.height=520;
   const g=c.getContext('2d');
   if(!i)resetGait();
   if(i>=66&&i<150)stepGait(1.6,0,1/30);
   else stepGait(0,0,1/30);
   zoom=4;camera={x:0,y:0};
   for(const [row,item] of [null,'pechay','bamboo'].entries()){
    for(const [col,dir] of [0,1,2,-1].entries()){
     s.carried=item;player.dir=dir;
     ctx.setTransform(1,0,0,1,0,0);
     ctx.fillStyle=(row+col)%2?'#b9d575':'#a9c968';ctx.fillRect(0,0,192,172);
     ctx.setTransform(4,0,0,4,0,0);
     drawPerson({x:dir===1?16:dir===-1?32:24,y:36},true);
     g.drawImage(cvs,0,0,192,172,col*192,row*174,192,172);
    }
   }
   return c.toDataURL();
  },i));
 }
 await p.context().close();console.log('PASS recorded pickups, walks and four directions');
}
async function controls(b,w,h){
 const p=await phone(b,w,h);
 const cdp=await p.context().newCDPSession(p);
 const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 const check=async src=>assert(await p.evaluate(src),w+'x'+h+' '+src);
 const step=dt=>p.evaluate(dt=>{update(dt);draw()},dt);
 const shot=async name=>{if(out)await p.screenshot({path:out+'/'+name+'-'+w+'.png'})};
 const pos=async(selector,id)=>{
  const box=await p.locator(selector).boundingBox();
  return {id,x:box.x+box.width/2,y:box.y+box.height/2};
 };
 const center=await pos('#joystick',1),action=await pos('#actionBtn',2);
 const east={...center,x:center.x+9};
 await p.evaluate('player.x=224;player.y=385;player.dir=1;s.metLola=true;updateHUD();resize();update(0);draw()');
 await touch('touchStart',east);await touch('touchStart',east,action);
 await check('joy.x>0&&pressedAction.target===plots[0]');
 await touch('touchEnd',action);
 await step(.214);await check('!s.carried&&!player.walk&&s.energy===100');
 await step(.001);await check('work.hit&&s.carried==="pechay"&&load().carried==="pechay"&&s.energy===97');
 await step(.084);await check('!player.walk');
 await step(.01);await check('player.walk&&!work&&joyPointer!==null');
 await step(.25);await check('s.harvested===1&&amt("pechay")===1');
 await shot('held');
 for(const [dir,x,y] of [[1,18,0],[0,0,18],[-1,-18,0],[2,0,-18]]){
  await touch('touchMove',{...center,x:center.x+x,y:center.y+y});
  // Chromium can coalesce pointermove. Wait for delivery before stepping the fixed clock.
  await p.waitForFunction(([x,y])=>joy.x*x+joy.y*y>5,[x,y],{polling:10,timeout:1500});
  await step(.06);await check('player.walk&&player.dir==='+dir+'&&s.carried==="pechay"');
 }
 await touch('touchCancel');
 await p.waitForFunction('joyPointer===null',null,{polling:10,timeout:1500});
 await step(.12);
 await check('!player.walk&&!joyPointer&&!gait.settle&&s.carried==="pechay"');
 await p.tap('#inventoryBtn');
 await check('getComputedStyle($("panelContent").parentElement).touchAction==="auto"');
 await p.getByRole('button',{name:/^Put away Pechay/}).tap();
 await check('!uiOpen&&!s.carried&&amt("pechay")===1');
 await p.evaluate('for(const k of Object.keys(items).filter(canCarry))if(!amt(k))add(k);save()');
 await p.tap('#inventoryBtn');
 await check('document.querySelectorAll("[data-carry]").length===18');
 await check(`Array.from(document.querySelectorAll("[data-carry]")).every(e=>e.scrollWidth<=e.clientWidth+1&&e.clientHeight>=44)`);
 await shot('bag');
 const bamboo=p.getByRole('button',{name:/^Carry Bamboo/});
 await bamboo.scrollIntoViewIfNeeded();await bamboo.tap();
 await check('!uiOpen&&s.carried==="bamboo"&&s.energy===97&&s.harvested===1');
 await p.reload();await step(.1);
 await check('s.carried==="bamboo"&&amt("bamboo")===1&&!work&&!player.walk');
 for(const event of ['blur','orientationchange','lostpointercapture']){
  await touch('touchStart',east);await step(.05);
  await check('player.walk&&s.carried==="bamboo"');
  await p.evaluate(type=>{
   if(type==='lostpointercapture')$('joystick').dispatchEvent(new PointerEvent(type,{pointerId:joyPointer}));
   else window.dispatchEvent(new Event(type));
  },event);
  await touch('touchCancel');await step(.12);
  await check('!joyPointer&&!player.walk&&!pressedAction&&s.carried==="bamboo"');
 }
 await p.keyboard.press('i');
 const fish=p.getByRole('button',{name:/^Carry Tilapia/});
 await fish.focus();await p.keyboard.press('Enter');
 await check('!uiOpen&&s.carried==="fish"&&document.activeElement===actionButton');
 await p.keyboard.down('ArrowRight');await step(.12);
 await check('player.walk&&player.dir===1&&s.carried==="fish"');
 await p.keyboard.up('ArrowRight');await step(.15);
 await check('!player.walk&&!gait.settle');
 await p.evaluate('sell()');await p.getByRole('button',{name:/Tilapia ×/}).tap();
 await check('!s.carried&&!amt("fish")&&amt("bamboo")===1&&s.coins===192');
 await p.context().close();
 console.log('PASS carry, two thumbs, direction, bag, keyboard, interruption, sale and reload',w,h);
}
async function cadence(b){
 const p=await phone(b,390,844,false);
 const stats=await p.evaluate(async()=>{
  const t=[];player.x=350;player.y=600;resize();
  for(const item of ['pechay','bamboo','fish']){
   pickUp(item);
   for(const key of ['d','s','a','w']){
    keys[key]=true;
    for(let i=0;i<30;i++)t.push(await new Promise(requestAnimationFrame));
    keys={};
   }
  }
  const dt=t.slice(1).map((v,i)=>v-t[i]).sort((a,b)=>a-b);
  return {frames:dt.length,median:dt[179],p95:dt[340]};
 });
 console.log('390x844 carrying on real animation clock',stats);
 await p.context().close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{
  if(out)await capture(b);
  for(const [w,h] of [[320,568],[390,844],[568,320],[667,375],[844,390],[768,1024]])await controls(b,w,h);
  await cadence(b);
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
