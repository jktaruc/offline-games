'use strict';
// Recipes use the same gift ids as the existing level-up deck. After evolving,
// a guardian's signature weapon can supply one ingredient for free.
const recipes=[
 {name:'Thunderang',icon:'bolt',parts:['returner','spark'],native:[1,2],color:'#8df6ff',detail:'A returning boomerang calls lightning down on nearby foes.'},
 {name:'Toxic Cyclone',icon:'fang',parts:['venom','tide'],native:[3,null],color:'#acff93',detail:'A moving whirlpool draws enemies in and poisons them.'},
 {name:'Inferno Barrage',icon:'ember',parts:['thorn','orbit'],native:[5,null],color:'#ffbd6f',detail:'Three waves of burning quills fan out towards your target.'},
 {name:'Glacial Rupture',icon:'frost',parts:['shale','frost'],native:[0,null],color:'#8cdaff',detail:'A line of ice splits the ground, freezing enemies in its path.'}
];
function fusionSetup(r){
 if(!miniRun(r))r.fusion={active:[],cd:[],wave:r.wave,casts:[]}
}
function hasPart(r,d,i){
 return !!r.buffs[d.parts[i]]||d.native[i]===r.hero
}
function missingParts(r,d){return d.parts.filter((k,i)=>!hasPart(r,d,i))}
function fusionOffer(r){
 const f=r.fusion;
 if(!f||f.active.length>=2||r.evo<0||r.choices.length!==3||![3,6,10,13,17].includes(r.wave))return;
 const need=recipes.filter((d,i)=>!f.active.includes(i)).map(d=>missingParts(r,d)).filter(x=>x.length===1).map(x=>x[0]);
 if(!need.length||need.some(k=>r.choices.includes(k)))return;
 // Leave two normal rolls. A reroll is still a chance to find something else.
 if(f.offered===r.wave)return;
 f.offered=r.wave;
 const k=need[(r.wave+r.hero)%need.length];
 if(rarity(r.choices[2])<3)r.choices[2]=k
}
function fusionCheck(r){
 const f=r.fusion;
 if(!f||r.evo<0)return;
 f.casts=[];f.wave=r.wave;
 let unlocked=[];
 recipes.forEach((d,i)=>{
  if(f.active.length===2||f.active.includes(i)||missingParts(r,d).length)return;
  f.active.push(i);f.cd.push(.8+f.active.length*.7);unlocked.push(d.name)
 });
 if(unlocked.length){
  effect(r,'ascend',r.p,.88,{color:'#93fff2'});sound('clear');
  announce(r,'Weapon evolved · '+unlocked.join(' + '),3)
 }
}
function fusionHint(r,k,evolve=false){
 if(!r.fusion||r.fusion.active.length>=2)return '';
 for(const [i,d] of recipes.entries()){
  if(r.fusion.active.includes(i))continue;
  const need=missingParts(r,d);
  if(evolve?!need.length:need.includes(k)){
   const extra=need.filter(v=>v!==k).map(v=>gifts[v][0]);
   return '<em class="combine">'+(extra.length?'Pair with '+extra[0]:r.evo<0&&!evolve?'At evolution':'Unlock')+' · '+d.name+'</em>'
  }
 }
 return ''
}
function fusionGuide(p){
 return '<p class="atlasintro">Evolve on wave 3. Combine gifts to forge up to two weapons per campaign or Endless run. A guardian with a matching ability supplies that ingredient.</p><div class="grid forge">'+recipes.map((d,i)=>{
  const names=d.parts.map((k,j)=>gifts[k][0]+(d.native[j]!=null?' or '+heroes[d.native[j]].name:''));
  return '<div class="tile" style="--glint:'+d.color+'">'+relic(d.icon)+'<span><b>'+d.name+(p.forged.includes(i)?' ✓':'')+'</b><small>'+names[0]+'<br>+ '+names[1]+'</small><em>'+d.detail+'</em></span></div>'
 }).join('')+'</div>'
}
function fusionLine(r){
 const f=r.fusion;if(!f)return '';
 const made=f.active.map(i=>recipes[i].name);
 const next=recipes.filter((d,i)=>!f.active.includes(i)&&missingParts(r,d).length===1)[0];
 return '<div class="forgeLine">'+(made.length?'<b>'+made.join(' · ')+'</b>':'')+(next&&made.length<2?'<small>'+gifts[missingParts(r,next)[0]][0]+' unlocks '+next.name+(r.evo<0?' after evolving':'')+'</small>':!made.length?'<small>Collect paired gifts to forge a weapon after wave 3.</small>':'')+'</div>'
}
function nearestFusion(r,p,range){
 let target=null,best=range;
 for(const e of r.mobs){
  if(e.dead||e.arm>0||e.dive>0)continue;
  const d=dist(p,e);
  if(d<best){target=e;best=d}
 }
 return target
}
function fusionStep(r,dt){
 const f=r.fusion,p=r.p;
 if(!f)return;
 if(f.wave!==r.wave){f.wave=r.wave;f.casts=[]}
 if(r.buffs.returner&&!f.active.includes(0)&&pulse(r,'returner',4.2,dt)){
  const e=nearestFusion(r,p,264);
  if(e)shoot(r,'boom',Math.atan2(e.y-p.y,e.x-p.x),211,184,3.6,'#5ffde0',true,'returner')
 }
 if(!f.active.length)return;
 for(let j=0;j<f.active.length;j++){
  if((f.cd[j]-=dt)>0)continue;
  const e=nearestFusion(r,p,268);if(!e){f.cd[j]=.26;continue}
  const i=f.active[j],a=Math.atan2(e.y-p.y,e.x-p.x);
  f.cd[j]=[5.1,7.4,6.5,6.1][i];
  f.casts.push({i,x:p.x,y:p.y,ox:p.x,oy:p.y,a,age:0,tick:0,next:0,len:[1.35,2.85,.75,1.14][i],hit:[]})
 }
 if(!f.casts.length)return;
 for(const c of f.casts){
  c.age+=dt;
  const x=Math.cos(c.a),y=Math.sin(c.a),hue=recipes[c.i].color;
  if(c.i===0){
   const q=Math.min(1,c.age/c.len),d=210*Math.sin(Math.PI*q);
   c.x=c.ox+(p.x-c.ox)*q+x*d;c.y=c.oy+(p.y-c.oy)*q+y*d;
   for(const e of r.mobs)if(!e.dead&&e.arm<=0&&dist(c,e)<e.r+16&&!c.hit.includes(e.id)){
    c.hit.push(e.id);hit(r,e,5,60)
   }
   if(c.age>=c.next){const target=nearestFusion(r,c,119);if(target)sparkStrike(r,target,3.4);c.next=c.age+.33}
  }else if(c.i===1){
   c.x=clamp(c.ox+x*63*c.age,50,W-50);c.y=clamp(c.oy+y*63*c.age,70,H-50);
   if(c.age>=c.next){
    c.next+=.46;
    for(const e of r.mobs)if(dist(e,c)<76+e.r&&e.arm<=0&&!e.dead){
     if(!e.boss){e.pushX+=(c.x-e.x)*1.6;e.pushY+=(c.y-e.y)*1.6}
     e.poison=Math.max(2,e.poison);e.potency=Math.max(e.potency,1.12);hit(r,e,1.32)
    }
   }
  }else if(c.i===2&&c.tick<3&&c.age>=c.next){
   c.next+=.22;c.tick++;c.x=p.x;c.y=p.y;
   for(let k=-2;k<=2;k++){
    shoot(r,'quill',c.a+k*.29+(c.tick===2?.13:0),277,209,2.45,hue,false,'barrage');
    r.bullets[r.bullets.length-1].blazing=true
   }
  }else if(c.i===3&&c.age>=c.next&&c.tick<6){
   c.next+=.14;c.tick++;c.x=c.ox+x*38*c.tick;c.y=c.oy+y*38*c.tick;
   effect(r,'ring',c,.32,{rad:42,color:hue});
   for(const e of r.mobs)if(!e.dead&&e.arm<=0&&dist(e,c)<e.r+43&&!c.hit.includes(e.id)){
    c.hit.push(e.id);e.ice=e.boss?.11:1.56;hit(r,e,9,34)
   }
  }
 }
 f.casts=f.casts.filter(c=>c.age<c.len)
}
function fusionDraw(r,t,cam){
 const casts=r.fusion?.casts;if(!casts?.length)return;
 for(const c of casts){
  const d=recipes[c.i],x=Math.round(c.x),y=Math.round(c.y)-11;
  ctx.save();ctx.translate(x,y);
  ctx.globalAlpha=Math.min(1,(c.len-c.age)*4);
  if(c.i===0){
   ctx.rotate(t*21);glow(0,0,25,'#60dbff88');
   for(let j=-1;j<=1;j+=2)for(let k=0;k<6;k++){
    ctx.fillStyle='#154570';ctx.fillRect(k*j*3-3,k*2-8,6,7);ctx.fillStyle=k===5?'#ffcc54':'#9bfeff';ctx.fillRect(k*j*3-2,k*2-7,4,4)
   }
  }else if(c.i===1){
   ctx.scale(1,.78);glow(0,0,70,'#91e87f55');
   for(let k=0;k<3;k++){
    ctx.rotate(2.094);ctx.strokeStyle=k===1?'#c1ff79':'#5deec4';ctx.lineWidth=2;
    ctx.beginPath();
    for(let j=0;j<18;j++){
     const a=t*5+j*.14,b=11+3.36*j;
     ctx.lineTo(Math.round(Math.cos(a)*b),Math.round(Math.sin(a)*b))
    }ctx.stroke()
   }
  }else if(c.i===2){
   for(let j=0;j<7;j++)shine(Math.cos(c.a+j-3)*20,Math.sin(c.a+j-3)*20,3,d.color)
  }else{
   ctx.rotate(c.a);
   for(let j=0;j<c.tick;j++){
    let xx=-j*38;
    for(let k=-1;k<=1;k++){
     const yy=k*13;ctx.fillStyle='#246cad';ctx.fillRect(xx-9,yy-5,13,10);
     ctx.fillStyle='#87defb';ctx.fillRect(xx-6,yy-4,13,8);
     ctx.fillStyle='#f3ffff';ctx.fillRect(xx+2,yy-2,10,4)
    }
   }
  }
  ctx.restore()
 }
}
