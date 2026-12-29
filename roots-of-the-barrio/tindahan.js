'use strict';

// All stall parts share Cora's foot pivot. The canvas flap is above the
// dry ledge. She can check the bread without moving either of the packets.
const shadeBeats=[
 [0,'look',5],[280,'stock_left',5],[420,'shade5',5],
 [550,'shade4',4],[650,'shade3',3],[740,'shade2',2],[840,'shade1',1],
 [940,'shade0',0],[1550,'shade1',1],[1650,'shade2',2],[1740,'shade3',3],
 [1830,'shade4',4],[1920,'shade5',5],[2110,'stock_left',5],[2260,'smile',5]
];
const shelfAt=500,passAt=1320,stackAt=2240;
const stockBeats=[
 [0,'idle'],[200,'look'],[350,'right'],[shelfAt,'pick'],
 [650,'right'],[790,'hold'],[1090,'right'],[1210,'offer'],[passAt,'pass'],[1410,'receive'],
 [1490,'centre'],[1610,'lift'],[1740,'read'],[1960,'lift'],
 [2100,'left'],[stackAt,'near'],[2440,'left'],[2610,'look'],
 [2770,'blink'],[2870,'smile']
];
// Each trip leaves exactly one space free. The second half reverses
// the route, so there is no reset or stray packet at the loop boundary.
const stockTrips=[
 ['milk',14,-13,-23],['coffee',-23,14,-13],
 ['coffee',14,-23,-13],['milk',-13,14,-23]
];
function stockPose(clock,reaction){
 if(reaction)return {pose:reaction,shade:5,coffee:-23,milk:14};
 if(clock<2400){
  const [,pose,shade]=beatAt(shadeBeats,clock);
  return {pose,shade,coffee:-23,milk:14};
 }
 if(clock>=14800)return {pose:clock<15300?'wink':'smile',shade:5,coffee:-23,milk:14};
 const i=Math.floor((clock-2400)/3100),t=(clock-2400)%3100;
 const [item,from,to,still]=stockTrips[i];
 const phase=from===14?t:stackAt+shelfAt-t;
 let pose='idle';
 if(phase>=0){
  const key=beatAt(stockBeats,phase)[1];
  pose=key==='idle'||key==='look'||key==='blink'||key==='smile'?key:'stock_'+key;
  if(Math.min(from,to)===-23){
   if(key==='near')pose='stock_far';
   if(key==='left')pose='stock_draw';
  }
 }
 const hand=t>=shelfAt&&t<stackAt;
 const placed=hand?null:t<shelfAt?from:to;
 return {pose,shade:5,hand:hand?item:null,coffee:item==='coffee'?placed:still,milk:item==='milk'?placed:still};
}
function stockParts(a,put,bag){
 put('breadStand',0,0);
 put('oilcloth'+a.shade,0,0);
 put('stockCrate',0,0);
 if(a.coffee!=null)put('coffee',a.coffee,-10);
 if(a.milk!=null)put('milk',a.milk,-10);
 put('ledge',0,0);put('crateRim',0,0);
 put('cora_'+a.pose,0,0);
 if(a.hand){
  const [x,y]=STOCK_GRIPS[a.pose];
  put(a.hand,x,y);
  put('pinch',x+(x>0?-3:3),y+1);
 }
 if(bag)put('tiedBag',-30,-1);
}
function drawRainStock(x,y,a){
 if(!inView(x,y,46))return;
 shadow(x-20,y,13,3);shadow(x+14,y,8,3);
 stockParts(a,(k,u,v)=>sprite(k,x+u,y+v),s.parcelDay===s.day);
}
function drawRainFly(){
 const {x,y}=npcs[2];
 if(!inView(x,y,82))return;
 const behind=player.y<y&&player.y>y-75&&player.x>x-49&&player.x<x+37;
 if(behind)ctx.globalAlpha=.38;
 sprite('rainFly',x,y);
 if(!behind){
  const f=air.ms%830/830;
  sprite('bead',x-39,y-47+48*f*f);
  if(!lowEffects)sprite('bead',x+23,y-47+48*((f+.5)%1)**2);
 }
 ctx.globalAlpha=1;
}
function coraLine(original){
 if(s.weather!=='rain')return s.parcelDay===s.day-1?
  'Jun brought back the twine this morning. I think he’d have brought back the bag too, if it hadn’t become a hat. '+original:original;
 if(s.parcelDay===s.day)return 'See the little red bow? Jun can spot his order from the well. Salamat for lending me a hand.';
 if(s.time>=1080)return 'I keep this lamp on for the last customers. Jun still has to come up from the river for his coffee.';
 if(s.time>=720)return 'That blue flap keeps the pandesal dry. I’ve got a better roof for the bread than I have for my slippers!';
 return 'Tuloy po! Come in under the awning. The rain’s watered your garden already. Give me a hand with Jun’s order?';
}

// The shop supplies the order. Opening the bag commits nothing. The knot
// saves the daily marker and friendship together, even on a delayed frame.
let parcel=null;
const milkIn=900,coffeeIn=2130,bagReady=2460,parcelTieAt=880;
const bagBeats=[
 [0,'idle'],[120,'stock_right'],[240,'stock_pick','milk'],
 [360,'stock_right','milk'],[500,'stock_hold','milk'],[610,'stock_right','milk'],[680,'stock_offer','milk'],
 [750,'stock_pass','milk'],[milkIn,'stock_pack'],[1060,'look'],
 [1200,'stock_left'],[1330,'stock_draw'],[1460,'stock_far','coffee'],
 [1580,'stock_draw','coffee'],[1700,'stock_lift','coffee'],[1850,'stock_centre','coffee'],
 [1920,'stock_receive','coffee'],[2010,'stock_pass','coffee'],[coffeeIn,'stock_pack'],[2310,'stock_pass'],[bagReady,'smile']
];
const tieBeats=[
 [0,'stock_pass'],[160,'stock_pack'],[320,'stock_knot'],[490,'stock_pass'],
 [630,'stock_pack'],[750,'stock_knot'],[parcelTieAt,'wink'],[1260,'wave'],[1530,'smile']
];
function paintParcel(p){
 const t=Math.floor(p.ms+1e-6);
 const [start,pose,hand]=beatAt(p.tying?tieBeats:bagBeats,t);
 const frame=(p.tying?'tie':'fill')+start;
 if(frame===p.frame)return;
 p.frame=frame;
 const c=p.context;
 c.clearRect(0,0,76,62);
 const put=(key,x,y)=>{
  const [u,v,w,h,ax,ay]=FRAMES[key];
  c.drawImage(atlas,u,v,w,h,45+x-ax,52+y-ay,w,h);
 };
 put('shop',29,-52);
 put('rainFly',0,0);
 stockParts({pose,shade:5,hand,coffee:!p.tying&&t<1460?-23:null,milk:!p.tying&&t<240?14:null},put,false);
 const bag=p.tying&&t>=parcelTieAt?'tiedBag':p.tying&&t>=490?'wrapBag':p.tying&&t>=160?'foldBag':'paperBag';
 put(bag,0,8);
 if(bag==='paperBag'){
  if(t>=milkIn||p.tying)put('milk',-4,-9);
  if(t>=coffeeIn||p.tying)put('coffee',4,-9);
  put('bagLip',0,8);
 }
}
function startParcel(){
 if(conversation?.id!=='cora'||s.weather!=='rain'||s.parcelDay===s.day)return;
 openPanel('<div class="eyebrow">ALING CORA · SARI-SARI</div><h2>Jun’s order</h2>'+
  '<canvas id="parcelArt" width="76" height="62" aria-hidden="true"></canvas>'+
  '<p id="parcelNote" role="status">“I’ll put in the coffee and milk. Can you hold this bag open?”</p>');
 const p=parcel={context:$('parcelArt').getContext('2d'),day:s.day,ms:0,moving:false,tying:false,done:false};
 p.action=button('Hold the bag open',()=>{
  if(parcel!==p||p.moving||p.done)return;
  p.tying=p.ms>=bagReady;
  p.ms=0;p.start=performance.now();p.moving=true;p.action.disabled=true;
  p.action.textContent=p.tying?'Tying…':'Packing…';
  paintParcel(p);
 },{primary:true});
 paintParcel(p);
}
function advanceParcel(ms,now){
 const p=parcel;
 if(!p.moving)return;
 if(now!==undefined)ms=Math.min(ms,Math.max(0,now-p.start-p.ms));
 p.ms+=ms;
 if(!p.tying&&p.ms+1e-6>=bagReady){
  p.ms=bagReady;p.moving=false;
  $('parcelNote').textContent='“Both in? Good. Fold the top down twice so the rain stays out.”';
  p.action.textContent='Fold and tie the bag';p.action.disabled=false;
 }
 if(p.tying&&!p.done&&p.ms+1e-6>=parcelTieAt){
  if(s.weather!=='rain'||s.day!==p.day||s.parcelDay===p.day){closePanel();return}
  p.done=true;s.parcelDay=s.day;
  const trust=s.trust.cora||0;
  s.trust.cora=Math.min(10,trust+1);save();
  $('parcelNote').textContent='“Perfect. I’ll hang it here for Jun.” '+(trust<10?'+1 friendship':'Friendship 10/10');
  p.action.textContent='Back to the stall';p.action.disabled=false;
  p.action.onclick=()=>{if(parcel===p){thankResident('cora');closePanel()}};
 }
 if(p.tying&&p.ms>=1530)p.moving=false;
 paintParcel(p);
}

function atRainStall(x,y){
 if(s.weather!=='rain')return false;
 const {x:u,y:v}=npcs[2];
 return y>=v-6&&y<=v+2&&(x>=u-34&&x<=u-10||x>=u+8&&x<=u+20);
}
