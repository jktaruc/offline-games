// Serve the repo root on localhost:8770. Optional argument is an evidence directory.
const {chromium}=require(process.env.PW_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const out=process.argv[2];
const url=(process.env.RONIN_URL||'http://127.0.0.1:8770')+'/roots-of-the-barrio/';
async function test(browser){
 const errors=[];
 const p=await browser.newPage({viewport:{width:1024,height:768},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 p.on('pageerror',e=>errors.push(e.stack));
 await p.addInitScript(()=>{delete Object.hasOwn;window.requestAnimationFrame=()=>0});
 await p.goto(url);
 await p.waitForFunction('navigator.serviceWorker.controller',null,{polling:40});
 const run=expr=>p.evaluate(expr);
 const check=async expr=>assert(await run(expr),expr);
 const step=n=>p.evaluate(n=>{for(let i=0;i<n;i++){elapsed+=1/60;update(1/60)}draw()},n);
 const shot=async name=>{if(out)await p.screenshot({path:out+'/'+name+'.png',scale:'css',animations:'disabled'})};
 const choose=name=>p.getByRole('button',{name}).tap({timeout:4000});
 const view=async(width,height)=>{await p.setViewportSize({width,height});await run('resize();updateHUD();update(0);draw()')};
 const scene=async(x,y,day,time)=>{await run(`closePanel();s=blank();s.day=${day};s.time=${time};s.weather=forecast(s.day);s.metLola=true;air.rain=s.weather==='rain'?1:0;player.x=${x};player.y=${y};resetLola();resetBank();selectTool('hand');resize();updateHUD();update(0);draw()`)};
 const loop=async(name,x,y,count,scale=4)=>{
  if(!out)return;
  fs.mkdirSync(out+'/'+name,{recursive:true});
  for(let i=0;i<count;i++){
   if(i)await step(4);
   const img=await p.evaluate(([x,y,scale])=>{
    const z=zoom,cam=camera;camera={x:x-320/scale,y:y-240/scale};zoom=scale;draw();
    const c=document.createElement('canvas');c.width=640;c.height=480;c.getContext('2d').drawImage(cvs,0,0);
    camera=cam;zoom=z;return c.toDataURL();
   },[x,y,scale]);
   fs.writeFileSync(out+'/'+name+'/'+String(i).padStart(3,'0')+'.png',Buffer.from(img.split(',')[1],'base64'));
  }
  await step(0);
 };
 await p.context().setOffline(true);
 await scene(397,521,4,525);
 await loop('drain',427,491,120);
 await p.tap('#actionBtn');await choose('Check the drainage');await choose('Cover the leaves');
 await check('$("drainNote").textContent.includes("roots")');
 await choose('Clear a channel');await step(72);await p.keyboard.press('Escape');await step(10);
 await check('!s.drain&&amt("seed_sitaw")===2');
 await p.tap('#actionBtn');await choose('Check the drainage');await choose('Clear a channel');
 await view(768,1024);await step(72);await shot('mika');
 await run('advanceResidents(.009)');
 await check('!s.drain&&s.trust.mika===1');await run('advanceResidents(.001)');
 await check('s.drain===4&&amt("seed_sitaw")===3&&s.trust.mika===2');
 await step(260);await choose('See the sitaw page');await shot('note');
 await check('fieldbook.index===1&&$("fieldTip").textContent.includes("channel")');
 await p.goto(url+'?v=homecoming');await step(1);
 await check('s.drain===4&&amt("seed_sitaw")===3&&!saveWarning&&lowEffects');
 await p.tap('#actionBtn');await check('!$("panelContent").textContent.includes("Check the drainage")');
 await p.tap('#closeBtn');await p.tap('#journalBtn');await shot('map');await p.tap('#closeBtn');
 console.log('PASS Mika drainage, cancelled stroke, contact at 1210ms, rotation, field note, map and offline reload');
 await view(1024,768);
 const days=await run(`(()=>{
  const samples=[];
  for(const day of [2,3,4]){
   s.day=day;s.weather=day===4?'rain':'sun';s.bridge=day!==2;
   s.time=420;s.metLola=true;resetBank();resetLola();resetVillage();
   const visits=[];
   for(const time of [450,525,570,700,850,930,1000,1092,1200]){
    s.time=time;
    for(let i=0;i<220;i++){
     advanceVillage(.1);
     for(const j of Object.values(journeys)){
      if(!passable(j.x,j.y))throw Error('collision '+time+' '+j.x+','+j.y);
     }
    }
    const stops=villagePlans()[1];
    for(const [id,[x,y]] of Object.entries(stops)){
     if(journeys[id]?.x!==x||journeys[id].y!==y)throw Error('missed stop '+id);
    }
    if(!npcs.every(n=>findPath(npcPosition(n))!==null)||Object.values(journeys).some(j=>j.name==='Waiting'||j.path.length))throw Error('route '+time);
    visits.push(time+' '+Object.keys(journeys).join(','));
   }
   samples.push({day,visits});
  }
  return samples;
 })()`);
 console.log(JSON.stringify(days));
 await scene(642,335,2,525);await run('s.time=570;save()');
 await step(60);await shot('on-route');await step(380);await loop('meeting',661,263,130);
 await check('meeting?.[0]==="jun"');await shot('delivery');
 await run('player.x=533;player.y=411;resize()');await step(3);
 await check('meeting?.[0]==="cora"');await shot('supplies');
 await run('s.time=850;player.x=364;player.y=372;resize()');await step(880);
 await check('meeting?.[0]==="bea"');await shot('stories');
 await run('save()');await p.reload();await step(2);
 await check('journeys.bea.x===400&&s.time===850');
 await p.tap('#journalBtn');await choose('Barangay notices');await shot('board');await choose(/Bea · Story/);await step(140);
 await check('gardenTarget()?.id==="bea"');
 await run('s.trust.bea=2');await p.tap('#actionBtn');await choose('What I saw');await choose('Ask Lola');
 await check('load().favours.bea===1&&s.trust.bea===5');
 await p.tap('#closeBtn');await p.tap('#actionBtn');
 await check('$("panelContent").textContent.includes("Half the class")');
 await p.tap('#closeBtn');
 await run('s.time=1210;shop()');await check('$("panelContent").textContent.includes("7 AM")');
 console.log('PASS eight residents, wet and dry schedules, three exchanges, travel, closed store and remembered favour');
 await run(`(()=>{
  for(const n of npcs)for(const k of [0,1]){
   s=blank();s.trust[n.id]=1;add('meal');add('bamboo');add('seed_sitaw');add('shell');
   talk(n);
   const click=t=>Array.from(document.querySelectorAll('.choice')).find(b=>b.textContent.includes(t)).click();
   click(favours[n.id][0]);
   const [label,,item]=favours[n.id][k+2],before=amt(item);
   click(label);
   if(load().favours?.[n.id]!==k||s.trust[n.id]!==4||item&&amt(item)!==before-1)throw Error(n.id);
   closePanel();gratitude=null;bulletin();
   const row=Array.from(document.querySelectorAll('.choice')).find(b=>b.textContent.startsWith(n.name+' · '));
   if(!row?.textContent.endsWith(' · Helped'))throw Error('Missing story outcome for '+n.id);
   closePanel();
  }
 })()`);
 console.log('PASS both outcomes for each of eight favours');
 await run('s=blank();s.day=17;s.weather="sun";bulletin()');
 await check('$("panelContent").textContent.includes("Tomorrow · Habagat · Rain")');
 await run('sleep()');
 await check('s.day===18&&s.weather==="rain"&&s.plots[0].watered');
 await run('s.day=28;s.weather="rain";sleep()');
 await check('s.day===29&&s.weather==="sun"&&$("date").textContent.includes("Amihan")');
 await scene(278,288,2,530);
 await run('s.coins=800;add("bamboo",12);add("shell");add("basket",2);add("kit");add("lamp");homestead()');
 for(const label of ['Three more','Bamboo porch','Banana plant','Hen & coop','Woven mat','Porch light','Collect Egg'])await choose(label);
 await check('s.plots.length===12&&plots.length===12&&s.coins===600&&amt("egg")===1');
 await p.tap('#closeBtn');await run('sleep();sleep();resize();update(0);draw();homestead()');
 await choose('Collect Banana');await check('amt("banana")===1&&s.day===4');
 await p.reload();await step(20);await shot('yard');
 await check('!saveWarning&&s.farm.light&&s.farm.hen&&plots.length===12');
 await run('add("kamatis",2);add("sitaw",2);add("fish");add("kalabasa");add("talong",2);recipeBook()');
 await shot('recipes');
 for(const [dish,name,prep,finish] of [['ginisa','Ginisang','Snap the','Sauté'],['pinakbet','Pinakbet','Cube the','Simmer'],['inihaw','Inihaw','Score the','Grill over'],['omelet','Tortang','Peel the','Dip in']]){
  await choose(name);await choose(prep);await choose(finish);
  await check('amt("'+dish+'")===1&&!uiOpen');
  await run('recipeBook()');
 }
 await run('orderCounter()');await choose('Serve Tortang');await shot('orders');
 await check('s.farm.order===s.day&&!amt("omelet")&&s.coins===692');
 await p.reload();await step(1);await check('s.cooked===4&&s.farm.order===4&&s.plots.length===12&&s.coins===692');
 await run('s.energy=0;s.coins=0;s.inv={};shop()');await choose('Neighbour’s seed tin');
 await check('amt("seed_pechay")===1');await run('home()');await choose('Rest for an hour');await check('s.energy===20');
 console.log('PASS garden expansion, hen, fruit, decor, all recipes, paid order, fallback and reload');
 await scene(592,678,7,800);
 await run('s.bridge=s.spirit=true;s.projects=1;s.donations=3;add("charm");add("bamboo",2);s.trust.cora=2;save();updateHUD();draw()');
 const openMap=async name=>{await p.tap('#journalBtn');await choose(name);await step(620)};
 const reopen=async()=>{await p.goto(url+'?v=festival');await step(2);await check('s.bridge&&s.spirit&&amt("charm")===1&&!saveWarning')};
 await shot('proposal');
 for(const [i,name] of ['Set posts','Weave with Cora','Join the crew'].entries()){
  await openMap(/^South market/);await choose(name);await step(5);await reopen();
  await check('stage("market")==='+(i+1));
  await shot('market-'+(i+1));
 }
 await check('s.projects===2&&pricesToday().fish===47&&!amt("bamboo")&&s.energy===87');
 await run('s.time=1000;save()');await step(820);
 await check('journeys.cora.name==="Market hour"&&!journeys.cora.path.length');await shot('trading');
 await openMap('Follow the river song');await choose(/Listen here/);await choose('Take the shell');await choose('Try again');
 await check('s.time===1080&&stage("echo")===0');
 for(const [i,label] of ['Listen to the current','Leave the flower','Shield the flame'].entries()){
  await choose(label);await check('load().bayan.echo==='+(i+1));
  if(i<2){
   await reopen();await openMap('Follow the river song');
  }
 }
 await choose('Stay and listen');await step(20);await shot('spring');await loop('springlight',933,501,75,3);
 await reopen();await check('stage("echo")===3&&stage("market")===3&&s.projects===2');
 await run('sleep();resize();update(0);draw()');
 await check('s.plots[2].growth===1&&s.day===8');
 console.log('PASS market construction, prices, route changes, mystery retry, three stops, spring watering and offline milestones');
 await openMap(/^South market/);await choose('Plan the fiesta');await choose('Help Lila');
 await check('stage("fiesta")===1&&s.bayan.dish==="meal"');
 await reopen();await openMap(/^South market/);await choose('Gather the neighbours');await choose('Raise the flags');
 await step(70);await shot('procession');
 await check('stage("fiesta")===2&&!seated()&&s.time===1080');
 await loop('gather',590,655,255,2);
 await step(1400);await check('seated()');await shot('fiesta');
 await openMap(/^South market/);await choose('Share the feast');await choose('Take your seat');
 await step(95);await check('feast.next.disabled&&stage("fiesta")===2');
 await p.tap('#closeBtn');await reopen();await check('seated()&&stage("fiesta")===2');
 await openMap(/^South market/);await choose('Share the feast');
 const trust=await run('s.trust.cora');
 const table=async(start,end)=>{
  if(!out)return step((end-start)*4);
  fs.mkdirSync(out+'/table',{recursive:true});
  for(let i=start;i<end;i++){
   await step(4);
   const frame=await run('$("feastView").toDataURL()');
   fs.writeFileSync(out+'/table/'+String(i).padStart(3,'0')+'.png',Buffer.from(frame.split(',')[1],'base64'));
  }
 };
 await table(0,18);await choose('Take your seat');await table(18,48);
 await choose('Light the last parol');await table(48,90);await shot('closing');
 await check('stage("fiesta")===3&&s.trust.cora==='+Math.min(10,trust+1));
 await choose('Keep living');await reopen();
 await run('home()');await choose('Our fiesta keepsake');await choose('Take your seat');await step(110);await choose('Light the last parol');
 await check('s.trust.cora==='+Math.min(10,trust+1)+'&&s.time===1090&&s.bayan.fiesta===3');
 console.log('PASS feast preparation, physical arrivals, interrupted ending, single reward, keepsake and continued play');
 assert.deepEqual(errors,[]);
 await p.context().close();
}
// Profile all eight routes starting together in rain, on a real rAF clock.
async function procession(browser){
 for(const [width,height] of [[768,1024],[1024,768],[1024,648]]){
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});
  await p.goto(url);await p.waitForFunction('elapsed>0');
  const data=await p.evaluate(async()=>{
   Object.assign(s,{metLola:true,day:8,weather:'rain',bridge:true,spirit:true,donations:3,time:1080});
   player.x=590;player.y=680;air.rain=1;resetBank();resetLola();resetVillage();resize();updateHUD();
   const frame=()=>new Promise(requestAnimationFrame);
   for(let i=0;i<30;i++)await frame();
   const original=findPath,routes=[],intervals=[];
   let maxWalking=0,prev=await frame();
   findPath=(...args)=>{
    const start=performance.now(),result=original(...args);
    routes.push(+(performance.now()-start).toFixed(1));return result;
   };
   s.bayan={market:3,echo:3,fiesta:2,dish:'meal'};planState=null;
   for(let i=0;i<360;i++){
    const now=await frame();
    intervals.push(now-prev);prev=now;
    maxWalking=Math.max(maxWalking,Object.values(journeys).filter(j=>j.path.length).length);
   }
   findPath=original;
   intervals.sort((a,b)=>a-b);
   return {lowEffects,maxWalking,routes,frames:[179,341,359].map(i=>+intervals[i].toFixed(1))};
  });
  console.log(browser.version(),width,height,JSON.stringify(data));
  assert(data.lowEffects&&data.maxWalking===8&&data.routes.length===8);
  await p.context().close();
 }
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{
  if(out==='--profile')await require('./tindahan.cjs').profile(b,561,402);
  else if(out==='--procession')await procession(b);
  else await test(b);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
