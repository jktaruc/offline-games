const fs=require('fs'),vm=require('vm'),assert=require('assert');
let writes=0;
const data=new Map(),buttons=[],el=new Map();
const canvasContext=new Proxy({createRadialGradient:()=>({addColorStop(){}}),measureText:t=>({width:t.length*4})},{get:(o,k)=>k in o?o[k]:(()=>{}),set:(o,k,v)=>{o[k]=v;return true}});
function element(id=''){return {id,style:{},dataset:{},textContent:'',innerHTML:'',classList:{add(){},remove(){},toggle(){}},append(b){buttons.push(b)},insertAdjacentHTML(){},setAttribute(){},addEventListener(){},focus(){},getContext(){return canvasContext},getBoundingClientRect(){return {left:0,top:0,width:390,height:844}},querySelector(){return {style:{}}}}}
const document={getElementById:id=>{if(!el.has(id))el.set(id,element(id));return el.get(id)},querySelectorAll:()=>[],createElement:()=>element(),addEventListener(){},hidden:false};
const context=vm.createContext({console,document,window:{addEventListener(){},RoninMobileInput:{bindPointers(){}}},navigator:{},location:{protocol:'https:'},localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>{writes++;data.set(k,v)}},performance:{now:()=>1000},requestAnimationFrame(){},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},Math,Date,Int32Array});
for(const script of ['art/barrio.js','art/frames.js','lane.js','garden.js','river.js','fisherman.js','fieldbook.js','parol.js','sightings.js','diwata.js','environment.js','seedporch.js','tindahan.js','lugaw.js','workshop.js','residents.js','kitchen.js','village.js','livelihood.js','bayanihan.js','game.js'])vm.runInContext(fs.readFileSync(require('path').join(__dirname,script),'utf8'),context);
const run=(src)=>vm.runInContext(src,context);
assert.equal(run('s.day'),1);
run('draw();update(.016)');
assert.ok(run('findPath(npcs[0])')!==null);
assert.equal(run('findPath(specials[2])'),null);
run('talk(npcs[0]);closePanel()');
assert.equal(run('s.metLola'),true);
run('player.x=256;player.y=385;doPlot(plots[0]);update(.6);doPlot(plots[1]);update(.6)');
assert.equal(run('s.harvested'),2);
assert.equal(run('amt("pechay")'),2);
run('player.x=285;doPlot(plots[2]);update(.6)');
assert.equal(run('s.plots[2].watered'),true);
run('bamboos.slice(0,3).forEach(b=>{player.x=b.x-20;player.y=b.y;interact(b);update(.6)})');
assert.equal(run('amt("bamboo")'),3);
run('talk(npcs[1])');
const repair=buttons.filter(b=>b.textContent.startsWith('Restore bridge')).at(-1);
assert.equal(repair.disabled,false);
run("s.energy=4");repair.onclick();
assert.equal(run("s.bridge"),false);assert.equal(run("amt('bamboo')"),3);
run("s.energy=65");repair.onclick();
assert.equal(run('s.bridge'),true);
assert(run('s.projects===1&&s.coins===90&&s.energy===60&&s.trust.nestor===3&&gratitude.bridge'));
run('advanceResidents(.28)');
assert(run('residentPose("nestor").pose==="thumb"'));
const once=run('JSON.stringify(s)');
repair.onclick();
assert.equal(run('JSON.stringify(s)'),once);
assert.ok(run('findPath(specials[2])')!==null,'bridge route passes');
run('player.x=920;player.y=344;s.time=1080;folklore()');
buttons.filter(b=>b.textContent.startsWith('Promise')).at(-1).onclick();
assert(run('!s.spirit&&!amt("charm")'));
run('advanceResidents(1);closePanel()');
assert.equal(run('s.spirit'),true);assert.equal(run('amt("charm")'),1);
run('player.x=734;player.y=488;interact(specials[1]);update(.94);draw();actNearby();update(.19);draw();update(.6)');
assert.equal(run('amt("fish")'),1);
run('cook()');
buttons.filter(b=>b.textContent==='Cook sinigang').at(-1).onclick();
assert.equal(run('amt("meal")'),1);
run('sleep()');
assert.equal(run('s.day'),2);assert.equal(run('s.energy'),100);
assert.equal(run('s.plots[2].growth'),1);
run('player.x=285;player.y=385;doPlot(plots[2]);update(.6);save();draw()');
assert.equal(run('amt("sitaw")'),1);
assert.equal(run('load().spirit'),true);
assert.equal(run('load().day'),2);
console.log('PASS: initial rendering, quest, harvest, watering, bamboo, blocked/repaired bridge navigation, folklore, fishing, cooking, sleep, day growth, save.');

const questSave=run("JSON.stringify(s)");
// The chore clock has no economy, route, save or crop side effects.
run('s=blank();gratitude=null;neighbours.nestor=neighbours.lola=neighbours.cora=0');
const untouched=run('JSON.stringify(s)'),beforeChores=writes;
for(const hz of [30,60,120]){
 run('neighbours.lola=neighbours.cora=0');
 for(const [ms,expected] of [
  [1200,'residentPose("cora").hand&&residentPose("cora").x===-14'],
  [2000,'residentPose("lola").pose==="tip"'],
  [2200,'branchPose(residentPose("lola").ms)===1'],
  [3100,'!residentPose("cora").hand&&residentPose("cora").x===-20'],
  [9200,'residentPose("cora").hand&&residentPose("cora").x===-20'],
  [11100,'!residentPose("cora").hand&&residentPose("cora").x===-14']
 ]){
  run('neighbours.lola=neighbours.cora=0;for(let i=0;i<'+(ms*hz/1000)+';i++)advanceResidents(1/'+hz+')');
  assert(run(expected),hz+' hz at '+ms+' ms');
 }
}
// A skipped interval must land on the current peg depth, never play
// both impacts at once. The boots and bench keep their native pivots.
for(const hz of [30,60,120]){
 for(const [ms,pose] of [[1800,'strike'],[2400,'drive'],[8000,'ready']]){
  run('neighbours.nestor=0;for(let i=0;i<'+(ms*hz/1000)+';i++)advanceResidents(1/'+hz+')');
  assert.equal(run('residentPose("nestor").pose'),pose);
 }
}
for(const [ms,pose,y,age] of [[1799,'down',-11,-1],[1800,'strike',-9,0],[2020,'follow',-9,220],
 [2399,'follow',-9,599],[2400,'drive',undefined,0],[4570,'pin',-11,undefined],[6200,'wipe_in',-11,3800]]){
 const sample=run('neighbours.nestor='+ms+';residentPose("nestor")');
 assert.equal(sample.pose,pose);assert.equal(sample.x===undefined?undefined:sample.y,y);assert.equal(sample.age,age);
}
run('neighbours.nestor=1799;advanceResidents(.601)');
assert(run('residentPose("nestor").pose==="drive"'));
run('s.weather="rain"');
assert(run('!residentPose("nestor").age&&residentPose("nestor").pose==="rest"&&residentPose("nestor").cloth'));
run('s.weather="sun";s.time=1140');
assert(run('residentPose("nestor").pose==="rest"&&npcPosition(npcs[1]).y===386'));
run('s.time=420');
run(`{
 const original=sprite;
 const seen=[];
 sprite=key=>{if(!FRAMES[key])throw Error(key);seen.push(key)};
 try{
  for(let t=0;t<=16000;t+=10){
   neighbours.lola=neighbours.cora=neighbours.nestor=t;
   seen.length=0;drawNeighbour(npcs[1]);
   const time=t%8000,impact=time>=1800&&time<2020||time>=2400&&time<2620;
   if(seen.filter(k=>k==='shaving').length!==(impact?2:0))throw Error('impact at '+t);
   if(seen.filter(k=>k==='dowel').length!==Number(time<2400||time>=4130))throw Error('pin at '+t);
   seen.length=0;drawNeighbour(npcs[0]);drawNeighbour(npcs[2]);
   if(seen.filter(k=>k==='sachet').length!==1)throw Error('packet count at '+t);
  }
  neighbours.lola=1999;seen.length=0;drawNeighbour(npcs[0]);
  if(seen.includes('bead'))throw Error('early pour');
  advanceResidents(.001);seen.length=0;drawNeighbour(npcs[0]);
  if(!seen.includes('bead'))throw Error('no pour');
  advanceResidents(.199);seen.length=0;drawNeighbour(npcs[0]);
  if(seen.includes('splash')||!seen.includes('sampaguita_0'))throw Error('early bounce');
  advanceResidents(.001);seen.length=0;drawNeighbour(npcs[0]);
  if(!seen.includes('splash')||!seen.includes('sampaguita_1'))throw Error('no contact');
  s.weather='rain';seen.length=0;drawNeighbour(npcs[0]);s.weather='sun';
  if(seen.includes('splash')||seen.includes('bead'))throw Error('watering in rain');
 }finally{sprite=original}
}`);
run('neighbours.cora=1199');
assert(!run('residentPose("cora").hand'));
run('advanceResidents(1.9)');
assert(run('residentPose("cora").hand'));
run('advanceResidents(.001)');
assert(run('!residentPose("cora").hand&&residentPose("cora").x===-20'));
assert.equal(run('JSON.stringify(s)'),untouched);
assert.equal(writes,beforeChores);
run('neighbours.lola=neighbours.cora=0');
run('neighbours.lola=neighbours.cora=1150;advanceResidents(0,100);advanceResidents(.05,1150)');
assert(run('residentPose("cora").hand&&branchPose(residentPose("lola").ms)===1'));
run('document.hidden=true;advanceResidents(.05,9000);document.hidden=false;advanceResidents(0,10000)');
assert(run('neighbours.lola===2200&&neighbours.cora===2200'));
run('neighbours.cora=2040;add("flower",2);talk(npcs[2]);advanceResidents(.3)');
assert(run('neighbours.cora===2040&&conversation.pose==="curl"&&s.time===428'));
const present=buttons.filter(b=>b.textContent.startsWith('Give ')).at(-1);
present.onclick();present.onclick();
assert(run('!uiOpen&&amt("flower")===1&&s.trust.cora===3&&s.time===433&&load().gifts.cora===1'));
run('advanceResidents(.16);draw()');
assert(run('residentPose("cora").pose==="bow"'));
run('advanceResidents(1.09);talk(npcs[2])');
present.onclick();
assert(run('!gratitude&&amt("flower")===1&&s.trust.cora===3&&s.time===433'));
run('closePanel();s=blank();player.x=495;player.y=319;selectTool("hand");s.time=1140;actNearby({...npcs[2],type:"npc"})');
assert(run('!uiOpen&&!s.trust.cora'));
console.log('PASS: two packet directions, drop, splash, rain, pause, gift replay, range and 30/60/120 Hz.');

const grove='stopWork();s=blank();player.x=86;player.y=356;selectTool("hand");';
const jetty='stopWork();s=blank();player.x=736;player.y=488;selectTool("rod");';
const cast='interact(specials[1]);';
run(jetty+cast+'update(.499)');
assert(run('!readyToReel() && !work.hit && s.time===420 && s.energy===100'));
run('actNearby();update(.001);draw()');
assert(run('readyToReel() && work.pos===0 && !uiOpen'));
assert(run('inZone(35)&&inZone(62)&&!inZone(34.999)&&!inZone(62.001)'));
run('update(5);stopWork();update(1)');
assert(run('!work && !s.fishCaught && s.time===420 && s.energy===100'));
// Check the exact cut and hook frames. Re-load both sides of each
// contact, including a miss. A delayed frame can cross the entire stroke.
for(const [fresh,start,ms,energy,time,result] of [
 [grove,'interact(bamboos[0]);',240,95,432,'s.gathered.bamboo0&&amt("bamboo")===1'],
 [jetty,cast+'update(.94);actNearby();',190,92,445,'s.fishCaught===1&&amt("fish")===1'],
 [jetty,cast+'update(.50);actNearby();',190,92,445,'!s.fishCaught&&!amt("fish")']
]){
 run(fresh);writes=0;
 run(start+'update('+(ms-1)+'/1000);draw()');
 assert(run('!work.hit&&s.energy===100&&s.time===420&&JSON.stringify(load())===JSON.stringify(s)'));
 assert.equal(writes,0);
 run('actNearby();update(.001);draw()');
 assert(run('work.hit&&'+result+'&&JSON.stringify(load())===JSON.stringify(s)'));
 assert.equal(run('s.energy'),energy);assert.equal(run('s.time'),time);
 run('actNearby();update(2);stopWork()');
 assert.equal(writes,1);
 const after=run('JSON.stringify(s)');
 for(const hz of [30,60,120]){
  run(fresh+start);writes=0;
  for(let n=1;n<=hz;n++){
   run('update(1/'+hz+')');
   assert.equal(writes,n*1000>=ms*hz?1:0);
  }
  assert.equal(run('JSON.stringify(s)'),after);
 }
 run(fresh+start+'update(.05,1000+'+(ms-1)+')');
 assert(run('!work.hit'));
 run('update(.05,2250);draw()');
 assert.equal(run('JSON.stringify(s)'),after);
 for(const invalid of ['stopWork()','player.y-=60','selectTool("hoe")','inventory();closePanel()','s.energy=0']){
  run(fresh+start+'advanceWork(.1);'+invalid+';update(1)');
  assert(run('!work&&s.time===420&&!amt("bamboo")&&!amt("fish")'));
 }
 for(const invalid of ['s.energy=4','player.y+=60','selectTool("water")']){
  run(fresh+invalid+';'+start+'update(1)');
  assert(run('!work&&s.time===420&&!amt("bamboo")&&!amt("fish")'));
 }
}
run(grove+'interact(bamboos[0]);s.gathered.bamboo0=true;update(.6)');
assert(run('!work&&s.time===420&&!amt("bamboo")'));
run(grove+'interact(bamboos[0]);update(.24);stopWork();s=load();interact(bamboos[0]);update(1)');
assert(run('!work&&s.time===432&&amt("bamboo")===1'));
run('sleep();player.x=86;player.y=356;interact(bamboos[0]);update(.24)');
assert(run('amt("bamboo")===2&&s.day===2'));
console.log('PASS: cut, splashdown, catch and miss boundaries, one save, invalidation, sleep, 30/60/120 Hz and delayed frames.');

// The pickup sets a reference in the same transaction as the item. At
// handoff or during a moving recovery the renderer cannot give another.
for(const [setup,action,ms,item,transfer] of [
 ['player.x=224;player.y=385;','doPlot(plots[0]);',215,'pechay',325],
 ['player.x=86;player.y=356;','interact(bamboos[0]);',240,'bamboo',325],
 ['player.x=736;player.y=488;','interact(specials[1]);update(.94);actNearby();',190,'fish',540]
]){
 const start='stopWork();resetGait();s=blank();pickUp("shell");'+setup+'selectTool("hand");'+action;
 run(start);writes=0;
 run('update('+(ms-1)+'/1000);draw()');
 assert.equal(run('s.carried'),'shell');assert.equal(writes,0);
 run('update(.001);draw()');
 assert.equal(run('s.carried'),item);assert.equal(run('load().carried'),item);
 assert.equal(run('transferTime(feedback)'),transfer);
 run('keys.d=true;update(.084);draw()');
 assert(!run('player.walk'));
 run('update(.002);draw()');
 assert(run('player.walk&&!work'));
 run('update('+(transfer-87)+'/1000);draw();update(.001);draw();update(.6);keys={};draw()');
 assert.equal(writes,1);assert.equal(run('amt(s.carried)'),1);
 run(start+'update(.10);stopWork();update(1)');
 assert(run('s.carried==="shell"&&!amt("'+item+'")'));
}
run('s=blank();player.x=392;player.y=401;selectTool("hand")');writes=0;
run('interact(forages[0]);interact(forages[0])');
assert.equal(writes,1);
assert(run('s.carried==="mango"&&amt("mango")===1&&s.energy===99&&s.time===425'));
run('add("mango");add("mango",-1)');
assert.equal(run('s.carried'),'mango');
run('add("mango",-1);save()');
assert(run('!s.carried&&!load().carried'));
assert(run('!migrate({...blank(),carried:"bamboo"}).carried&&!migrate({...blank(),carried:"seed_sitaw"}).carried'));
assert(run('!Object.hasOwn(migrate(blank()),"carried")'));
assert(run('Object.keys(items).filter(canCarry).length===18'));
for(const k of run('Object.keys(items).filter(canCarry)')){
 run('s=blank();pickUp("'+k+'");save();s=load()');
 assert.equal(run('s.carried'),k);
 run('sleep()');
 assert(run('!s.carried&&amt("'+k+'")===1'));
}
console.log('PASS: carry at contact, one write, moving transfer, forage, interruption, last item, 18 loads, sleep and compatible v1 saves.');

const startWalk='s=blank();stopWork();resetGait();player.x=350;player.y=600;keys={};joy={x:0,y:0};path=[];pulse=0;';
for(const hz of [30,60,120]){
 for(const [x,y,dir] of [[1,0,1],[-1,0,-1],[0,-1,2],[0,1,0],[.25,0,1],[.6,.8,0]]){
  run(startWalk+'joy={x:'+x+',y:'+y+'};for(let i=0;i<'+hz+';i++)update(1/'+hz+')');
  const distance=101*Math.hypot(x,y);
  assert(Math.abs(run('gait.distance')-(8+distance)%32)<1e-6);
  assert.equal(run('player.dir'),dir);
  assert(run('player.walk'));
  run('joy={x:0,y:0};update(.1)');
  assert(run('!player.walk&&!gait.settle&&gait.distance===8'));
 }
 run(startWalk+'path=[{x:377,y:600},{x:377,y:618},{x:477,y:618}];for(let i=0;i<'+hz+';i++)update(1/'+hz+')');
 assert(run('Math.abs(player.x-440)<1e-6&&player.y===618&&Math.abs(gait.distance-20)<1e-6'));
 run(startWalk+'player.x=22;keys.a=true;for(let i=0;i<'+hz*7+';i++)update(1/'+hz+')');
 assert(run('!player.walk&&player.x===22&&pulse===0&&s.time===420'));
 run(startWalk+'keys.d=true;for(let i=0;i<'+hz*6+';i++){if(player.x>550){keys.d=false;keys.a=true}if(player.x<300){keys.a=false;keys.d=true}update(1/'+hz+')}');
 assert.equal(run('s.time'),423);
}
run(startWalk+'joy={x:1,y:0};update(.03);inventory()');
assert(run('!player.walk&&!joyPointer&&!joy.x&&uiOpen'));
run('closePanel();resetGait()');
console.log('PASS: distance-driven stride, analog and diagonal speed, corners, collision, walking clock and idle at 30/60/120 Hz.');

// Each plot contact changes the whole save in one write. Compare simulated
// clocks and re-read the stored state on either side of the exact boundary.
for(const [id,tool,ms,energy,time,check] of [
 [0,'hand',215,97,432,'s.harvested===1 && amt("pechay")===1 && !s.plots[0].crop'],
 [2,'water',230,98,426,'s.plots[2].watered && s.plots[2].growth===0'],
 [6,'hoe',260,97,428,'s.plots[6].tilled && !s.plots[6].crop'],
 [3,'seed',245,98,428,'amt("seed_pechay")===3 && s.plots[3].crop==="pechay" && !s.plots[3].watered']
]){
 const fresh=`stopWork();s=blank();player.x=plots[${id}].x-16;player.y=plots[${id}].y;selectTool("${tool}");`;
 const begin=`doPlot(plots[${id}],${tool==="seed"?'"pechay"':"null"})`;
 run(fresh);writes=0;
 run(begin+';advanceWork('+(ms-1)+'/1000)');
 assert(run('!work.hit && s.energy===100 && s.time===420 && JSON.stringify(load())===JSON.stringify(s)'));
 assert.equal(writes,0);
 if(tool==='hoe')assert.equal(run('workPose(work)'),4);
 if(tool==='seed')assert.equal(run('workPose(work)'),3);
 run(begin+';advanceWork(.001)');
 assert.equal(writes,1);
 if(tool==='hoe')assert.equal(run('workPose(work)'),5);
 if(tool==='seed')assert.equal(run('workPose(work)'),4);
 assert(run('work.hit && '+check+' && JSON.stringify(load())===JSON.stringify(s)'));
 run(begin+';advanceWork(2);stopWork()');
 assert.equal(writes,1);
 const result=run('JSON.stringify(s)');
 assert.equal(run('s.energy'),energy);assert.equal(run('s.time'),time);
 for(const hz of [30,60,120]){
  run(fresh+begin);writes=0;
  for(let n=1;n<=hz;n++){
   run('update(1/'+hz+')');
   assert.equal(writes,n*1000>=ms*hz?1:0);
  }
  assert.equal(run('JSON.stringify(s)'),result);
 }
 run(fresh+begin+';update(.05,1000+'+(ms-1)+')');
 assert(run('!work.hit'));
 run('update(.05,1730)');
 assert.equal(run('JSON.stringify(s)'),result);
 for(const change of ['stopWork()','player.x+=70','selectTool("rod")','inventory();closePanel()',
  's.plots['+id+'].crop="sili"','s.energy=0']){
  run(fresh+begin+';advanceWork(.1);'+change+';advanceWork(1)');
  assert(run('!work && s.time===420 && !amt("pechay") && !s.plots[2].watered'));
 }
 run(fresh+'s.energy=1;'+begin);
 assert(run('!work && s.energy===1'));
 run(fresh+'player.x-=13;'+begin);
 assert(run('!work && s.energy===100'));
 run(fresh+'selectTool("rod");'+begin);
 assert(run('!work && !uiOpen && s.energy===100'));
}
// Normal seed selection, no seeds, last seed, replayed choice, cancellation
// and weather. A stale choice cannot replace a crop or charge an empty bag.
const openSeeds='stopWork();s=blank();player.x=255;player.y=417;selectTool("seed");doPlot(plots[3])';
const choose=name=>buttons.filter(b=>b.textContent.startsWith(name)).at(-1).onclick();
run(openSeeds);
choose('Cancel');
assert(run('!work&&!uiOpen&&s.energy===100&&amt("seed_pechay")===4'));
run('s.inv={};doPlot(plots[3])');
assert(run('uiOpen&&!work&&s.energy===100'));
choose('Cancel');
run(openSeeds);
run('s.plots[3].crop="sitaw"');
choose('Pechay');
assert(run('!work&&s.plots[3].crop==="sitaw"&&amt("seed_pechay")===4'));
run(openSeeds);choose('Pechay');
run('s.inv.seed_pechay=0;update(.4)');
assert(run('!work&&!s.plots[3].crop&&s.energy===100&&s.time===420'));
for(const id of run('Object.keys(crops)')){
 run('stopWork();s=blank();player.x=255;player.y=417;s.inv={seed_'+id+':1};s.weather="rain";selectTool("hand");doPlot(plots[3])');
 const name=run('crops.'+id+'.name');
 choose(name);choose(name);
 assert(run('work.seed==="'+id+'" && amt("seed_'+id+'")===1'));
 run('update(.245);stopWork();s=load()');
 assert(run('s.plots[3].crop==="'+id+'" && s.plots[3].watered && !s.plots[3].growth && !amt("seed_'+id+'") && s.energy===98'));
 run('sleep()');
 assert(run('s.plots[3].growth===1'));
}
run('s=blank();player.x=264;player.y=449;selectTool("hoe");doPlot(plots[6]);update(.6);selectTool("seed")');
assert(run('gardenTarget()===plots[6] && !s.plots[7].tilled'));
console.log('PASS: all six last seeds, cancellation, stale choice, rain, sleep and plot focus across tool changes.');
run('s='+questSave+';player.x=s.x;player.y=s.y;selectTool(s.tool)');
console.log('PASS: four garden contact boundaries, one write, retries, invalidation, low energy, 30/60/120 Hz and delayed frames.');

// Simulate a pre-bench save. Do not relocate the player during migration.
run('s=blank();player.x=608;player.y=384;save();s=load();keys.w=true');
assert(run('s.x===608&&s.y===384&&!passable(608,384)'));
run('for(let i=0;i<10;i++)moveFarmer(.02);keys={};');
assert(run('player.y<378 && passable(player.x,player.y)'));
run('keys.s=true;for(let i=0;i<20;i++)moveFarmer(.02);keys={};');
assert(run('player.y<381 && player.y>=378'));
run('moveTo({x:608,y:410},null);for(let i=0;i<80;i++){moveFarmer(.02);if(onBench(player.x,player.y))throw Error("Crossed bench")}');
assert(run('!path.length&&player.y===408'));
run('s=blank();add("bamboo",6);s.harvested=2;talk(npcs[1])');
const complete=buttons.filter(b=>b.textContent.startsWith('Restore bridge')).at(-1);
complete.onclick();
run('talk(npcs[1])');
const settled=run('JSON.stringify(s)');
complete.onclick();
assert.equal(run('JSON.stringify(s)'),settled);
assert(run('s.projects===1&&s.coins===90&&s.energy===95&&amt("bamboo")===3&&s.trust.nestor===3&&load().bridge'));
console.log('PASS: mallet contacts, peg seating, no hammering in rain or at night, old save exit, bench collision, single project payment and reward.');

// Sampling a busy carinderia never grants a meal. The same poses are
// addressable in the close-up, including the falling broth and the hot bowl.
const stockPot='closePanel();s=blank();s.energy=40;add("fish");add("pechay");s.carried="fish";';
run(stockPot+'neighbours.lila=0;gratitude=null');
const uncooked=run('JSON.stringify(s)');
const kitchenWrites=writes;
run(`for(let i=0;i<8000;i+=10){
 const a=lilaPose(i);
 lilaParts(a,key=>{if(!FRAMES[key])throw Error('Missing '+key)});
}
advanceResidents(8)`);
assert.equal(run('JSON.stringify(s)'),uncooked);
assert.equal(writes,kitchenWrites);
assert(run('residentPose("lila").pose==="stir0"&&lilaPose(3399).pose==="tip"&&lilaPose(3400).pose==="pour"'));
const order=stockPot+'cook(true);kitchen.cook.onclick();';
const served='amt("meal")===1&&!amt("fish")&&!amt("pechay")&&!s.carried&&s.cooked===1&&s.time===445&&s.energy===36';
for(const hz of [30,60,120]){
 run(order+'kitchen.cook.onclick()');
 const before=writes;
 run('for(let i=1;i<'+hz+';i++)advanceResidents(1/'+hz+')');
 assert.equal(run('JSON.stringify(s)'),uncooked);
 assert.equal(writes,before);
 run('advanceResidents(1/'+hz+')');
 assert(run('kitchen.pose==="pour"&&kitchen.order.served&&'+served));
 run('kitchen.cook.onclick();advanceResidents(2);closePanel();s=load()');
 assert(run(served));
 assert.equal(writes,before+1);
}
run(order+'advanceResidents(.999);const abandoned=kitchen.cook;closePanel();abandoned.onclick();advanceResidents(3)');
assert.equal(run('JSON.stringify(s)'),uncooked);
run(order+'advanceResidents(.99);document.hidden=true;advanceResidents(60);document.hidden=false;advanceResidents(.009)');
assert(run('kitchen.pose==="tip"&&!s.cooked'));
run('advanceResidents(.001);closePanel();s=load()');
assert(run(served));
// Only visible time following the click counts, even after a very long frame.
run(order+'lastChoreFrame=100;advanceResidents(.05,1999)');
assert(run('kitchen.order.ms===999&&!amt("meal")'));
run('advanceResidents(.001,2000);advanceResidents(0)');
assert(run(served));
run(order+'s.energy=3;advanceResidents(1)');
assert(run('!kitchen.order&&kitchen.cook.disabled&&!amt("meal")&&amt("fish")===1&&amt("pechay")===1&&s.time===420'));
run(order+'add("pechay",-1);advanceResidents(1)');
assert(run('!kitchen.order&&!amt("meal")&&amt("fish")===1&&s.time===420'));
run(order+'advanceResidents(.5);sleep();advanceResidents(5)');
assert(run('s.day===2&&!amt("meal")&&amt("fish")===1&&amt("pechay")===1'));
run(order+'add("fish");add("pechay");advanceResidents(1);kitchen.cook.onclick();advanceResidents(10)');
assert(run('!kitchen.order&&amt("meal")===1&&amt("fish")===1&&amt("pechay")===1&&s.time===445'));
run('kitchen.cook.onclick();advanceResidents(3);kitchen.eat.onclick();kitchen.eat.onclick();kitchen.eat.onclick();closePanel();s=load()');
assert(run('s.cooked===2&&s.time===480&&s.energy===100&&!amt("meal")&&!amt("fish")&&!amt("pechay")'));
run('player.x=707;player.y=286;save();s=load();keys.s=true');
assert(run('!passable(s.x,s.y)'));
run('for(let i=0;i<8;i++)moveFarmer(.02);keys={};');
assert(run('player.y>289&&passable(player.x,player.y)'));
run('keys.w=true;for(let i=0;i<12;i++)moveFarmer(.02);keys={};');
assert(run('player.y>289&&player.y<292'));
console.log('PASS: Lila ambient loop, one save at pour, 30/60/120 Hz, dropped and hidden frames, cancellation, revalidation, eating, stove and old save exit.');

// Jun's line is independent of the player, even when a slow frame spans
// a cast, hook and handoff. Exercise every boundary at three frame rates.
run(startWalk+'gratitude=null;player.x=696;player.y=464;neighbours.jun=0;selectTool("hand")');
const upstreamSave=run('JSON.stringify(s)'),upstreamWrites=writes;
assert(run('Object.keys(JUN_HANDS).every(p=>FRAMES["jun_"+p])'));
for(const hz of [30,60,120]){
 for(const [ms,prior,next] of [[1200,'cast','wait'],[3000,'wait','bite'],[3400,'bite','flight'],
  [4000,'flight','held'],[5600,'held','drop'],[5800,'drop','basket'],[8000,'basket','cast']]){
  run('neighbours.jun=0;for(let i=1;i<'+(ms*hz/1000)+';i++)advanceResidents(1/'+hz+')');
  assert.equal(run('residentPose("jun").stage'),prior);
  run('advanceResidents(1/'+hz+')');
  assert.equal(run('residentPose("jun").stage'),next);
  run('neighbours.jun=0;advanceResidents('+(ms-1)/1000+')');
  assert.equal(run('residentPose("jun").stage'),prior);
  run('advanceResidents(.001);draw()');
  assert.equal(run('residentPose("jun").stage'),next);
 }
}
assert(run('junLine(junPose(1200))[0]===74 && junLine(junPose(1200))[1]===-8 && inRiver(794,451)'));
assert(run('junLine(junPose(3400))[0]===74 && junLine(junPose(3400))[1]===-8'));
assert(run('junLine(junPose(4000))===JUN_HANDS.take[1] && junLine(junPose(4600))===JUN_HANDS.proud[1]'));
assert(run('junLine(junPose(5799))[1]>-4 && junPose(5800).stage==="basket"'));
run('neighbours.jun=0;advanceResidents(51.999);document.hidden=true;advanceResidents(8.5);document.hidden=false');
assert(run('residentPose("jun").stage==="flight"'));
run('advanceResidents(.001)');
assert(run('residentPose("jun").stage==="held"'));
assert.equal(run('JSON.stringify(s)'),upstreamSave);
assert.equal(writes,upstreamWrites);
run('actNearby();advanceResidents(5)');
assert(run('conversation.id==="jun" && neighbours.jun===4000 && s.trust.jun===1'));
const joinJun=buttons.filter(b=>b.textContent==='Fish beside Jun').at(-1);
joinJun.onclick();joinJun.onclick();
run('for(let i=0;i<60;i++)update(1/60)');
assert(run('!path.length&&!work&&!uiOpen&&selected==="rod"&&gardenTarget().id==="fish"&&s.time===428&&s.energy===100'));
run('neighbours.jun=3060;actNearby();update(.94)');
assert(run('readyToReel()&&inZone(work.pos)&&residentPose("jun").stage==="held"&&!amt("fish")'));
const beforeReel=writes;
run('actNearby();update(.189)');
assert(run('!amt("fish")&&s.time===428'));
run('update(.001);advanceResidents(40)');
assert.equal(writes,beforeReel+1);
assert(run('s.energy===92&&s.time===453&&s.fishCaught===1&&load().inv.fish===1&&s.carried==="fish"'));
run('stopWork();s.time=1140;draw()');
assert(run('residentPose("jun").stage==="rest"&&npcPosition(npcs[4]).x===720&&npcPosition(npcs[4]).y===459'));
run('player.x=740;player.y=459;save();s=load();keys.s=true');
assert(run('!passable(s.x,s.y)'));
run('for(let i=0;i<8;i++)moveFarmer(.02);keys={};');
assert(run('player.y>461&&passable(player.x,player.y)'));
run('keys.w=true;for(let i=0;i<12;i++)moveFarmer(.02);keys={};');
assert(run('player.y>461&&player.y<464'));
console.log('PASS: Jun casting, bite, hook, hand, basket, 30/60/120 Hz, hidden and slow frames, jetty, independent reel, evening and v1 basket exit.');

// The same clock drives the eyes, paper, pencil marks and the live leaf.
run(startWalk+'gratitude=null;player.x=400;player.y=520;neighbours.mika=0;selectTool("hand")');
const studySave=run('JSON.stringify(s)'),studyWrites=writes;
assert(run('studyBeats.concat(bookRest,greeting.mika,thanks.mika).every(([,pose])=>FRAMES["mika_"+pose])'));
assert(run('pages.length===Object.keys(crops).length&&pages.every(id=>crops[id]&&FRAMES["crop_"+id])'));
for(const hz of [30,60,120]){
 for(const [ms,prior,next] of [[800,'fan','left'],[2100,'hook','turn1'],[2400,'turn3','turn4'],
  [2600,'turn5','smooth'],[3400,'reach','touch'],[4500,'aim','ink1'],[5000,'next','ink6'],[7200,'shut','peek']]){
  run('neighbours.mika=0;for(let i=1;i<'+ms*hz/1000+';i++)advanceResidents(1/'+hz+')');
  assert.equal(run('residentPose("mika").pose'),prior);
  run('advanceResidents(1/'+hz+')');
  assert.equal(run('residentPose("mika").pose'),next);
  run('neighbours.mika=0;advanceResidents('+(ms-1)/1000+')');
  assert.equal(run('residentPose("mika").pose'),prior);
  run('advanceResidents(.001);draw()');
  assert.equal(run('residentPose("mika").pose'),next);
 }
}
assert(run('mikaPose(3399).leaf===0&&mikaPose(3400).leaf===1&&mikaPose(3650).leaf===2&&mikaPose(3780).leaf===0'));
run('neighbours.mika=0;advanceResidents(51.4);document.hidden=true;advanceResidents(7);document.hidden=false');
assert(run('residentPose("mika").pose==="touch"&&residentPose("mika").leaf===1'));
run('s.weather="rain"');
assert(run('residentPose("mika").pose==="hold"&&!residentPose("mika").leaf'));
run('s.weather="sun";s.time=1140');
assert(run('residentPose("mika").pose==="hold"&&!residentPose("mika").leaf'));
run('s.time=420;advanceResidents(4.6)');
assert(run('residentPose("mika").pose==="hold"'));
assert.equal(run('JSON.stringify(s)'),studySave);
assert.equal(writes,studyWrites);
run('actNearby();advanceResidents(.2);readFieldbook()');
assert(run('fieldbook.index===0&&s.trust.mika===1&&s.time===428&&$("fieldBed").textContent.includes("Ready to pick")'));
const nextPage=buttons.filter(b=>b.textContent==='Next ›').at(-1),prevPage=buttons.filter(b=>b.textContent==='‹ Previous').at(-1);
const notebook=run('fieldbook'),bookWrites=writes;
for(const hz of [30,60,120]){
 nextPage.onclick();nextPage.onclick();prevPage.onclick();notebook.walk.onclick();
 run('for(let i=1;i<'+hz/5+';i++)advanceResidents(1/'+hz+')');
 assert(run('fieldbook.index===0&&fieldbook.walk.disabled&&fieldbook.pose==="turn3"'));
 run('advanceResidents(1/'+hz+')');
 assert(run('fieldbook.index===1&&fieldbook.pose==="turn4"&&$("fieldBed").textContent.includes("Water before bed")'));
 run('advanceResidents(.149)');
 assert(notebook.turn&&notebook.walk.disabled);
 run('advanceResidents(.001)');
 assert(!notebook.turn&&!notebook.walk.disabled);
 prevPage.onclick();run('advanceResidents(.5)');
 assert.equal(notebook.index,0);
}
prevPage.onclick();run('advanceResidents(1)');
assert.equal(notebook.index,5);
for(let i=0;i<2;i++){nextPage.onclick();run('advanceResidents(2)')}
assert(run('fieldbook.index===1&&s.time===428&&s.energy===100&&neighbours.mika===0'));
assert.equal(writes,bookWrites);
notebook.walk.onclick();nextPage.onclick();notebook.walk.onclick();
run('for(let i=0;i<180;i++)update(1/60)');
assert(run('!fieldbook&&!path.length&&!work&&gardenTarget()?.index===2&&!s.plots[2].watered&&s.energy===100&&s.time===428'));
run('actNearby();update(.229)');
assert(run('!s.plots[2].watered&&s.energy===100'));
run('update(.001);update(1)');
assert(run('load().plots[2].watered&&s.energy===98&&s.time===434&&load().trust.mika===1'));
run('player.x=444;player.y=513;save();s=load();keys.s=true');
assert(run('!passable(s.x,s.y)'));
run('for(let i=0;i<8;i++)moveFarmer(.02);keys={};');
assert(run('player.y>515&&passable(player.x,player.y)'));
run('keys.w=true;for(let i=0;i<12;i++)moveFarmer(.02);keys={};');
assert(run('player.y>515&&player.y<518'));
// Each bed can be the only match, or compete with another wet or ripe bed.
for(let index=0;index<9;index++){
 run(startWalk+'player.x=400;player.y=520;selectTool("hoe");s.plots[2].crop=null;'+
     's.plots['+index+']={crop:"sitaw",growth:0,watered:false,tilled:true};actNearby();readFieldbook()');
 buttons.filter(b=>b.textContent==='Next ›').at(-1).onclick();
 run('advanceResidents(.35);fieldbook.walk.onclick();for(let i=0;i<240;i++)update(1/60)');
 assert.equal(run('gardenTarget()?.index'),index);
 assert(run('!path.length&&!work&&selected==="hoe"&&!s.plots['+index+'].watered&&s.energy===100&&s.time===428'));
}
run('s.plots[0]={...s.plots[8],watered:true}');
assert.equal(run('fieldPlot("sitaw").index'),8);
run('s.plots[0].growth=1');
assert.equal(run('fieldPlot("sitaw").index'),0);
console.log('PASS: Mika reading, page, leaf and pencil contacts at 30/60/120 Hz, weather, delayed frames, repeated taps, walk and water, v1 pot exit.');

// The star and both hands move together. Making a sample costs no bamboo.
const atHall=startWalk+'gratitude=null;player.x=536;player.y=560;neighbours.tomas=0;selectTool("hand");';
run(atHall);
assert(run('parolBeats.concat(parolRest,knotBeats,lastKnot,greeting.tomas,thanks.tomas).every(([,k])=>FRAMES["tomas_"+k])'));
assert(run('Object.values(PAROL_GRIPS).every(([x,y])=>x>=25&&x<=27&&y>=-31&&y<=-20)'));
const hallState=run('JSON.stringify(s)'),hallWrites=writes;
for(const hz of [30,60,120]){
 for(const [ms,before,after] of [[1500,'loop','knot'],[3400,'brace','raise'],[3800,'high','light'],
   [4960,'tilt','show'],[6000,'raise','rest'],[6710,'release','admire']]){
  run('neighbours.tomas=0;advanceResidents('+(ms-1)/1000+')');
  assert.equal(run('residentPose("tomas").pose'),before);
  run('advanceResidents(.001);draw()');
  assert.equal(run('residentPose("tomas").pose'),after);
  if(ms*hz%1000===0){
   run('neighbours.tomas=0;for(let i=1;i<'+ms*hz/1000+';i++)advanceResidents(1/'+hz+')');
   assert.equal(run('residentPose("tomas").pose'),before);
   run('advanceResidents(1/'+hz+')');
   assert.equal(run('residentPose("tomas").pose'),after);
  }
 }
}
run('neighbours.tomas=0;advanceResidents(43.8);document.hidden=true;advanceResidents(10);document.hidden=false');
assert(run('residentPose("tomas").pose==="light"'));
run('s.weather="rain"');
assert(run('residentPose("tomas").pose==="admire"'));
run('s.weather="sun";s.time=1140;draw()');
assert(run('residentPose("tomas").pose==="admire"&&npcPosition(npcs[6]).y===551'));
run('s.time=420');
assert.equal(run('JSON.stringify(s)'),hallState);
assert.equal(writes,hallWrites);
run('actNearby();advanceResidents(.2);community();advanceResidents(3)');
assert(run('s.trust.tomas===1&&s.time===428&&neighbours.tomas===3800&&porch.give.disabled&&!porch.walk.hidden'));
run('porch.walk.onclick();for(let i=0;i<150;i++)update(1/60)');
assert(run('!uiOpen&&!work&&!amt("bamboo")&&gardenTarget().type==="bamboo"'));
run('actNearby();update(.8)');
assert(run('amt("bamboo")===1&&s.carried==="bamboo"'));
run('community();porch.give.onclick();advanceResidents(.799)');
const staleParol=run('porch.give');
assert(run('porch.pose==="loop"&&!s.donations&&amt("bamboo")===1'));
run('closePanel();advanceResidents(5);community()');
staleParol.onclick();
assert(run('!porch.job&&!s.donations&&amt("bamboo")===1'));
run('porch.give.onclick();advanceResidents(.799);add("bamboo",-1);advanceResidents(.001)');
assert(run('!porch.job&&!s.donations&&!s.projects&&s.time===440'));
run('closePanel()');
for(const hz of [30,60,120]){
 run(atHall+'s.bridge=true;s.projects=1;add("bamboo",3);s.carried="bamboo";save()');
 for(let stage=0;stage<3;stage++){
  run('community();porch.give.onclick();porch.give.onclick();document.hidden=true;advanceResidents(4);document.hidden=false');
  const before=writes;
  run('for(let i=1;i<'+hz*.8+';i++)advanceResidents(1/'+hz+')');
  assert(run('porch.pose==="loop"&&!porch.job.tied&&porch.give.disabled'));
  assert.equal(run('s.donations'),stage);
  assert.equal(writes,before);
  run('advanceResidents(1/'+hz+');porch.give.onclick();draw()');
  assert(run('porch.pose==="knot"&&porch.job.tied'));
  assert.equal(run('porch.frame'),stage+1);
  assert.equal(run('load().donations'),stage+1);
  assert.equal(run('amt("bamboo")'),2-stage);
  assert.equal(run('load().projects'),stage===2?2:1);
  assert.equal(run('load().time'),430+stage*10);
  assert.equal(writes,before+1);
  if(stage===2){
   run('advanceResidents(1.23)');
   assert(run('porch.pose==="light"&&porch.frame===4&&!s.carried'));
  }
  run('closePanel();s=load();advanceResidents(15)');
  assert.equal(writes,before+1);
 }
 run('s.time=1080;community();porch.give.onclick();advanceResidents(2);draw()');
 assert(run('porch.frame===4&&porch.give.disabled&&!porch.job&&s.projects===2&&s.donations===3&&s.energy===100&&s.coins===150'));
 run('closePanel()');
}
run(atHall+'add("bamboo",3);community();porch.give.onclick()');
const lateKnot=writes;
run('advanceResidents(28);draw()');
assert.equal(writes,lateKnot+1);
assert(run('!porch.job&&s.donations===1&&amt("bamboo")===2&&!s.projects&&s.time===430'));
run('closePanel();player.x=582;player.y=551;save();s=load();keys.s=true');
assert(run('!passable(s.x,s.y)'));
run('for(let i=0;i<8;i++)moveFarmer(.02);keys={};');
assert(run('player.y>553&&passable(player.x,player.y)'));
run('keys.w=true;for(let i=0;i<12;i++)moveFarmer(.02);keys={};');
assert(run('player.y>553&&player.y<556'));
console.log('PASS: Tomas knot, lift, return, 30/60/120 Hz, weather, porch close, late frame, depleted stock, three donations and one milestone, reload, map and v1 exit.');
// A resident's sighting has no effect outside the optional activity.
const atSchool='closePanel();'+startWalk+'gratitude=null;player.x=672;player.y=584;neighbours.bea=0;selectTool("hand");';
run(atSchool);
assert(run('npcs.every(n=>owns(neighbours,n.id))&&beaBeats.concat(beaRest,greeting.bea,thanks.bea,response).every(([,k])=>FRAMES["bea_"+k])'));
for(const hz of [30,60,120]){
 run(atSchool);
 for(const [time,before,after] of [[1500,'dip','fetch'],[2000,'slide','open'],[2500,'aim','low'],[3300,'rise','focus'],[6300,'reach','point']]){
  run('neighbours.bea=0;for(let i=1;i<'+time*hz/1000+';i++)advanceResidents(1/'+hz+')');
  assert.equal(run('residentPose("bea").pose'),before);
  run('advanceResidents(1/'+hz+');draw()');
  assert.equal(run('residentPose("bea").pose'),after);
 }
 run(atSchool+'advanceResidents(35.4);talk(npcs[7]);openSight();sighting.choices[0].onclick();advanceResidents(1.4)');
 assert(run('!sighting.job&&!s.beaLight&&s.trust.bea===1&&sighting.walk.hidden'));
 run('sighting.choices[1].onclick();sighting.choices[2].onclick();for(let i=1;i<'+hz*.6+';i++)advanceResidents(1/'+hz+')');
 assert(run('!s.beaLight&&!sighting.job.hit&&sighting.job.index===1&&s.trust.bea===1'));
 const before=writes;
 run('document.hidden=true;advanceResidents(30);document.hidden=false;advanceResidents(1/'+hz+');sighting.choices[1].onclick();advanceResidents(22)');
 assert.equal(writes,before+1);
 assert(run('sighting.solved&&!sighting.walk.hidden&&!s.bridge&&!s.spirit&&s.beaLight&&s.time===428&&s.energy===100&&s.trust.bea===2&&load().beaLight'));
 run('closePanel();s=load();openSight();sighting.choices[1].onclick();advanceResidents(1)');
 assert(run('sighting.solved&&!sighting.job&&s.trust.bea===2&&findPath(specials[2])===null'));
}
run(atSchool+'advanceResidents(35.4)');
assert(run('residentPose("bea").pose==="focus"&&residentHit(npcs[7],715,537)&&!s.beaLight&&s.time===420'));
run('s.weather="rain";openSight();sighting.choices[1].onclick();lastChoreFrame=200;advanceResidents(.05,1599)');
assert(run('residentPose("bea").pose==="idle"&&!s.beaLight&&sighting.job.ms===599'));
const staleLight=run('sighting.choices[1].onclick');
run('closePanel();openSight()');staleLight();run('advanceResidents(9)');
assert(run('!sighting.job&&!s.beaLight&&!s.trust.bea'));
run('s.trust.bea=10;sighting.choices[1].onclick();advanceResidents(13)');
assert(run('sighting.solved&&s.trust.bea===10&&!s.bridge&&!s.spirit'));
run(atSchool+'s.spirit=s.bridge=true;openSight();sighting.choices[1].onclick();advanceResidents(2)');
assert(run('sighting.solved&&!s.beaLight&&!s.trust.bea&&s.spirit&&s.bridge'));
assert(run('migrate({...s,beaLight:"true"})===null&&migrate({...s,beaLight:false}).beaLight===false'));
console.log('PASS: Bea scope, interrupted focus, retry, single write, 30/60/120 Hz, hidden, capped trust, v1, bridge and spirit gates.');
// Guardian transactions are local to the current visit. Closing or
// replacing the dialog invalidates both a held button and a pending gift.
const atBalete='closePanel();'+startWalk+'player.x=920;player.y=344;s.bridge=true;s.energy=45;s.time=1080;gratitude=null;';
run(atBalete+'s.bridge=false;folklore()');
assert(run('!uiOpen&&!vigil'));
run('s.bridge=true;player.x=819;folklore()');
assert(run('!uiOpen&&!vigil'));
run(atBalete+'s.time=1079;folklore()');
assert(run('uiOpen&&!vigil&&!s.spirit'));
buttons.filter(b=>b.textContent==='Wait here until dusk').at(-1).onclick();
assert(run('!uiOpen&&s.time===1080&&!s.spirit'));
assert(run('awakening.concat(listening,blessing,receiving).every(([,key])=>FRAMES["diwata_"+key])'));
for(const offering of [false,true]){
 const setup=atBalete+(offering?'s.spirit=true;add("charm");add("flower");s.carried="flower";':'')+'folklore();';
 run(setup+'vigil.action.onclick({detail:1})');
 assert(run('!vigil.job'));
 const old=run('vigil.action.onclick');
 run('vigil.action.onclick();lastChoreFrame=500;advanceResidents(.05,1999)');
 assert(run('vigil.job.ms===999&&!vigil.job.hit&&s.time===1080&&s.energy===45'));
 run('closePanel();folklore()');old();run('advanceResidents(5)');
 assert(run('!vigil.job&&s.energy===45&&s.time===1080'));
 for(const hz of [30,60,120]){
  run(setup+'advanceResidents(2);vigil.action.onclick();vigil.action.onclick()');
  const before=writes;
  run('for(let i=1;i<'+hz+';i++)advanceResidents(1/'+hz+');document.hidden=true;advanceResidents(12);document.hidden=false');
  assert(run('!vigil.job.hit&&s.time===1080&&s.coins===150&&s.energy===45'));
  assert.equal(run('amt("flower")'),Number(offering));
  assert.equal(run('amt("charm")'),Number(offering));
  assert.equal(writes,before);
  run('advanceResidents(1/'+hz+');vigil.action.onclick();draw()');
  assert(run('vigil.job.hit&&s.spirit&&s.time===1095&&amt("charm")===1&&!amt("flower")&&!s.carried'));
  assert.equal(run('s.energy'),offering?65:75);
  assert.equal(run('s.coins'),offering?150:230);
  run('advanceResidents(10);vigil.action.onclick();closePanel();s=load();folklore();vigil.action.onclick();advanceResidents(2)');
  assert(run('vigil.offering&&vigil.action.disabled&&!vigil.job&&amt("charm")===1&&s.time===1095'));
  assert.equal(writes,before+1);
 }
 run(setup+'vigil.action.onclick();'+(offering?'add("flower",-1)':'s.bridge=false')+';advanceResidents(3)');
 assert(run('!vigil&&!uiOpen&&s.energy===45&&s.time===1080'));
 run(setup+'s.energy=97;vigil.action.onclick();advanceResidents(22)');
 assert(run('vigil.job.hit&&s.energy===100&&s.time===1095&&vigil.action.textContent.includes("+3 energy")'));
 run(setup+'vigil.action.onclick();player.x=300;advanceResidents(2)');
 assert(run('!uiOpen&&!sighting&&!vigil&&s.time===1080&&s.energy===45'));
}
run(atBalete+'s.spirit=true;s.time=480;add("flower",2);folklore();vigil.action.onclick();advanceResidents(1)');
assert(run('s.time===495&&s.energy===65&&s.coins===150&&amt("flower")===1&&!amt("charm")'));
console.log('PASS: dusk and bridge gates, range, 999/1000 ms, promise, flower, old v1, late and hidden frames, cancellation, revalidation, one write and 30/60/120 Hz.');
// World weather uses visible time, independent of the farmer's movement
// step and the number of frames drawn. It cannot deliver a second reward.
run('closePanel();'+startWalk+'s.day=3;air.rain=0;air.ms=0;sleep()');
assert(run('s.day===4&&s.weather==="rain"&&s.plots[0].watered&&air.rain===0'));
const wetSave=run('JSON.stringify(s)');
for(const hz of [30,60,120]){
 run('air.ms=0;air.rain=0;lastChoreFrame=undefined');
 run('for(let i=0;i<'+hz*2+';i++)advanceResidents(1/'+hz+')');
 assert(run('Math.abs(air.ms-2000)<1e-6&&air.rain===1'));
}
run('air.ms=0;air.rain=0;advanceResidents(0,50);advanceResidents(.05,750)');
assert(run('air.ms===700&&air.rain===.5'));
run('document.hidden=true;advanceResidents(.05,5000);document.hidden=false;advanceResidents(.02,9800)');
assert.equal(run('air.ms'),720);
run('uiOpen=true;advanceResidents(.05,10000);uiOpen=false');
assert.equal(run('air.ms'),720);
assert.equal(run('JSON.stringify(s)'),wetSave);
run('sleep();advanceAir(1401)');
assert(run('s.day===5&&s.weather==="sun"&&air.rain===0&&s.plots[0].growth===2'));
run('var seenWeather=[],realSprite=sprite;sprite=(...args)=>seenWeather.push(args)');
for(const [ms,key] of [[0,'drizzle2'],[159,'drizzle2'],[160,'rainRing0'],[223,'rainRing0'],[224,'rainRing1'],[671,'rainRing7'],[672,null]]){
 run('seenWeather=[];drawDrop(791,425,'+ms+')');
 assert.equal(run('seenWeather[0]?.[0]??null'),key);
 if(ms>=160&&key)assert(run('seenWeather[0][1]===791&&seenWeather[0][2]===425'));
}
run('camera={x:672,y:312};zoom=2;vw=1024;vh=648;air.rain=1;air.ms=2400;s.time=1020;seenWeather=[];drawFireflies()');
assert.equal(run('seenWeather.length'),0);
for(const low of [true,false]){
 run('lowEffects='+low+';s.time=1100;seenWeather=[];drawWater();drawWeather()');
 for(const name of ['rush','pads','rainRing','drizzle','riffle','alitaptap','gleam']){
  assert(run('seenWeather.some(([key])=>key.startsWith("'+name+'"))'),name);
 }
 assert(run('seenWeather.every(([key])=>!!FRAMES[key])'));
}
assert(run('shallows.every(([x,y])=>Math.abs(x-streamX(y))<=19&&Math.hypot(x-landing.x,y-landing.y)>22)'));
run('sprite=realSprite;air.rain=0;air.ms=0');
console.log('PASS weather transition, 30/60/120 Hz, interruptions, crop day, rain contacts, daylight, both effect levels and clear casting area.');

// Rain changes Jun's work station. No part of this visual walk can
// consume the player's time, catch, energy, trust or a second reward.
run('closePanel();'+startWalk+'gratitude=null;s.day=3;resetBank();sleep();advanceResidents(.8)');
assert(run('s.weather==="rain"&&bank.position===800&&npcPosition(npcs[4]).y===437.5'));
run('advanceResidents(.8);s.time=830;player.x=688;player.y=424');
assert(run('!walkingBank()&&bank.position===0&&gardenTarget().id==="jun"'));
assert(run('inRiver(silong.x+74,silong.y-8)&&!passable(728,416)&&!passable(740,459)'));
assert(run('[silong,npcs[4]].every(p=>residentHit(npcs[4],p.x+20,p.y-8))'));
const dryBag=run('JSON.stringify(s)'),dryWrites=writes;
for(const hz of [30,60,120]){
 run('resetBank();guideToJetty();guideToJetty()');
 let previous=run('junPosition()');
 for(let i=1;i<=hz*5;i++){
  const p=run('advanceResidents(1/'+hz+');junPosition()');
  assert(Math.hypot(p.x-previous.x,p.y-previous.y)<=28/hz+.00001);
  assert(run('passable(junPosition().x,junPosition().y)&&FRAMES["jun_"+residentPose("jun").pose]'));
  if(i===hz*1.6)assert(run('bank.position===walkBank&&Math.abs(bank.point-showJetty)<1e-6'));
  if(i===hz*2)assert(run('residentPose("jun").pose==="point"'));
  if(i===hz*4)assert(run('residentPose("jun").pose.startsWith("up")'));
  previous=p;
 }
 assert(run('!walkingBank()&&bank.position===0&&Math.abs(neighbours.jun-350)<1e-5'));
}
run('guideToJetty();advanceResidents(.4);uiOpen=true;advanceResidents(9);uiOpen=false;document.hidden=true;advanceResidents(6);document.hidden=false');
assert.equal(run('bank.position'),400);
run('advanceResidents(1.199)');
assert(run('residentPose("jun").stage==="walk"'));
run('advanceResidents(.001);draw()');
assert(run('residentPose("jun").stage==="guide"'));
run('advanceResidents(1.45);draw()');
assert(run('residentPose("jun").pose==="up0"'));
run('advanceResidents(1.6);draw()');
assert(run('!walkingBank()&&neighbours.jun<1e-6'));
run('guideToJetty();advanceResidents(5.85);draw()');
assert(run('residentPose("jun").stage==="wait"&&junLine(residentPose("jun"),0,0,true)[1]===-8'));
assert.equal(run('JSON.stringify(s)'),dryBag);
assert.equal(writes,dryWrites);
run('s.time=1092;air.rain=1;ctx.globalAlpha=1;draw();draw()');
assert.equal(run('ctx.globalAlpha'),1);
run('player.x=728;player.y=416;keys.s=true;for(let i=0;i<10;i++)moveFarmer(.02);keys={}');
assert(run('passable(player.x,player.y)&&player.y>418'));
run('sleep();advanceResidents(.8);s.weather="rain";advanceResidents(.1)');
assert.equal(run('bank.position'),700);
run('s.weather="sun";advanceResidents(.9)');
assert(run('!walkingBank()&&junPosition().y===459&&junPosition().x===720'));
console.log('PASS rainy station, both baskets, guide and return at 30/60/120 Hz, slow and hidden frames, safe old position, dry return and firefly opacity.');

// Neither weather nor the background seeds can award anything. Compare
// continuous motion with exact visual contact samples and a single late frame.
const toPorch='closePanel();'+startWalk+'gratitude=null;s.day=3;resetLola();sleep();';
const offerSeeds='player.x=328;player.y=296;actNearby();sortWithLola();';
for(const hz of [30,60,120]){
 run(toPorch);
 const bag=run('JSON.stringify(s)'),count=writes;
 let lastPoint=run('lolaPosition()');
 for(let i=1;i<=hz*10.4;i++){
  const p=run('advanceResidents(1/'+hz+');lolaPosition()');
  assert(Math.hypot(p.x-lastPoint.x,p.y-lastPoint.y)<=33/hz+.00001);
  assert(run('passable(lolaPosition().x,lolaPosition().y)&&FRAMES["lola_"+residentPose("lola").pose]'));
  if(i===hz*2.4)assert(run('lolaTravel===porchMs&&neighbours.lola<1e-5'));
  if(i===hz*3.4||i===hz*7.4)assert(run('residentPose("lola").pose.endsWith("_pinch")'));
  if(i===hz*5||i===hz*9)assert(run('residentPose("lola").ms===seedContact'));
  lastPoint=p;
 }
 assert.equal(run('JSON.stringify(s)'),bag);assert.equal(writes,count);
 run(offerSeeds);
 assert(run('s.metLola&&s.trust.lola===1&&s.time===428&&lolaLine("").includes("pechay")'));
 const began=writes;
 run('seedLesson.choices[0].onclick();seedLesson.choices[1].onclick();seedLesson.choices[1].onclick()');
 run('for(let i=0;i<'+hz*1.5+';i++)advanceResidents(1/'+hz+')');
 assert(run('!seedLesson.right&&!seedLesson.moving&&!s.seedDay&&amt("seed_sitaw")===2'));
 run('seedLesson.choices[0].onclick()');
 for(let i=1;i<=hz*1.5;i++){
  run('advanceResidents(1/'+hz+')');
  assert.equal(run('amt("seed_sitaw")'),i/hz<1.14?2:3);
 }
 run('seedLesson.choices[0].onclick();advanceResidents(3);closePanel();s=load();resetLola()');
 assert.equal(writes,began+1);
 assert(run('s.seedDay===4&&amt("seed_sitaw")===3&&s.energy===100&&s.time===428&&s.trust.lola===1&&s.plots[0].watered'));
 run('actNearby();sortWithLola()');
 assert(run('!seedLesson&&s.time===428&&amt("seed_sitaw")===3'));
}
run(`{
 for(let ms=0;ms<8000;ms++){
  neighbours.lola=ms;
  const a=residentPose('lola'),seeds=[];
  seedTableParts(a,(k,x,y)=>{if(!FRAMES[k])throw Error(k);if(k!=='seedTable')seeds.push([k,x,y])});
  if(seeds.length!==Number(ms%4000<2780))throw Error('loose seed at '+ms);
  if(ms%4000===1000&&seeds[0][1]!==0)throw Error('missed tray');
  if(ms%4000===2600&&(seeds[0][1]!== (ms<4000?-17:17)||seeds[0][2]!==-8))throw Error('missed bowl');
 }
}`);
run(toPorch+'advanceResidents(1);uiOpen=true;advanceResidents(6);uiOpen=false;document.hidden=true;advanceResidents(6);document.hidden=false');
assert(run('lolaTravel===1000'));
run('advanceResidents(3);draw();');
assert(run('lolaTravel===porchMs&&residentPose("lola").ms===1600&&!passable(357,279)&&passable(278,284)'));
run(offerSeeds+'seedLesson.choices[1].onclick();advanceResidents(4);seedLesson.choices[0].onclick();document.hidden=true;advanceResidents(20);document.hidden=false;advanceResidents(1.139)');
assert(run('!s.seedDay&&amt("seed_sitaw")===2'));
const abandonedSeed=run('seedLesson.choices[0].onclick');
run('closePanel()');abandonedSeed();
run('advanceResidents(2);'+offerSeeds+'seedLesson.choices[1].onclick();advanceResidents(4);seedLesson.choices[0].onclick();s.weather="sun";advanceResidents(3)');
assert(run('!seedLesson&&!s.seedDay&&amt("seed_sitaw")===2'));
run('s.weather="rain";'+offerSeeds+'seedLesson.choices[1].onclick();advanceResidents(4);seedLesson.choices[0].onclick();advanceResidents(1.139)');
assert(run('!s.seedDay'));
run('advanceResidents(.001);closePanel();advanceResidents(5)');
assert(run('load().seedDay===4&&amt("seed_sitaw")===3&&migrate({...s,seedDay:5})===null'));
run('s.harvested=2');
assert(run('lolaLine("").includes("share")'));
run('sleep();advanceResidents(.6);s.weather="rain";advanceResidents(.2)');
assert(run('lolaTravel===2000'));
run('s.weather="sun";advanceResidents(2);player.x=355;player.y=279;keys.s=true;for(let i=0;i<12;i++)moveFarmer(.02);keys={}');
assert(run('lolaTravel===0&&passable(player.x,player.y)&&player.y>284&&lolaLine("").includes("sun")'));
run('s.day=7;sleep();advanceResidents(3)');
assert(run('lolaLine("").includes("Nestor")'));
run('s.bridge=true;s.time=1080;');
assert(run('lolaLine("").includes("balete")'));
run('s.spirit=true;'+offerSeeds+'seedLesson.choices[1].onclick();advanceResidents(8);seedLesson.choices[0].onclick();advanceResidents(5)');
assert(run('load().seedDay===8&&amt("seed_sitaw")===4&&s.spirit&&s.bridge'));
console.log('PASS Lola walk, seed contacts, porch exit, rain lines, 30/60/120 Hz, interruption, one gift per wet day, reload and old v1.');


// During a wet shift there is one coffee packet and one milk packet,
// including on the exact frame of every handoff. Ambient work is free.
const wetStall='closePanel();'+startWalk+'gratitude=null;s.day=4;s.seedDay=4;s.weather="rain";s.time=525;player.x=496;player.y=320;neighbours.cora=0;';
run(wetStall);
const dryStock=run('JSON.stringify(s)'),stockWrites=writes;
run(`{
 for(let t=0;t<16000;t++){
  neighbours.cora=t;
  const a=residentPose('cora'),seen=[];
  stockParts(a,(key,x,y)=>{
   if(!FRAMES[key]||!Number.isFinite(x+y))throw Error('invalid '+key+' at '+t);
   seen.push(key);
  },false);
  for(const item of ['milk','coffee'])if(seen.filter(k=>k===item).length!==1)throw Error(item+' at '+t);
  if(a.coffee!=null&&a.milk!=null&&Math.abs(a.coffee-a.milk)<9)throw Error('overlap at '+t);
  if(t>=2400&&t<14800){
   const phase=(t-2400)%3100;
   if(!!a.hand!==(phase>=500&&phase<2240))throw Error('transfer at '+t);
  }
 }
}`);
assert(run('stockPose(939).shade===1&&stockPose(940).shade===0&&stockPose(1919).shade===4&&stockPose(1920).shade===5'));
assert(run('stockPose(2900).hand==="milk"&&stockPose(4640).milk===-13&&stockPose(6000).hand==="coffee"&&stockPose(7740).coffee===14'));
assert(run('stockPose(10840).coffee===-23&&stockPose(13940).milk===14'));
assert.equal(run('JSON.stringify(s)'),dryStock);assert.equal(writes,stockWrites);
const openBag='actNearby();startParcel();parcel.action.onclick();';
for(const hz of [30,60,120]){
 run(wetStall);
 for(let i=1;i<=hz*16;i++){
  run('advanceResidents(1/'+hz+')');
  if(i===hz)assert.equal(run('residentPose("cora").shade'),0);
  if(i===hz*2.9)assert.equal(run('residentPose("cora").hand'),'milk');
  if(i===hz*6)assert.equal(run('residentPose("cora").hand'),'coffee');
  if(i===hz*14)assert.equal(run('residentPose("cora").coffee'),-23);
 }
 const stock=run('JSON.stringify(s.inv)');
 run(openBag+'parcel.action.onclick()');
 const entered=writes;
 assert(run('s.time===533&&s.trust.cora===1&&parcel.moving&&!parcel.tying'));
 run('for(let i=0;i<'+hz*3+';i++)advanceResidents(1/'+hz+')');
 assert(run('!parcel.moving&&parcel.ms===2460&&!s.parcelDay'));
 run('parcel.action.onclick();parcel.action.onclick()');
 for(let i=1;i<=hz;i++){
  run('advanceResidents(1/'+hz+')');
  assert.equal(run('s.trust.cora'),i/hz<.88?1:2);
 }
 run('advanceResidents(8);parcel.action.onclick();advanceResidents(1.3);s=load();actNearby();startParcel()');
 assert(run('!parcel&&s.parcelDay===4&&s.seedDay===4&&s.trust.cora===2&&s.energy===100&&s.time===533&&s.coins===150'));
 assert.equal(run('JSON.stringify(s.inv)'),stock);
 assert.equal(writes,entered+2); // Final knot, then normal repeat conversation save.
}
run(wetStall+'neighbours.cora=3110;'+openBag+'advanceResidents(.899)');
assert(run('parcel.frame==="fill750"&&neighbours.cora===3110'));
run('advanceResidents(.001)');
assert(run('parcel.frame==="fill900"'));
run('advanceResidents(1.229)');
assert(run('parcel.frame==="fill2010"'));
run('advanceResidents(.001)');
assert(run('parcel.frame==="fill2130"'));
run('advanceResidents(1);parcel.action.onclick();document.hidden=true;advanceResidents(20);document.hidden=false;advanceResidents(.879)');
assert(run('!s.parcelDay&&s.trust.cora===1'));
const oldCord=run('parcel.action.onclick');
run('closePanel()');oldCord();
run('advanceResidents(3);'+openBag+'advanceResidents(3);parcel.action.onclick();s.weather="sun";advanceResidents(2)');
assert(run('!parcel&&!s.parcelDay&&s.trust.cora===1'));
run('s.weather="rain";'+openBag+'advanceResidents(4);parcel.action.onclick();advanceResidents(.879)');
assert(run('!s.parcelDay'));
const beforeTie=writes;
run('advanceResidents(.001);advanceResidents(15)');
assert.equal(writes,beforeTie+1);
assert(run('s.trust.cora===2&&load().parcelDay===4&&migrate({...s,parcelDay:5})===null'));
run('closePanel();sleep()');
assert(run('coraLine("").includes("twine")&&!atRainStall(470,285)'));
run('s.day=7;sleep();s.trust.cora=10;player.x=496;player.y=320;s.time=750');
assert(run('coraLine("").includes("pandesal")&&gardenTarget().id==="cora"'));
run('s.time=1160;'+openBag+'advanceResidents(5);parcel.action.onclick();advanceResidents(4)');
assert(run('load().parcelDay===8&&s.trust.cora===10&&s.seedDay===4&&!passable(472,282)&&!passable(511,283)&&passable(524,276)'));
run('closePanel();player.x=470;player.y=284;keys.s=true;for(let i=0;i<12;i++)moveFarmer(.02);keys={}');
assert(run('passable(player.x,player.y)&&player.y>287'));
console.log('PASS Cora cover, single packets, four trips, both bag contacts, 30/60/120 Hz, one knot, trust cap, rain, cancellation, exit and v1 reload.');


// The entire rain shift is visual. Only an explicit garnish choice
// writes at contact. Both toppings use the same contact interval.
const atLila='closePanel();'+startWalk+'gratitude=null;s.day=4;s.seedDay=4;s.parcelDay=4;s.weather="rain";s.time=525;player.x=680;player.y=312;neighbours.lila=0;';
const seasonRice='actNearby();chooseGarnish();lugaw.onion.onclick();';
run(atLila);
const beforeRice=run('JSON.stringify(s)'),riceWrites=writes;
run(`{
 for(const kind of ['garlic','onion']){
  for(let ms=0;ms<8000;ms++){
   const seen=[];
   lugawParts(lugawPose(ms,null,kind),(key,x,y)=>{
    if(!FRAMES[key]||!Number.isFinite(x+y))throw Error(key+' at '+ms);
    seen.push(key);
   },kind);
   if(seen.filter(k=>k.startsWith('takip')).length!==1)throw Error('lid '+ms);
   for(const tin of ['tin_onion','tin_garlic'])if(seen.filter(k=>k===tin).length!==1)throw Error(tin+' '+ms);
   if(seen.includes('riceBowl')!==(ms>=3400&&ms<5540))throw Error('bowl '+ms);
   if(seen.includes('flake_'+kind)!==(ms>=4350&&ms<4490))throw Error('fall '+ms);
   if(ms>=4350&&seen.includes('pinch_'+kind)!==(ms>=4490&&ms<5540))throw Error('garnish '+ms);
  }
 }
}`);
assert.equal(writes,riceWrites);
assert.equal(run('JSON.stringify(s)'),beforeRice);
assert(run('!migrate({...s,lugaw:null})&&!migrate({...s,lugaw:{day:4,topping:"other"}})&&!migrate({...s,lugaw:{day:5,topping:"onion"}})'));
assert(run('!migrate({...s,lugaw:{day:0,topping:"garlic"}})&&migrate(s).lugaw===undefined'));
assert(run('lugawPose(639).lid[1]===3&&lugawPose(640).lid[1]===4&&lugawPose(1100).lid[1]===8&&lugawPose(7360).lid[1]===3'));
for(const hz of [30,60,120]){
 run(atLila+seasonRice+'lugaw.garlic.onclick()');
 const n=writes;
 for(let i=1;i<=3*hz;i++){
  run('advanceResidents(1/'+hz+')');
  assert.equal(run('s.trust.lila'),i/hz<2.09?1:2);
 }
 assert.equal(writes,n+1);
 run('lugaw.onion.onclick();advanceResidents(8);closePanel();s=load();actNearby();chooseGarnish()');
 assert(run('!lugaw&&todayGarnish()==="onion"&&s.trust.lila===2&&s.seedDay===4&&s.parcelDay===4&&s.energy===100&&s.time===533&&s.coins===150&&!s.cooked'));
}
run(atLila+seasonRice+'advanceResidents(.999)');
assert(run('lugaw.pose==="tip"&&!s.lugaw'));
run('advanceResidents(.001);document.hidden=true;advanceResidents(15);document.hidden=false');
assert(run('lugaw.pose==="pour"&&!s.lugaw'));
run('advanceResidents(1.089)');
assert(run('lugaw.pose==="rice_dust"&&!s.lugaw&&s.trust.lila===1'));
const staleRice=run('lugaw.garlic.onclick');
run('closePanel();advanceResidents(4);s=load()');staleRice();
assert(run('!lugaw&&!s.lugaw&&s.trust.lila===1'));
run(seasonRice+'s.weather="sun";advanceResidents(3)');
assert(run('!lugaw&&!s.lugaw&&s.trust.lila===1'));
run('s.weather="rain";'+seasonRice+'lastChoreFrame=500;advanceResidents(.05,3089)');
assert(run('lugaw.ms===4489&&!s.lugaw'));
const oneRice=writes;
run('advanceResidents(.001,3090);advanceResidents(4)');
assert.equal(writes,oneRice+1);
assert(run('lugaw.done&&load().lugaw.topping==="onion"&&s.trust.lila===2'));
run('sleep()');
assert(run('!todayGarnish()&&lilaLine("").includes("roots")&&residentPose("lila").pose===lilaPose(neighbours.lila%8000).pose'));
run('s.day=7;sleep();s.trust.lila=10;player.x=680;player.y=312;s.time=760');
assert(run('lilaLine("").includes("garlic")&&passable(659,276)&&!passable(707,286)'));
run('s.time=1120;actNearby();chooseGarnish();lugaw.garlic.onclick();advanceResidents(10)');
assert(run('load().lugaw.day===8&&todayGarnish()==="garlic"&&s.trust.lila===10&&lilaLine("").includes("crunch")'));
console.log('PASS rain kitchen, 16,000 samples, lid, both toppings, 30/60/120 Hz, touch guard, interruption, one trust award, clearing, cap and v1.');


// Nestor's ambient work never earns a reward. Only a completed handrail
// in the close-up may write the chosen colour and today's friendship.
const atBench='closePanel();'+startWalk+'gratitude=null;s.day=4;s.seedDay=4;s.parcelDay=4;s.lugaw={day:4,topping:"onion"};s.weather="rain";s.time=525;player.x=568;player.y=392;neighbours.nestor=0;';
const passCloth='actNearby();helpNestor();workshop.wipe.onclick();';
const redRail=passCloth+'advanceResidents(2.3);workshop.red.onclick();';
run(atBench);
const beforeBench=run('JSON.stringify(s)'),benchWrites=writes;
run(`{
 for(const cord of ['red','blue']){
  for(let ms=0;ms<8000;ms++){
   const a=benchPose(ms),keys=[];
   wetBenchParts(a,(k,x,y)=>{
    if(!FRAMES[k]||!Number.isInteger(x)||!Number.isInteger(y))throw Error(k+' at '+ms);
    keys.push(k);
   },cord);
   if(keys.includes('oilGlint')!==(ms>=1610&&ms<1810))throw Error('glint '+ms);
   if(ms<6000){
    const n=[3400,3920,4440,5100].filter(time=>ms>=time).length;
    if((a.turns||0)!==n||keys.filter(k=>k.startsWith('wrap_'+cord)).length!==(n?2:1))throw Error('wrap '+ms);
   }
  }
 }
}`);
assert.equal(writes,benchWrites);
assert.equal(run('JSON.stringify(s)'),beforeBench);
assert(run('migrate(s).binding===undefined&&!migrate({...s,binding:null})&&!migrate({...s,binding:{day:4,cord:"other"}})&&!migrate({...s,binding:{day:5,cord:"red"}})&&!migrate({...s,binding:{day:0,cord:"red"}})'));
for(const hz of [30,60,120]){
 run(atBench+passCloth+'workshop.wipe.onclick();workshop.blue.onclick()');
 const n=writes;
 for(let i=1;i<=hz*5;i++){
  run('advanceResidents(1/'+hz+')');
  if(i===23*hz/10){
   assert(run('workshop.stage==="choose"&&!workshop.red.hidden'));
   run('workshop.red.onclick();workshop.blue.onclick()');
  }
  assert.equal(run('s.trust.nestor'),i/hz<4.4?1:2);
 }
 assert.equal(writes,n+1);
 run('closePanel();s=load();actNearby();helpNestor()');
 assert(run('!workshop&&s.binding.cord==="red"&&s.binding.day===4&&s.trust.nestor===2&&s.lugaw.topping==="onion"&&s.seedDay===4&&s.parcelDay===4&&s.energy===100&&s.time===533&&s.coins===150&&!s.bridge&&!amt("bamboo")'));
}
run(atBench+passCloth+'advanceResidents(2.299);document.hidden=true;advanceResidents(10);document.hidden=false');
assert(run('workshop.stage==="wipe"&&workshop.red.hidden'));
run('advanceResidents(.001);workshop.blue.onclick();advanceResidents(2.099)');
assert(run('workshop.turns===3&&!s.binding&&s.trust.nestor===1'));
const staleCord=run('workshop.red.onclick');
run('closePanel();advanceResidents(4);s=load()');staleCord();
assert(run('!workshop&&!s.binding&&s.trust.nestor===1'));
run(redRail+'s.weather="sun";advanceResidents(3)');
assert(run('!workshop&&!s.binding&&s.trust.nestor===1'));
run('s.weather="rain";'+redRail+'lastChoreFrame=500;advanceResidents(.05,3099)');
assert(run('workshop.ms===5099&&!s.binding'));
const oneRail=writes;
run('advanceResidents(.001,3100);advanceResidents(4)');
assert.equal(writes,oneRail+1);
assert(run('workshop.turns===4&&load().binding.cord==="red"&&s.trust.nestor===2'));
run('sleep()');
assert(run('nestorLine("").includes("dry")&&residentPose("nestor").pose!=="wet_twine"'));
run('s.day=7;sleep();s.bridge=true;s.trust.nestor=10;player.x=568;player.y=392;s.time=760');
assert(run('nestorLine("").includes("nipa")'));
run('s.time=1120;'+passCloth+'advanceResidents(3);workshop.blue.onclick();advanceResidents(10)');
assert(run('load().binding.day===8&&s.binding.cord==="blue"&&s.trust.nestor===10&&nestorLine("").includes("blue ties")'));
console.log('PASS rain workshop, 16,000 samples, glint, three turns, both cords, knot, 30/60/120 Hz, cancellation, cap, v1 and next rain.');

run('closePanel();s='+questSave+';player.x=s.x;player.y=s.y;selectTool(s.tool)');

// A partial v1 retains progress and unknown extension fields on every load.
const key=run('STORE'), previous=JSON.parse(data.get(key));
for(const id of ['hand','hoe','water','seed','rod']){
 data.set(key,JSON.stringify({...previous,tool:id}));
 assert.equal(run('load().tool'),id);
}
assert(run('Object.keys(items).every(k=>icon(k).includes("pixel"))'));
assert(run('Object.keys(crops).every(k=>FRAMES["crop_"+k])'));
delete previous.gifts;previous.upgrades={garden:1};
data.set(key,JSON.stringify(previous));
run('s=load();save()');
assert.equal(data.get(key+'-before-defaults'),JSON.stringify(previous));
assert.equal(run('JSON.stringify(load())'),data.get(key));
assert.equal(run('s.upgrades.garden'),1);
for(const raw of ['broken',JSON.stringify({...previous,version:2}),JSON.stringify({...previous,plots:Array(9).fill(null)})]){
 data.set(key,raw);
 run('s=load();selectTool("hand");save()');
 assert.equal(data.get(key),raw);
}
console.log('PASS: partial v1 backup, idempotence and incompatible save protection.');
