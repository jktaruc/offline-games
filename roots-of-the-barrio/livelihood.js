'use strict';
const wares={
 hito:{name:'Hito',price:52},dalag:{name:'Dalag',price:60},
 banana:{name:'Banana',price:16},egg:{name:'Egg',price:12},
 basket:{name:'Woven basket',price:39},lamp:{name:'Oil lantern',price:48},kit:{name:'Rail kit',price:45},
 inihaw:{name:'Inihaw',price:76},ginisa:{name:'Ginisang sitaw',price:65},
 pinakbet:{name:'Pinakbet',price:108},omelet:{name:'Tortang talong',price:64}
};
const specialsBoard={
 inihaw:[{fish:1,kamatis:1},40,'Score the tilapia','Grill over coals'],
 ginisa:[{sitaw:1,kamatis:1},36,'Snap the beans','Sauté with tomato'],
 pinakbet:[{kalabasa:1,talong:1,sitaw:1},65,'Cube the squash','Simmer the vegetables'],
 omelet:[{talong:1,egg:1},42,'Peel the roasted eggplant','Dip in egg and fry']
};
const handwork={basket:{bamboo:2},lamp:{bamboo:1,shell:1},kit:{bamboo:2}};
const climate={pechay:'rain',sitaw:'rain',talong:'sun',sili:'sun',kamatis:'sun',kalabasa:'rain'};
const farmFlags=['beds','veranda','tree','hen','mat','light'];
const farmDates=['order','landing','planted','egg','fruit','aid'];
function validFarm(v,day){
 return v===undefined||v&&typeof v==='object'&&!Array.isArray(v)&&(!v.tree||v.planted)&&Object.entries(v).every(([k,n])=>
  farmFlags.includes(k)?n===true:farmDates.includes(k)&&Number.isSafeInteger(n)&&n>=1&&n<=day);
}
function farm(){return s.farm||(s.farm={})}
function gardenReady(){return s.bridge||s.harvested>=2||s.metLola&&s.favours?.lola!==undefined}
function seedInfo(id){
 const c=crops[id];
 return c.days+' night'+(c.days===1?'':'s')+' · '+(climate[id]==='rain'?'Rain':'Sun')+' bonus';
}
function demand(){return ['fish','pechay','sitaw','kamatis','sili','talong','kalabasa','mango'][s.day%8]}
function pricesToday(){
 const list={fish:42,mango:18,flower:8,shell:12,meal:70,bamboo:12};
 for(const [k,v] of Object.entries({...crops,...wares}))list[k]=v.price;
 if(s.day>1)list[demand()]+=10;
 if(stage('market')===3)for(const k of Object.keys(list))list[k]+=5;
 return list;
}
function buySeed(k){
 const c=crops[k];
 if(!c||s.coins<c.cost||!serveHere())return;
 s.coins-=c.cost;add('seed_'+k);save();updateHUD();shop();
 notify(c.name+' seeds · '+amt('seed_'+k)+' in your bag');
}
function fishRun(){
 if(s.day===1||!s.fishCaught)return 'fish';
 if(s.weather==='rain')return 'hito';
 return s.time>=960||s.time<480?'dalag':'fish';
}
function ingredients(cost){return Object.entries(cost).map(([k,n])=>items[k].name+' × '+n).join(' · ')}
function hasGoods(cost){return Object.entries(cost).every(([k,n])=>amt(k)>=n)}
function spendGoods(cost){for(const [k,n] of Object.entries(cost))add(k,-n)}
// A choice may be tapped twice before the next paint. Retire the old
// button before any cost and save the whole exchange on a single tick.
function exchange(label,cost,coins,energy,minutes,apply,returnTo,iconId,extra=true){
 const enough=()=>extra&&hasGoods(cost)&&s.coins>=coins&&s.energy>=energy;
 const b=button(label,()=>{
  if(!uiOpen||b.disabled||b.isConnected===false||!enough())return;
  b.disabled=true;spendGoods(cost);s.coins-=coins;s.energy-=energy;
  apply();tick(minutes);returnTo();
 },{icon:iconId,disabled:!enough()});
 return b;
}
function orderOfDay(){return ['meal','ginisa','inihaw','pinakbet','omelet'][s.day%5]}
function orderPrice(){return pricesToday()[orderOfDay()]+28}
function catchOrder(){return s.weather==='rain'?'hito':s.day%2?'fish':'dalag'}
function orderCounter(){
 const dish=orderOfDay(),fish=catchOrder(),pay=orderPrice();
 openPanel('<div class="eyebrow">Lila’s order slip · Day '+s.day+'</div><h2>Lunch & river catch</h2><p>One order of each kind per day. Unfilled requests roll over without penalty. Hito bite in rain. Dalag favour the hours before 8 AM and after 4 PM. Your first catch and day one are tilapia.</p>');
 for(const [k,flag,fee] of [[dish,'order',pay],[fish,'landing',pricesToday()[fish]+14]]){
  const done=s.farm?.[flag]===s.day;
  exchange((done?'Delivered · ':'Serve ')+items[k].name+' · ₱'+fee,{[k]:1},0,0,8,()=>{
   farm()[flag]=s.day;s.coins+=fee;s.trust.lila=Math.min(10,(s.trust.lila||0)+1);
   notify('Salamat! +₱'+fee);
  },orderCounter,k,!done&&s.time<1200);
 }
 button('Recipes & cooking',recipeBook);
 button('Back to the village',closePanel);
}
function recipeBook(){
 openPanel('<div class="eyebrow">Kitchen · '+s.energy+' energy</div><h2>From the garden</h2><p>Each pan takes 20 minutes and 3 energy. Choose the dish, then finish it at the stove.</p>');
 for(const [dish,[needs,gain]] of Object.entries(specialsBoard)){
  button(items[dish].name+' · +'+gain+' energy · '+ingredients(needs),()=>prepareDish(dish),{icon:dish,disabled:!hasGoods(needs)||s.energy<3});
 }
 button('Sinigang · Tilapia + Pechay',()=>cook());
 button('Close',closePanel);
}
function prepareDish(dish){
 const [needs,,prep,finish]=specialsBoard[dish];
 openPanel('<div class="eyebrow">A pan for two</div><h2>'+icon(dish)+' '+items[dish].name+'</h2><p>'+ingredients(needs)+'</p>');
 const b=button(prep,()=>{
  if(b.isConnected===false||b.disabled)return;
  b.disabled=true;b.textContent='Ready to cook';
  exchange(finish,needs,0,3,20,()=>{add(dish);s.cooked++;notify('Packed '+items[dish].name+' in your bag.')},closePanel,dish);
 },{primary:true});
}
function craft(){
 openPanel('<div class="eyebrow">At the worktable</div><h2>Bamboo craft</h2><p>Gather a little at a time. The grove regrows overnight. Each item costs 10 minutes and 2 energy.</p>');
 for(const [k,cost] of Object.entries(handwork)){
  exchange(items[k].name+' · '+ingredients(cost),cost,0,2,10,()=>{add(k);notify(items[k].name+' packed')},craft,k);
 }
 button('Home & garden',homestead);
}
function homestead(){
 const f=s.farm||{};
 openPanel('<div class="eyebrow">Home & garden · ₱'+s.coins+'</div><h2>Make it yours</h2><p>Add three plots south of the garden, furnish the porch, or plant a banana. Fruit and eggs can be left uncollected. Your hen is happy to roam.</p>');
 const options=[
  ['beds','Three more plots',65,{basket:1}],['veranda','Bamboo porch',55,{kit:1}],
  ['tree','Banana plant',35,{}],['hen','Hen & coop',45,{bamboo:1}],
  ['mat','Woven mat',0,{basket:1}],['light','Porch light',0,{lamp:1}]
 ];
 for(const [id,label,cost,goods] of options){
  if(f[id])continue;
  exchange(label+(cost?' · ₱'+cost:'')+(Object.keys(goods).length?' · '+ingredients(goods):''),goods,cost,0,15,()=>{
   farm()[id]=true;
   if(id==='tree')farm().planted=s.day;
   if(id==='beds'){
    for(let i=0;i<3;i++)s.plots.push({tilled:true,crop:null,growth:0,watered:false});
    syncBeds();
   }
   notify(label+' ready!');
  },homestead,null,id!=='mat'&&id!=='light'||f.veranda);
 }
 if(f.tree||f.hen){
  for(const [kind,k,flag] of [['tree','banana','fruit'],['hen','egg','egg']])if(f[kind]){
   const ready=f[flag]!==s.day&&(k==='egg'||s.day>=f.planted+2);
   exchange(ready?'Collect '+items[k].name:k==='banana'?'Fruit grows in two nights':'Nest checked today',{},0,0,3,()=>{
    farm()[flag]=s.day;add(k);notify('+1 '+items[k].name);
   },homestead,k,ready);
  }
 }
 button('Craft supplies',craft);button('Back outside',closePanel);
}
function syncBeds(){
 plots.length=9;
 for(let i=9;i<s.plots.length;i++)plots.push({id:'plot'+i,type:'plot',index:i,x:240+(i%3)*32,y:481,name:'South garden'});
}
function yardLayers(list){
 const f=s.farm;
 if(!f)return;
 if(f.veranda)list.push({y:276,fn:()=>{
  for(const x of [247,309])sprite('porchMat',x,277);
  if(f.mat)sprite('porchMat',278,287);
  if(f.light){sprite('icon_lamp',239,252);if(s.time>=1080)warmLight(239,249)}
 }});
 if(f.tree)list.push({y:352,fn:()=>{
  const behind=player.y<352&&player.y>280&&Math.abs(player.x-191)<42;
  if(behind)ctx.globalAlpha=.4;
  sprite(s.day>=f.planted+2?'bananaStand':'crop_green',191,352);
  if(s.day>=f.planted+2&&f.fruit!==s.day)sprite('icon_banana',205,323);
  ctx.globalAlpha=1;
 }});
 if(f.hen)list.push({y:479,fn:()=>{
  sprite('coop',354,476);
  sprite('hen'+(Math.floor(elapsed*2)%6===4?1:0),333+Math.round(11*Math.sin(elapsed)),483);
  if(f.egg!==s.day)sprite('icon_egg',366,472);
 }});
}
