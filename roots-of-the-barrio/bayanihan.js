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
 return Object.entries(b).every(([k,n])=>owns(limits,k)&&Number.isInteger(n)&&n>=0&&n<=limits[k])&&
  (!b.fiesta||b.market===3&&b.echo===3);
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
  if(phase===3&&s.donations>=3)sprite('parol_'+(s.time>=1080?4:3)+'_0',592,588);
  ctx.globalAlpha=1;
 }});
 if(s.spirit){
  const open=stage('echo')===3;
  sprite(open?'spring1':'spring0',925,514);
  for(const [i,t] of echoes.entries()){
   list.push({y:t.y,fn:()=>{
    sprite('echo'+i,t.x,t.y);
    if(s.time>=1080&&i<=stage('echo')){
     for(let k=0;k<5;k++)sparkle(t.x+Math.sin(elapsed+k*7)*18,t.y-18+Math.cos(elapsed+k*3)*14);
    }
   }});
  }
  if(open)rootGuardian(927,515);
 }
}
function fiestaChoice(){}
