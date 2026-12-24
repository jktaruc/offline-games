const fs=require('fs'),vm=require('vm'),assert=require('assert');
const data=new Map(),buttons=[],el=new Map();
const canvasContext=new Proxy({measureText:t=>({width:t.length*4})},{get:(o,k)=>k in o?o[k]:(()=>{}),set:(o,k,v)=>{o[k]=v;return true}});
function element(id=''){return {id,style:{},dataset:{},textContent:'',innerHTML:'',classList:{add(){},remove(){},toggle(){}},append(b){buttons.push(b)},insertAdjacentHTML(){},addEventListener(){},focus(){},getContext(){return canvasContext},getBoundingClientRect(){return {left:0,top:0,width:390,height:844}},querySelector(){return {style:{}}}}}
const document={getElementById:id=>{if(!el.has(id))el.set(id,element(id));return el.get(id)},querySelectorAll:()=>[],createElement:()=>element(),addEventListener(){},hidden:false};
const context=vm.createContext({console,document,window:{addEventListener(){},RoninMobileInput:{bindPointers(){}}},navigator:{},location:{protocol:'https:'},localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},performance:{now:()=>1000},requestAnimationFrame(){},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},Math,Date,Int32Array});
for(const script of ['art/frames.js','lane.js','game.js'])vm.runInContext(fs.readFileSync(require('path').join(__dirname,script),'utf8'),context);
const run=(src)=>vm.runInContext(src,context);
assert.equal(run('s.day'),1);
run('draw();update(.016)');
assert.ok(run('findPath(npcs[0])')!==null);
assert.equal(run('findPath(specials[2])'),null);
run('talk(npcs[0]);closePanel()');
assert.equal(run('s.metLola'),true);
run('doPlot(plots[0]);doPlot(plots[1])');
assert.equal(run('s.harvested'),2);
assert.equal(run('amt("pechay")'),2);
run('doPlot(plots[2])');
assert.equal(run('s.plots[2].watered'),true);
run('bamboos.slice(0,3).forEach(interact)');
assert.equal(run('amt("bamboo")'),3);
run('talk(npcs[1])');
const repair=buttons.filter(b=>b.textContent.startsWith('Restore bridge')).at(-1);
assert.equal(repair.disabled,false);
run("s.energy=4");repair.onclick();
assert.equal(run("s.bridge"),false);assert.equal(run("amt('bamboo')"),3);
run("s.energy=65");repair.onclick();
assert.equal(run('s.bridge'),true);
assert.ok(run('findPath(specials[2])')!==null,'bridge route passes');
run('s.time=1080;folklore()');
buttons.filter(b=>b.textContent.startsWith('Promise')).at(-1).onclick();
assert.equal(run('s.spirit'),true);assert.equal(run('amt("charm")'),1);
run('startFish();fishing.pos=45');
buttons.filter(b=>b.textContent==='Reel!').at(-1).onclick();
assert.equal(run('amt("fish")'),1);
run('cook()');
buttons.filter(b=>b.textContent==='Cook sinigang').at(-1).onclick();
assert.equal(run('amt("meal")'),1);
run('sleep()');
assert.equal(run('s.day'),2);assert.equal(run('s.energy'),100);
assert.equal(run('s.plots[2].growth'),1);
run('doPlot(plots[2]);save();draw()');
assert.equal(run('amt("sitaw")'),1);
assert.equal(run('load().spirit'),true);
assert.equal(run('load().day'),2);
console.log('PASS: initial rendering, quest, harvest, watering, bamboo, blocked/repaired bridge navigation, folklore, fishing, cooking, sleep, day growth, save.');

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
