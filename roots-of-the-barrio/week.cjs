// Seven-day runs on a disposable save. Use real target routes, action
// updates, button callbacks and sleep. No grants or clock edits.
const {chromium}=require(process.env.PW_MODULE||'playwright');
const assert=require('node:assert/strict');
async function play(style){
 const log=[];
 function click(label){
  const b=[...document.querySelectorAll('button.choice')].find(b=>b.textContent.startsWith(label));
  if(!b||b.disabled||b.hidden)throw Error(style+' day '+s.day+' missing '+label+' at '+s.time+' '+$('panelContent').textContent.slice(-230));
  b.click();
 }
 function step(count){for(let i=0;i<count;i++){elapsed+=1/30;update(1/30)}}
 function visit(id){
  if(uiOpen)closePanel();
  const t=targets().find(n=>n.id===id);
  if(!t)throw Error('Missing '+id);
  moveTo(t,t);
  for(let i=0;i<700&&path.length;i++)step(1);
  if(path.length||dist(t,player)>40)throw Error('Could not reach '+id+' on '+s.day);
  if(t.type==='fish'){
   for(let i=0;i<90&&!(readyToReel()&&inZone(work.pos));i++)step(1);
   if(!readyToReel())throw Error('cast');
   actNearby();
  }
  step(25);
 }
 function plant(i,crop){
  visit('plot'+i);click(crops[crop].name);step(20);
  if(!s.plots[i].watered)visit('plot'+i);
 }
 function sellBag(keys){
  visit('shop');click('Sell produce');
  for(const k of keys)while(amt(k))click(items[k].name+' ×');
  closePanel();
 }
 for(let day=1;day<=7;day++){
  if(s.day!==day)throw Error('day skipped');
  if(day===1){
   visit('lola');closePanel();
   if(style==='garden'){
    visit('plot0');visit('plot1');plant(0,'pechay');plant(1,'sitaw');
    sellBag(['pechay']);
   }else if(style==='river'){
    visit('fish');visit('fish');sellBag(['fish']);
   }else{
    visit('forage0');visit('forage1');visit('forage3');sellBag(['mango','flower']);
   }
  }
  if(day===2){
   if(style!=='garden'){visit('lola');click('A song');click('Sing it');closePanel()}
   for(let i=0;i<3;i++)visit('bamboo'+i);
   if(style==='garden'){
    visit('plot0');visit('plot1');sellBag(['pechay','sitaw']);
    visit('shop');click('Kamatis seeds');closePanel();plant(0,'kamatis');
   }
  }
  if(day===3){
   visit('nestor');click('Restore bridge');step(40);
   if(!s.bridge||s.coins<0||amt('bamboo'))throw Error('bridge cost');
   if(style==='garden')visit('plot0');
   if(style==='river'){visit('fish');visit('fish');sellBag(['dalag','fish'])}
   if(style==='neighbours'){visit('bamboo3');visit('bamboo4');visit('home');click('Craft at');click('Woven basket');sellBag(['basket'])}
  }
  if(day===4){
   if(style==='garden'){visit('plot0');sellBag(['kamatis'])}
   else if(style==='river'){visit('fish');visit('fish');sellBag(['hito'])}
   else{visit('mika');click('Check the drainage');click('Clear a channel');step(65);closePanel()}
  }
  if(day===5){
   if(style==='river'){
    // After the morning session tilapia return to the shallows.
    visit('fish');visit('fish');visit('fish');visit('fish');visit('plot0');
    visit('eatery');click('Cook sinigang');step(74);click('Eat sinigang');
    if(!s.cooked||amt('meal'))throw Error('meal');
   }else{
    visit('bamboo0');visit('bamboo1');visit('home');click('Craft at');click('Woven basket');click('Home & garden');click('Three more');
    if(s.plots.length!==12)throw Error('beds');
   }
  }
  if(day===6){
   visit('tree');click('Wait here');visit('tree');click('Promise to care');step(45);closePanel();
   if(!s.spirit||amt('charm')!==1)throw Error('spirit');
  }
  if(day===7){
   visit('bamboo0');visit('hall');click('Donate');step(66);closePanel();
   if(s.donations!==1)throw Error('lantern');
  }
  if(uiOpen)closePanel();
  if(s.coins<0||s.energy<0||Object.values(s.inv).some(x=>x<0)||!migrate(s))throw Error('ledger');
  save();s=load();syncBeds();resetVillage();
  log.push([s.coins,s.energy,s.harvested,s.fishCaught,s.cooked,s.bridge,s.spirit]);
  if(day<7){visit('home');click('Sleep until');step(84)}
 }
 // Continue the same saves without changing inventory, positions or time.
 visit('home');click('Sleep until');step(90);
 for(let i=0;i<4;i++)visit('bamboo'+i);
 for(let i=0;i<2;i++){visit('hall');click('Donate');step(120)}
 visit('market');click('Set posts');
 visit('home');click('Sleep until');step(90);
 visit('bamboo0');visit('bamboo1');visit('home');click('Craft at');click('Woven basket');
 visit('market');click('Hang a woven');visit('market');click('Join the crew');
 visit('echo0');click('Listen here');click('Listen to the current');click('Continue to');
 step(125);click('Leave the flower');click('Continue to');step(125);click('Shield the flame');
 visit('home');click('Sleep until');step(90);visit('market');click('Plan the fiesta');click('Help Lila');
 click('Gather the neighbours');click('Raise the flags');step(750);
 if(!seated())throw Error('Missing neighbours');
 visit('market');click('Share the feast');click('Take your seat');step(55);click('Light the last parol');click('Keep living');
 if(load().bayan.fiesta!==3||s.projects!==3||s.coins<0||s.energy<0||s.day!==10||uiOpen)throw Error('ending '+JSON.stringify(s.bayan)+' '+s.projects);
 console.log('Final day '+s.day);
 return log;
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{
  for(const style of ['garden','river','neighbours']){
   const p=await b.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,serviceWorkers:'block'});
   const errors=[];p.on('pageerror',e=>errors.push(e.stack));
   await p.addInitScript(()=>window.requestAnimationFrame=()=>0);
   await p.goto((process.env.RONIN_URL||'http://127.0.0.1:8770')+'/roots-of-the-barrio/');
   const log=await p.evaluate(play,style);
   assert.deepEqual(errors,[]);
   console.log(style,JSON.stringify(log),'PASS day 10 fiesta from a fresh save');
   await p.context().close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
