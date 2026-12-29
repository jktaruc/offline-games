'use strict';

const marketSite={type:'market',id:'market',name:'South market',x:592,y:670};
const echoes=[
 {type:'echo',id:'echo0',name:'Shell by the bank',x:865,y:408},
 {type:'echo',id:'echo1',name:'Sampaguita bend',x:991,y:475},
 {type:'echo',id:'echo2',name:'Lantern spring',x:925,y:552}
];
const projects={
 market:{title:'A roof for the market',stages:[
  ['A place to trade','Nestor has marked the posts. Help set the foundation on the lane south of the hall.'],
  ['Raise the roof','The bamboo is in. Cora is collecting baskets for the first stalls.'],
  ['Share a meal','The stalls need a crew. Feed the volunteers or stay to lend a hand.'],
  ['South market','The shelter is open. Cora pays ₱5 more per sale. Find the growers here before supper.']
 ]}
};
function validBayan(b){
 if(b===undefined)return true;
 if(!b||typeof b!=='object'||Array.isArray(b))return false;
 const limits={market:3,echo:3,fiesta:3};
 return Object.entries(b).every(([k,n])=>k==='dish'?['banana','mango','meal',...Object.keys(specialsBoard)].includes(n):owns(limits,k)&&Number.isInteger(n)&&n>=0&&n<=limits[k])&&
  (!b.fiesta||b.market===3&&b.echo===3&&!!b.dish);
}
function stage(key){return s.bayan?.[key]||0}
function markStage(key,n){
 if(!s.bayan)s.bayan={};
 s.bayan[key]=n;
}
function places(){return s.bridge?[marketSite,...(s.spirit?echoes:[])]:[]}
function seek(t){closePanel();moveTo(t,t)}
function commonGoal(){
 if(stage('market')<3)return ['A roof for the market','Visit the market site south of the hall.','Construction · '+stage('market')+'/3'];
 if(stage('echo')<3)return ['The song of the river','Follow the markers south of the balete at dusk.','Next · '+echoes[stage('echo')].name];
 if(s.donations<3)return ['Light the lane','Help Tomas hang three parols at the hall.','Lanterns · '+s.donations+'/3'];
 if(stage('fiesta')<3)return ['A table for everyone','Visit the south market to gather the village.','Fiesta · '+stage('fiesta')+'/3'];
 return ['Home in the barrio','Keep growing, trading and visiting friends. The spring is in bloom.','Bayanihan · '+s.projects+' projects'];
}
function projectIntro(){
 const [title,text]=projects.market.stages[stage('market')];
 return '<div class="eyebrow">Bayanihan · South of the hall</div><h2>'+title+'</h2><p>'+text+'</p>';
}
function marketPanel(){
 if(!s.bridge||dist(player,marketSite)>38)return;
 const phase=stage('market');
 openPanel(projectIntro());
 if(phase<3){
  function help(label,goods,time,energy){
   exchange(label,goods,0,energy,time,()=>{
    markStage('market',phase+1);
    s.trust.cora=Math.min(10,(s.trust.cora||0)+1);
    if(phase===2)s.projects++;
    notify(phase===2?'The south market is open!':'The market takes shape.');
   },closePanel);
  }
  if(phase===0){
   help('Fit a rail kit · 1 kit · 10 min', {kit:1},10,0);
   help('Set posts · 2 bamboo · 15 min', {bamboo:2},15,0);
  }
  if(phase===1){
   help('Hang a woven basket · 1 basket · 10 min',{basket:1},10,0);
   if((s.trust.cora||0)>=2)help('Weave with Cora · 40 min · 5 energy',{},40,5);
   else $('panelContent').insertAdjacentHTML('beforeend','<p>Cora can teach you to weave at friendship 2.</p>');
  }
  if(phase===2){
   for(const k of ['meal',...Object.keys(specialsBoard)])if(amt(k))help('Share '+items[k].name+' · 10 min',{[k]:1},10,0);
   help('Join the crew · 60 min · 8 energy',{},60,8);
  }
  button('Walk to the home worktable',()=>seek(houseTarget('home')));
 }else{
  button('Trade at the stalls',shop,{primary:true});
  button('Orders from the carinderia',()=>{if(serveHere())orderCounter()});
  if(s.time<1200)exchange('Swap a shell for 2 sitaw seeds',{shell:1},0,0,5,()=>add('seed_sitaw',2),marketPanel,'shell');
  fiestaChoice();
 }
 button('Back outside',closePanel);
}
function addProjectLinks(){
 if(s.bridge)button('South market · '+projects.market.stages[stage('market')][0],()=>seek(marketSite));
 if(s.bridge&&s.spirit)button(stage('echo')===3?'Visit the spring':'Follow the river song',()=>seek(echoes[Math.min(2,stage('echo'))]));
}
function hearSpring(t){
 if(!s.spirit||!s.bridge||dist(player,t)>38)return;
 const next=stage('echo'),index=echoes.indexOf(t);
 if(next===3){
  openPanel('<div class="eyebrow">The open spring</div><h2>Water for the lane</h2><p>“Leave the first flower for the bees. The water will find your garden.” Rain or shine, planted beds receive a drink each night.</p>');
  button('Walk to the south market',()=>seek(marketSite));
  button('Walk home',()=>seek(houseTarget('home')));
  return;
 }
 const verses=['Listen to the shell, where the river bends.','Follow the scent of sampaguita to the east.','Bring the last light to the water.'];
 openPanel('<div class="eyebrow">River song · '+next+' of 3</div><h2>'+t.name+'</h2><p>Lola’s song begins with a shell. A white flower follows, then the light of home.</p><p>'+verses[next]+'</p>');
 if(index!==next){
  button('Walk to '+echoes[next].name,()=>seek(echoes[next]),{primary:true});
 }else if(s.time<1080){
  button('Listen here at 6 PM',()=>{tick(1080-s.time);hearSpring(t)},{primary:true});
 }else{
  const answer=['Listen to the current','Leave the flower growing','Shield the flame with your hands'];
  const other=['Take the shell','Pick the flowers','Call across the water'];
  const respond=()=>{
   if(stage('echo')!==next||!s.spirit||dist(player,t)>38)return;
   markStage('echo',next+1);tick(5);
   const words=['A second voice answers from the eastern bank. “Your lola came here for water, too.”','A moth alights on the flower. A trail of pollen glows southward.','“Long ago your lola kept this spring open for everyone. Now the water remembers the way.” White flowers open. The spring waters your crops each night.'];
   openPanel('<div class="eyebrow">The balete guardian</div><h2>'+['A familiar voice','A moth in the dark','The spring returns'][next]+'</h2><p>'+words[next]+'</p>');
   if(next<2)button('Continue to '+echoes[next+1].name,()=>seek(echoes[next+1]),{primary:true});
   else button('Home by the bridge',()=>seek(houseTarget('home')));
   button('Stay and listen',closePanel);
  };
  const retry=()=>{openPanel('<h2>A quiet pause</h2><p>“Leave what lives here where you found it. Listen first.”</p>');button('Try again',()=>hearSpring(t))};
  if(index===1)button(other[index],retry);
  button(answer[index],respond);
  if(index!==1)button(other[index],retry);
 }
 button('Return later',closePanel);
}
function marketShine(){
 if(!s.bridge)return;
 if(s.donations>=3&&stage('market')===3&&s.time>=1080){
  for(const x of [530,648])warmLight(x,619);
 }
}
function drawProjectLayers(list){
 if(!s.bridge)return;
 const phase=stage('market');
 list.push({y:658,fn:()=>{
  shadow(592,657,63,9);
  const fade=player.y<658&&player.y>561&&Math.abs(player.x-592)<82;
  if(fade)ctx.globalAlpha=.35;
  sprite('market'+phase,592,658);
  decorate();
  if(phase===3&&s.donations>=3)sprite('parol_'+(s.time>=1080?4:3)+'_0',592,588);
  ctx.globalAlpha=1;
 }});
 if(s.spirit){
  const open=stage('echo')===3;
  sprite(open?'spring1':'spring0',925,514);
  for(const [i,t] of echoes.entries()){
   list.push({y:t.y,fn:()=>{
    const fade=player.y<=t.y&&player.y>t.y-38&&Math.abs(player.x-t.x)<20;
    if(fade)ctx.globalAlpha=.32;
    sprite('echo'+i,t.x,t.y);ctx.globalAlpha=1;
    if(s.time>=1080&&i<=stage('echo')){
     for(let k=0;k<5;k++)sparkle(t.x+Math.sin(elapsed+k*7)*18,t.y-18+Math.cos(elapsed+k*3)*14);
    }
   }});
  }
  if(open)rootGuardian(927,515);
 }
}


const seats={lola:[553,678],nestor:[524,708],cora:[524,672],lila:[577,718],jun:[635,713],mika:[625,678],tomas:[606,718],bea:[550,716]};
const seated=()=>Object.keys(seats).every(id=>journeys[id]?.name==='Fiesta'&&!journeys[id].path.length);
let feast=null,calledToTable=false;
function fiestaReady(){return stage('market')===3&&stage('echo')===3&&s.donations>=3}
function fiestaChoice(){
 if(!fiestaReady()){
  $('panelContent').insertAdjacentHTML('beforeend','<p>Fiesta preparations need a flowing spring and three finished lanterns at the hall.</p>');
  return;
 }
 const progress=stage('fiesta');
 button(['Plan the fiesta','Gather the neighbours','Share the feast','Our fiesta keepsake'][progress],()=>{
  if(progress===3){postcard(true);return}
  if(progress===2){
   if(!seated()){closePanel();notify('The neighbours are walking over. Wait here by the stalls.');return}
   postcard(false);return;
  }
  openPanel('<div class="eyebrow">Fiesta sa Bukal · Festival of the spring</div><h2>'+(progress?'Hang the banderitas':'A place at our table')+'</h2><p>'+(progress?'Tomas has saved your parols for the last string. We’ll meet under the flags when the lamps come on.':'Lila has the stove going. Bring a dish to share, slice fruit or join her at the counter. The village will bring the rest.')+'</p>');
  if(!progress){
   function pledge(k,title,minutes){
    exchange(title,k?{[k]:1}:{},0,0,minutes,()=>{
     markStage('fiesta',1);s.bayan.dish=k||'meal';
     notify('Supper arranged. Gather your neighbours at the market.');
    },marketPanel,k);
   }
   for(const k of ['meal','mango','banana',...Object.keys(specialsBoard)])if(amt(k))pledge(k,'Share '+items[k].name,5);
   pledge(null,'Help Lila prepare the broth · 35 min',35);
  }else{
   button('Raise the flags and meet at dusk',()=>{
    markStage('fiesta',2);planState=null;calledToTable=false;
    closePanel();tick(Math.max(0,1080-s.time));notify('Listen for the footsteps. Let everyone find their seat.');
   },{primary:true});
  }
  button('Another time',closePanel);
 },{primary:true});
}
function feastReady(){
 if(stage('fiesta')===2&&!calledToTable&&seated()){
  calledToTable=true;
  notify('Everyone is here! Visit the south market to share the feast.');
 }
}
function decorate(){
 const f=stage('fiesta');
 if(f===3)sprite('parol_'+(s.time>=1080?4:3)+'_0',306,239);
 if(f!==2)return;
 sprite('bunting'+(Math.floor(elapsed*2)%2),592,570);
 for(let i=0;i<4;i++){
  const x=540+i*34;
  sprite('icon_'+(i%2?'basket':s.bayan.dish),x,658);
 }
 for(let i=0;i<(lowEffects?8:18);i++){
  const t=(elapsed*.23+i*.37)%1;
  sprite('dew'+i%3,505+i*37%178+4*Math.sin(t*7),704-t*122);
 }
}
function postcard(memory){
 openPanel('<div class="eyebrow">Fiesta sa Bukal · '+(memory?'Keepsake':'A seat for you')+'</div><h2>One more bowl</h2>'+
  '<canvas id="feastView" width="198" height="115" role="img" aria-label="The whole village at the market underneath star lanterns"></canvas>'+
  '<p id="feastLine" role="status">“Eight bowls,” says Bea, counting twice. Lola reaches under the table for another. “Anak, did you think you were serving all night? Sit beside me.”</p>');
 const f=feast={ctx:$('feastView').getContext('2d'),ms:0,step:0};
 const next=button('Take your seat',()=>{
  if(feast!==f)return;
  if(f.step===0){
   f.step=1;f.ms=0;next.disabled=true;
   $('feastLine').textContent='Jun passes the '+items[s.bayan.dish].name.toLowerCase()+'. For a moment the only sounds are spoons on bowls and the spring running under the bridge.';
  }else if(f.step===2){
   f.step=3;next.textContent='Keep living in the barrio';
   if(!memory&&stage('fiesta')===2){
    markStage('fiesta',3);planState=null;
    for(const n of npcs)s.trust[n.id]=Math.min(10,(s.trust[n.id]||0)+1);
    tick(10);
   }
   $('feastLine').textContent='“Your lola always set an extra place,” Lola Ising says. “Now it’s your turn.” A parol hangs above your porch. You can revisit this evening from home.';
  }else if(f.step===3)closePanel();
 },{primary:true});
 f.next=next;paintFeast(0);
}
function paintFeast(ms){
 const f=feast;
 f.ms+=ms;
 if(f.step===1&&f.ms>=1600){
  f.step=2;f.next.disabled=false;f.next.textContent='Light the last parol';
 }
 const index=Math.floor(f.ms/(lowEffects?100:65));
 if(f.last===index&&f.lastStep===f.step)return;
 f.last=index;f.lastStep=f.step;
 const c=f.ctx,t=f.ms/1000;
 const put=(k,x,y)=>{
  const [u,v,w,h,a,b]=DETAILS[k]||FRAMES[k];
  c.drawImage(DETAILS[k]?detail:atlas,u,v,w,h,Math.round(x)-a,Math.round(y)-b,w,h);
 };
 c.fillStyle='#203948';c.fillRect(0,0,198,115);
 c.fillStyle='#365748';c.fillRect(0,51,198,64);
 put('bananaStand',15,79);put('bananaStand',180,75);
 put('market3',99,85);put('bunting'+(index%8<4?1:0),99,3);
 const lit=f.step===3;
 put('parol_'+(lit?4:3)+'_0',99,29);
 for(let i=0;i<8;i++){
  const n=npcs[i];
  put(n.id+'_'+((Math.floor(t+i)%5===0||lit&&index%12<6)?'greet':'listen'),15+24*i,85+Math.round(Math.sin(t*3+i)));
 }
 c.fillStyle='#543340';c.fillRect(4,76,190,17);
 c.fillStyle='#bc5b35';c.fillRect(4,77,190,11);
 for(let i=0;i<9;i++)put('icon_'+(i===3?s.bayan.dish:i%2?'mango':'meal'),16+21*i,86);
 if(f.step>0){
  const y=112+Math.max(0,Math.round((1-t)*22));
  put('feet_back_32',99,y);put('body_back_8',99,y);
  if(!lit)put('icon_'+s.bayan.dish,119+Math.round(26*Math.cos(Math.min(1,t/1.6)*Math.PI)),82-Math.round(6*Math.sin(t*2)));
 }
 if(lit)for(let i=0;i<18;i++)put('dew'+(i%3),i*37%198,50-((i*7+t*10)%45));
}
