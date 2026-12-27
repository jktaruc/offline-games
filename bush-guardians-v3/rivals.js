'use strict';
// Stable keys in saves and the journal. Indexed by the guardian actually playing,
// including the loaned guardian on a Daily trail.
const naturalRivals=[
 {key:'shadowDingo',name:'Shadow Dingo',home:'Gum forest',type:'circle',
  tell:'Circles to your flank before lunging.',counter:'Turn into the circle and use Quake as it closes.'},
 {key:'dingoPack',name:'Dingo Pack',home:'Open grassland',type:'pincer',
  tell:'Two hunters split and close from opposite sides.',counter:'Slip between their paths, then use Burst.'},
 {key:'peregrine',name:'Peregrine Falcon',home:'High cliffs',type:'dive',
  tell:'Climbs above a moving shadow and dives ahead of you.',counter:'Change direction when the flight path lights up.'},
 {key:'waterPython',name:'Water Python',home:'Reed beds',type:'ambush',
  tell:'Slips beneath the surface, leaving ripples before it strikes.',counter:'Step across its path. Slow it with Riptide as it emerges.'},
 {key:'shadowOwl',name:'Shadow Owl',home:'Eucalypt canopy',type:'perch',
  tell:'Guards a perch and swoops when you enter its range.',counter:'Lure it out, sidestep and snare it with Bloom.'},
 {key:'giantGoanna',name:'Giant Goanna',home:'Rocky outcrops',type:'watch',
  tell:'Waits just outside reach while your armour is up.',counter:'Keep moving as Bristle fades. Dodge across the rush.'},
 {key:'rivalDevil',name:'Rival Devil',home:'Forest dens',type:'fury',
  tell:'Guards its den. Below half health it lunges more often.',counter:'Bait a rush and use Frenzy during its recovery.'},
 {key:'phantomFox',name:'Phantom Fox',home:'Coastal scrub',type:'stalk',
  tell:'Stalks from cover, then springs from a crouch.',counter:'Watch for glowing eyes. Step aside when it appears.'},
 {key:'feralPack',name:'Feral Dog Pack',home:'Rainforest fringe',type:'relay',
  tell:'A lead dog charges while its partner cuts across your escape.',counter:'Dodge the leader and kick the second hound with Stampede.'},
 {key:'ancientDingo',name:'Ancient Dingo',home:'Moonlit ridges',type:'track',
  tell:'Tracks your heading and lunges towards your next step.',counter:'Double back once it commits, or Blink through the charge.'}
];
const hunterKinds=new Map(naturalRivals.map((v,i)=>[v.key,i]));
const rivalTuning={
 hp:8, speed:54, packHP:.79, alphaHP:.81,
 first:2.6, soloGap:1.25, packGap:2.4, assistScale:1.7, extraGap:4,
 wavesPerBlock:5
};
for(const v of naturalRivals)enemies[v.key]=[v.name,v.tell,rivalTuning.hp,rivalTuning.speed,35,13];
const packHunter=v=>v.type==='pincer'||v.type==='relay';

// Blocks are monotonic, even after Endless wraps back to the grove.
// Quick Hunt and Daily finish inside their first block.
function alphaBlock(r){return Math.floor(r.wave/rivalTuning.wavesPerBlock)}
function restoreAlphaLimit(r){
 const book=r.wildRivals;
 if(!book||book.alphaBlock!==undefined)return;
 // v2.9 counted kills, not spawns. An alpha may have survived a wave.
 // Be conservative in a visited region, without changing any live enemies.
 book.alphaBlock=book.regions&(1<<r.region)?alphaBlock(r):-1
}
function rivalWave(r){
 if(!r.wave||r.activeBoss||r.trial||r.week||r.travel?.active)return;
 const book=r.wildRivals||(r.wildRivals={faced:0,alphas:0,regions:0});
 restoreAlphaLimit(r);
 book.next=rivalTuning.first;
 book.call=0
}
// Replace ordinary spawn slots. Nominal weights 60/25/10/5 are softened by
// the active cap and spacing, especially for new players and Assist runs.
function spawnRivals(r,slots){
 const book=r.wildRivals;
 if(!book||!r.wave||r.activeBoss||r.trial||r.week||r.travel?.active||r.clock<book.next)return 0;
 const spec=naturalRivals[r.hero],pack=packHunter(spec);
 const active=r.mobs.filter(m=>m.hunt&&!m.dead);
 const room=Math.min(slots,mobCap-r.mobs.length,(r.assist?2:4)-active.length);
 if(room<1||pack&&room<2)return 0;
 const draw=book.faced?roll(r):.65;
 if(draw<.60)return 0;
 restoreAlphaLimit(r);
 const block=alphaBlock(r);
 const alpha=draw>=.85&&draw<.95&&r.wave>=2&&!r.assist&&book.alphaBlock!==block&&!active.some(m=>m.elite);
 if(alpha)book.alphaBlock=block;
 const thief=draw>=.95&&!active.some(m=>m.hunt.thief);
 const count=pack&&!thief?2:1,lead=r.nextId;
 const side=roll(r)<.5?-1:1;
 let first;
 for(let j=0;j<count;j++){
  const e=spawnMob(r,spec.key,false,alpha&&j===0);
  e.hunt={side:j?-side:side,group:lead,thief,rest:0};
  e.cast=(pack?.84:.65)+j*(spec.type==='relay'?.78:.24);
  if(j){
   // Reflect across the guardian, with a sideways fallback at a wall.
   const x=clamp(2*r.p.x-first.x,50,W-50),y=clamp(2*r.p.y-first.y,69,H-50);
   if(len(x-r.p.x,y-r.p.y)>125){e.x=x;e.y=y}
   else{
    const angle=Math.atan2(first.y-r.p.y,first.x-r.p.x);
    // Pick the farthest available flank when a wall blocks the reflection.
    for(const turn of [-Math.PI/2,Math.PI/2]){
     const tx=clamp(r.p.x+180*Math.cos(angle+turn),51,W-51);
     const ty=clamp(r.p.y+180*Math.sin(angle+turn),69,H-51);
     if(len(tx-r.p.x,ty-r.p.y)>133&&len(tx-first.x,ty-first.y)>dist(e,first)){e.x=tx;e.y=ty}
    }
   }
  }else first=e;
  e.hunt.homeX=e.x;e.hunt.homeY=e.y;
  if(pack){e.hp*=rivalTuning.packHP;e.max=e.hp;e.size-=4;e.r--}
  if(e.elite){e.hp*=rivalTuning.alphaHP;e.max=e.hp}
 }
 if(!book.faced||alpha&&!book.call){
  if(r.noteTime<=0)announce(r,(alpha?'Alpha · ':'Rival · ')+spec.name,1.9)
 }
 book.faced+=count;book.regions|=1<<r.region;
 const gap=pack?rivalTuning.packGap:rivalTuning.soloGap;
 book.next=r.clock+gap*(r.assist?rivalTuning.assistScale:1)+rivalTuning.extraGap;
 return count
}

function recordRivals(p,r){
 const t=r.wildRivals;
 if(!t?.faced)return;
 const key=naturalRivals[r.hero].key;
 const log=p.rivalBook||(p.rivalBook={});
 const prev=log[key]||{faced:0,alphas:0,regions:0};
 log[key]={faced:prev.faced+t.faced,alphas:prev.alphas+t.alphas,regions:prev.regions|t.regions}
}

function returnSeed(r,e){
 if(!e.hunt?.carrying)return;
 e.hunt.carrying=0;e.hunt.thief=false;
 dropLoot(r,'seed',e,0)
}
function hunterFall(r,e){
 returnSeed(r,e);
 if(e.elite)r.wildRivals.alphas++
}

// Thieves can only borrow an uncollected drop. A kill, timeout or wave
// transition restores it. The player's wallet is never debited.
function forage(r,e,a,speed){
 const h=e.hunt;
 if(h.carrying)return [a+Math.PI+.4*h.side,speed*1.38];
 const loot=r.drops.find(d=>d.kind==='seed'&&d.t>0&&!d.pulling&&dist(d,e)<155);
 if(!loot)return;
 if(dist(loot,e)<16){
  r.drops.splice(r.drops.indexOf(loot),1);
  h.carrying=r.clock+3;effect(r,'ring',e,.32,{rad:26,color:'#ffda79'});
  return [a+Math.PI,speed]
 }
 return [Math.atan2(loot.y-e.y,loot.x-e.x),speed*1.22]
}

function hunterMotion(r,e,dt,a,d,speed){
 const h=e.hunt,p=r.p,kind=naturalRivals[r.hero].type;
 const wounded=e.hp<e.max*.5,furious=wounded&&(kind==='fury'||e.elite);
 h.hidden=false;
 if(e.dash>0){
  const time=Math.min(dt,e.dash);
  e.dash-=time;
  if(!e.dash){h.rest=.65;h.side*=-1}
  return [e.aim,h.rush*time/dt]
 }
 if(e.warn>0){
  e.warn=Math.max(0,e.warn-dt);
  if(!e.warn){e.dash=h.reach/h.rush;sound('rumble')}
  return [e.aim,0]
 }
 if(h.rest>0){h.rest-=dt;return [a+Math.PI,speed*.36]}
 if(h.thief){
  const choice=forage(r,e,a,speed);
  if(choice)return choice
 }
 e.cast-=dt;
 if(furious){speed*=1.28;e.cast-=dt*.65}
 const side=h.side;
 let turn=0,lead=0,range=126;
 if(kind==='circle'){
  turn=side*(d<96?1.28:.76);range=111
 }else if(kind==='pincer'||kind==='relay'){
  const mate=r.mobs.find(m=>m!==e&&!m.dead&&m.hunt?.group===h.group);
  turn=mate?side*(kind==='pincer'?.98:.57):side*.31;
  if(kind==='relay'&&e.id!==h.group)lead=.46;
  if(mate?.warn>0||mate?.dash>0)turn*=.42;
  range=143
 }else if(kind==='dive'){
  turn=.5*side;range=171;lead=.30
 }else if(kind==='ambush'||kind==='stalk'){
  h.hidden=d>99&&e.cast>-.65;
  turn=(kind==='stalk'?.91:.28)*side;
  speed*=h.hidden?1.22:.85;range=139
 }else if(kind==='perch'||kind==='fury'){
  const homeDist=len(h.homeX-p.x,h.homeY-p.y);
  range=kind==='perch'?158:113;
  if(homeDist>range&&!furious&&e.cast>-.95){
   const x=h.homeX-e.x,y=h.homeY-e.y;
   return [Math.atan2(y,x),len(x,y)>8?speed:.06*speed]
  }
 }else if(kind==='watch'){
  if(p.inv>0&&p.cd>0)return [a+side*(d<107?2.24:1.18),speed*.85];
  range=142
 }else if(kind==='track'){
  lead=.62;range=158;
  a=Math.atan2(p.y-e.y+(p.walk?p.dy*44:0),p.x-e.x+(p.walk?p.dx*44:0))
 }
 if(e.cast<=0&&d<=range){
  if(lead&&p.walk)a=Math.atan2(p.y-e.y+p.dy*r.stats.speed*lead,p.x-e.x+p.dx*r.stats.speed*lead);
  e.move='charge';e.aim=a;e.warn=(r.assist?1.03:.74)+(kind==='dive'?.15:0);
  h.hidden=false;h.reach=Math.min(range+22,d+35);h.rush=(kind==='dive'?340:263)*(r.assist?.82:1);
  e.cast=kind==='fury'?1.42:1.95;
  if(e.elite){
   // A crown calls nearby hunters forward. Never interrupt an existing tell.
   r.wildRivals.call++;
   effect(r,'ring',e,.5,{rad:64,color:'#ffcc68'});
   for(const m of r.mobs)if(m!==e&&m.hunt&&!m.warn&&!m.dash&&dist(e,m)<184){
    m.cast=Math.min(m.cast,e.warn+.36);m.hunt.side=-side
   }
  }
  return [a,0]
 }
 return [a+turn,speed]
}
