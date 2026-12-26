'use strict';

// The same native-pixel poses play in the village and on the recipe panel.
// Only a confirmed order can change inventory. Milliseconds refer to the
// first stir of that order. A skipped frame samples the current pose directly.
const soupContact=1000, soupEnd=2300;
const servingBeats=[
 [0,'stir0'],[55,'stir1'],[110,'stir2'],[165,'stir3'],[220,'stir4'],
 [275,'stir5'],[330,'stir6'],[400,'dip'],[490,'scoop'],[570,'lift'],
 [640,'turn'],[700,'across'],[770,'over'],[850,'tip'],[soupContact,'pour'],
 [1110,'drain'],[1190,'back'],[1260,'lower'],[1350,'present'],[1540,'smile'],
 [1820,'offer'],[1950,'share'],[2140,'clear'],[2240,'wait']
];
let kitchen=null;
function lilaPose(ms,serving=false){
 let t=serving?ms:ms-2400;
 let pose;
 if(t>=0&&t<soupEnd)pose=beatAt(servingBeats,t)[1];
 else if(ms>=4700&&ms<5600)pose=ms>=5040&&ms<5190?'rest':'wait';
 else pose='stir'+Math.floor((ms%800)/100);
 return {pose,t,heat:Math.floor(ms/150)%4};
}
const soupSteam={pour:-6,drain:-6,back:-5,lower:-5,present:-3,smile:-3,offer:-7,share:-11};
function lilaParts(a,put){
 const heat=a.heat??0;
 put('kalan_'+heat,17,0);
 put('lila_'+a.pose,0,0);
 put('pot_lip',17,-7);
 put('aroma_'+heat,22,-15);
 if(!lowEffects)put('aroma_'+((heat+2)%4),18,-16);
 if(a.t>=880&&a.t<1110){
  // The first drop falls six pixels in 120 ms and touches the bowl at 1 s.
  for(let i=0;i<3;i++){
   const age=a.t-880-i*50;
   if(age>=0&&age<120)put('broth',-5,-14+Math.floor(6*(age/120)**2));
  }
 }
 if(owns(soupSteam,a.pose))put('aroma_'+((heat+1)%4),soupSteam[a.pose],a.pose==='share'?-11:-13);
}
function drawLila(x,y,a){
 shadow(x+17,y+1,10,3);
 const put=(key,u,v)=>sprite(key,x+u,y+v);
 if(s.weather==='rain'){
  if(inView(x,y,50))lugawParts(a,put,todayGarnish()||'garlic');
 }else lilaParts(a,put);
}
function paintKitchen(k){
 const a=k.order?lilaPose(Math.floor(k.order.ms+1e-6),true):lilaPose(k.idle%2400);
 const drip=a.t>=880&&a.t<1110?Math.floor(a.t/20):-1;
 if(k.pose===a.pose&&k.heat===a.heat&&k.drip===drip)return;
 k.pose=a.pose;k.heat=a.heat;k.drip=drip;
 const put=(key,x,y)=>{
  const [u,v,w,h,ax,ay]=FRAMES[key];
  k.context.drawImage(atlas,u,v,w,h,29+x-ax,40+y-ay,w,h);
 };
 put('kitchen_window',-29,-40);
 lilaParts(a,put);
}
function canCook(){
 return amt('fish')>=1&&amt('pechay')>=1&&s.energy>=4;
}
function makeSinigang(){
 if(!canCook())return false;
 // Publish all ingredients, the meal and the clock in one v1 save.
 add('fish',-1);add('pechay',-1);add('meal');s.cooked++;
 tick(25,4);
 return true;
}
function recipeStatus(k,message){
 k.cook.disabled=!!k.order||!canCook();
 k.eat.disabled=!amt('meal')||!!(k.order&&!k.order.served);
 k.cook.textContent=k.order?(k.order.served?'Served':'Cooking…'):'Cook sinigang';
 k.eat.textContent='Eat sinigang · +45 energy';
 $('stock').innerHTML='<span>'+icon('fish')+' Tilapia × '+amt('fish')+'</span>'+
  '<span>'+icon('pechay')+' Pechay × '+amt('pechay')+'</span>';
 $('soupNote').textContent=message||(s.energy<4?'Rest or eat first. You need 4 energy.':
  !canCook()?'Bring one tilapia and one pechay.':'One tilapia and one pechay per bowl.');
 $('bowls').textContent='Bowls in bag · '+amt('meal');
}
function advanceKitchen(ms,now){
 const k=kitchen,o=k.order;
 if(o){
  // Never charge for the part of a frame before the tap.
  if(now!==undefined)ms=Math.min(ms,Math.max(0,now-o.start-o.ms));
  o.ms+=ms;
  if(!o.served&&o.ms+1e-6>=soupContact){
   o.served=makeSinigang();
   if(!o.served)k.order=null;
   recipeStatus(k,o.served?'Kain tayo! One warm bowl in your bag.':'');
  }
  if(k.order&&o.ms+1e-6>=soupEnd){
   k.order=null;k.idle=Math.max(0,o.ms-soupEnd);
   recipeStatus(k);
  }
 }else k.idle=(k.idle+ms)%2400;
 paintKitchen(k);
}
function cook(atCounter=false){
 const here=atCounter===true;
 openPanel('<div class="eyebrow">'+(here?'Kusina ni Lila':'Home cooking')+'</div>'+
  '<h2>Sinigang</h2><div class="recipe">'+
  (here?'<canvas width="72" height="46" id="kitchenArt" aria-hidden="true"></canvas>':'')+
  '<div><div id="stock"></div><p>25 minutes · 4 energy</p><strong id="bowls"></strong></div></div>'+
  '<p id="soupNote" role="status"></p>');
 const k={order:null,idle:0,context:here?$('kitchenArt').getContext('2d'):null};
 kitchen=k;
 k.cook=button('Cook sinigang',()=>{
  if(kitchen!==k||k.order||!canCook())return;
  if(!here){
   makeSinigang();recipeStatus(k,'Made a bowl of sinigang.');return;
  }
  k.order={ms:0,served:false,start:performance.now()};
  recipeStatus(k,'Stirring… Close before the pour to cancel.');
  paintKitchen(k);
 },{primary:true});
 k.eat=button('',()=>{
  if(kitchen!==k||k.order&&!k.order.served||!amt('meal'))return;
  add('meal',-1);s.energy=Math.min(100,s.energy+45);tick(5);
  recipeStatus(k,'Energy · '+s.energy+'/100');
 });
 const other=button('More recipes',recipeBook);
 if(here){
  const orders=button('Lunch & river orders',orderCounter);
  $('panelContent').insertAdjacentHTML('beforeend','<div id="kitchenMore"></div>');
  $('kitchenMore').append(other,orders);
 }
 button('Close',closePanel);
 recipeStatus(k);
 if(here)paintKitchen(k);
}
