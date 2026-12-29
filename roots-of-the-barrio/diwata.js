'use strict';

// The balete guardian. A single foreground clock drives the hands, the
// travelling charm or flower, and contact. Only the quest outcome is saved.
let vigil=null;
const blessingAt=1000;
const awakening=[[0,'asleep'],[420,'stir'],[690,'awake'],[910,'breathe'],[1120,'greet'],[1430,'speak']];
const listening=[[0,'listen'],[450,'speak'],[690,'breathe'],[960,'blink'],[1070,'listen'],
 [1760,'speak'],[1930,'listen'],[2130,'speak'],[2350,'greet'],[2740,'breathe'],[3200,'listen']];
const blessing=[[0,'fold'],[150,'cup'],[280,'lift'],[380,'reach'],[460,'offer'],[550,'release'],
 [790,'follow'],[blessingAt,'greet'],[1340,'breathe'],[1520,'thanks'],[1700,'bow'],[2010,'thanks']];
const receiving=[[0,'listen'],[210,'lift'],[380,'reach'],[510,'offer'],[blessingAt,'reach'],
 [1140,'lift'],[1300,'cup'],[1480,'thanks'],[1640,'bow'],[1980,'thanks']];
function withinGrove(){
 return s.bridge&&dist(player,specials[2])<=interactionReach(specials[2]);
}
function folklore(){
 if(!s.bridge){notify('Restore the bridge to reach the forest.');return}
 if(!withinGrove()){notify('Move closer to the roots.');return}
 if(!s.spirit&&s.time<1080){
  openPanel('<div class="eyebrow">ANCIENT BALETE</div><h2>A whisper in the leaves</h2><p>A warm breeze circles the roots. Bea said something glows here after dusk.</p>');
  const wait=button('Wait here until dusk',()=>{
   if(!uiOpen||wait.isConnected===false||!withinGrove()||s.time>=1080)return;
   s.time=1080;updateHUD();save();closePanel();notify('The forest begins to glow.');
  },{primary:true});
  button('Return later',closePanel);return;
 }
 const offering=s.spirit;
 const title=offering?'The forest remembers':'A light among the roots';
 const words=offering?'“Your lola always left a flower here. By morning the whole river smelled of sampaguita.”':
  '“Your lola used to sit here. I knew her footsteps on the bamboo. You’ve mended the bridge. Will you remember the forest, too?”';
 openPanel('<div id="vowScene"><div class="eyebrow">The balete guardian</div><h2>'+title+'</h2>'+
  '<canvas id="groveArt" width="160" height="86" role="img" aria-label="A diwata crowned with sampaguita rises between the roots to greet you."></canvas>'+
  '<div id="vowWords"><p id="vowLine" aria-live="polite">'+words+'</p><div id="vowActions"></div></div></div>');
 $('modal').classList.add('grove');
 const v={offering,ms:0,job:null,ctx:$('groveArt').getContext('2d'),line:$('vowLine')};
 vigil=v;
 // Preserve keyboard and assistive activation (zero-detail clicks).
 const intentional=e=>vigil===v&&(!e?.detail||v.entered);
 const missing=offering&&amt('flower')<1;
 v.action=button(offering?'Leave an offering of sampaguita':'Promise to care for the barrio',e=>{
  if(!intentional(e)||v.job||!withinGrove()||s.spirit!==offering||!offering&&s.time<1080||offering&&!amt('flower'))return;
  v.job={start:performance.now(),ms:0,hit:false};
  v.action.setAttribute('aria-disabled','true');
  v.action.textContent=offering?'Offering a flower…':'Giving your word…';
  paintVigil(v);
 },{primary:true,disabled:missing});
 if(missing)v.action.textContent='Bring a sampaguita to offer';
 const leave=button('Back to the grove',e=>{if(intentional(e))closePanel()});
 $('vowActions').append(v.action,leave);
 paintVigil(v);
}
function bless(v){
 const j=v.job;
 if(j.hit||vigil!==v)return;
 if(!withinGrove()||s.spirit!==v.offering||(v.offering?!amt('flower'):s.time<1080)){
  closePanel();notify('The light settles back among the roots.');return;
 }
 j.hit=true;
 if(v.offering)add('flower',-1);
 else{s.spirit=true;add('charm');s.coins+=80}
 const gained=Math.min(100-s.energy,v.offering?20:30);
 s.energy+=gained;
 tick(15);
 const energy=gained?'+'+gained+' energy':'Energy full';
 v.action.textContent=v.offering?'Sampaguita offered · '+energy:'Diwata charm · ₱80 · '+energy;
 v.action.classList.add('received');
 v.line.textContent=v.offering?'“Salamat. I’ll let the current carry its scent to the next bend.”':
  '“Then take this. When you hear the bridge sing under your feet, you’ll know I hear it too.”';
}
function advanceVigil(ms,now){
 const v=vigil,j=v.job;
 v.ms+=ms;
 if(j){
  // A click can fall between paints. Discard the part of the first
  // frame before the click, and never charge time spent in a hidden tab.
  if(now!==undefined)ms=Math.min(ms,Math.max(0,now-j.start-j.ms));
  j.ms+=ms;
  if(!j.hit&&j.ms+1e-6>=blessingAt)bless(v);
  if(vigil!==v)return;
 }
 const frame=Math.floor(v.ms/(lowEffects?50:33));
 if(j&&j.ms<2300||v.frame!==frame){
  v.frame=frame;paintVigil(v);
 }
}
function paintVigil(v){
 const c=v.ctx,j=v.job,t=v.ms,age=j?Math.floor(j.ms+1e-6):0;
 const clamp01=f=>clamp(f,0,1);
 const ease=f=>f*f*(3-2*f);
 function put(k,x,y){
  const [u,b,w,h,ax,ay]=FRAMES[k];
  c.drawImage(atlas,u,b,w,h,Math.round(x)-ax,Math.round(y)-ay,w,h);
 }
 put('groveArt',0,0);
 const rise=ease(clamp01((t+age*2)/1100));
 const active=j&&age<2200;
 const pose=active?beatAt(v.offering?receiving:blessing,age)[1]:
  !j&&t<1600?beatAt(awakening,t)[1]:beatAt(listening,(j?age-2200:t-1600)%3600)[1];
 const drift=Math.sin(t*Math.PI/1600);
 const x=102+Math.round(Math.sin(t*Math.PI/2100)*2);
 const y=62+Math.round(13*(1-rise)+3*drift);
 put('dew'+Math.floor(t/140)%3,102,61-21*rise);
 for(let i=0;i<(lowEffects?6:12);i++){
  const a=t*.001+i*2.6;
  const u=15+(i*47%131)+Math.cos(a)*5,b=19+i*17%48+Math.sin(a*.81)*6;
  if(i%3===0)put('mote0',u,b);
  else{c.fillStyle=Math.cos(a)>0?'#fff3a9':'#88d99f';c.fillRect(Math.round(u),Math.round(b),2,1)}
 }
 // Reveal from the light in the hollow, then leave the hem free to sway.
 c.globalAlpha=ease(clamp01((t+age*2-150)/640));
 put('riverSilk'+Math.floor(t/145)%8,x,y);
 put('diwata_'+pose,x,y);
 c.globalAlpha=1;
 if(rise<1)put('glint',102,61-24*rise);
 put('feet_east_32',40,75);
 put('body_east_'+(Math.floor(t/720)%2?9:8),40,75);
 if(active&&age>=100&&age<1740){
  const hand=Math.min(3,Math.floor((age-100)/90),Math.floor((1740-age)/90));
  put('palm'+hand,40,75);
 }
 if(!j)return;
 if(!j.hit){
  // The charm leaves her open palm. A flower follows the reverse path.
  const f=ease(clamp01((age-550)/(blessingAt-550)));
  const k=v.offering?1-f:f,unfold=ease(clamp01((age-180)/340));
  const u=Math.round(x-20+7*(1-unfold)+(56-(x-20+7*(1-unfold)))*k);
  const b=Math.round((y-39+6*(1-unfold))*(1-k)+50*k-16*Math.sin(Math.PI*f));
  if(age>=180){
   put(v.offering?'mote1':'dew2',u,b);
   c.globalAlpha=unfold;
   put(v.offering?'icon_flower':'icon_charm',u,b+4);
   c.globalAlpha=1;
  }
 }else{
  const u=v.offering?x-20:56,b=v.offering?y-39:50;
  const f=clamp01((age-blessingAt)/1120);
  if(f<1){
   c.globalAlpha=1-f*f;
   for(let i=0;i<(lowEffects?7:13);i++){
    const a=i*2.4+f*1.8,r=4+f*(18+i%4*4);
    put(i%3===0?'jasmine':i%3===1?'petal':'glint',u+r*Math.cos(a),b+r*.7*Math.sin(a)-10*f);
   }
   c.globalAlpha=1;
  }
  if(age<1510){
   put('dew2',u,b);
   put(v.offering?'icon_flower':'icon_charm',u,b+4);
   if(age<1210)put('glint',u-5,b-5);
  }
 }
}

// After the promise, the guardian visits the hollow each evening.
// One small silhouette leaves the farmer, in front or behind, legible.
function rootGuardian(x,y){
 const phase=elapsed*Math.PI*.72;
 const u=x+Math.sin(phase*.6)*4,b=y-12+Math.sin(phase)*2;
 sprite('dew'+Math.floor(elapsed*5)%3,u,b-12);
 sprite('rootKeeper'+Math.floor(elapsed*4)%4,u,b);
}
