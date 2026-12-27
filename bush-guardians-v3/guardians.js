'use strict';
// Time is sampled from the simulation. Animation has no mutable game state.
const guardianArt=(()=>{
 const {cell,blit,ink,ivory,bronze,steel,flame,ruby,shade,jade,bark,honey,moon,ramp}=BushArt;
 const fur=ramp('2d1626 4b2529 6b3931 89503b a56846 c58659 e0a86b ffd793');
 const muzzle=ramp('412335 643134 86493b a46749 c18b5c dfa877 f5ce94 fff3ba');
 function sword(g,x,y,angle,f,fire){
  const {line,poly,tube,gem,ball}=g;
  const u=Math.sin(angle),v=-Math.cos(angle);
  const at=(l,d=0)=>[x+u*l-v*d,y+v*l+u*d];
  tube(bronze,4,...at(-8),...at(10));gem(ruby,...at(-7),2);
  poly(ink,...at(5,-5),...at(33,-4),...at(42),...at(33,4),...at(5,5));
  for(let j=0;j<5;j++){
   const k=(j*7+f*3)%12;
   poly(fire[2+j%2],...at(8+j*4,-3),...at(14+j*4+k,-6-j%3*2),...at(17+j*4,-2))
  }
  poly(fire[4],...at(7,-4),...at(32,-3),...at(41),...at(32,3),...at(7,4));
  poly(fire[6],...at(9,-2),...at(38),...at(9,3));line(ivory,2,...at(11,1),...at(34));
  tube(bronze,4,...at(9,-8),...at(7),...at(9,8));gem(ruby,...at(7),2);
  ball(fur,x,y,5,4);line(muzzle[6],1,x-3,y-2,x+2,y-2)
 }
 function wombat(g,s){
  const {ball,line,box,tube,poly,eye,gem}=g;
  const {f,b,step,lean,back,front,atk,down,blink,silk,metal,accent,skin,evo}=s;
  const y=-46+b,head=lean+(front||back?0:3),cl=step/2;
  // Heavy boots and the two joined, wind-pulled folds of the scarf.
  for(let d of [-1,1]){
   const x=d*10+d*step*.6,heel=-5-Math.max(0,d*step*.45);
   tube(bark,11,d*9,-18+b*.45,x,heel);
   ball(ink,x+2,heel,9,5);ball(fur,x+2,heel-1,8,4,1);
   for(let j=0;j<3;j++)box(muzzle[5],x-1+3*j,heel,2,2)
  }
  const tailY=y+11+cl;
  poly(silk[1],lean,y+10,-19,tailY,-40,tailY-5,-33,tailY+3,-38,tailY+7,-14,y+22);
  line(silk[4],4,0,y+14,-16,tailY+6,-35,tailY-2);line(silk[6],1,-11,y+13,-27,tailY+1);
  ball(ink,lean,y+20,19,17);ball(metal,lean,y+19,18,16);
  for(let j=0;j<3;j++)line(metal[2],2,lean-12,y+19+j*4,lean,y+23+j*4,lean+13,y+18+j*4);
  line(bark[0],5,-12,y+29,2,y+32,13,y+28);gem(accent,4,y+31,3);
  const grip=front?15:18,handY=y+23-atk*5;
  tube(metal,10,lean+12,y+16,grip,handY);
  if(back)sword(g,grip,handY,s.angle,f,s.fire);
  ball(ink,-14+lean,y+18,11,11);ball(metal,-14+lean,y+17,10,10);
  line(metal[6],2,-23+lean,y+16,-18+lean,y+12,-10+lean,y+13,-6+lean,y+18);
  ball(fur,-16+lean,y+26,6,5,1);gem(accent,-15+lean,y+18,3);
  ball(silk,lean,y+12,19,7);line(silk[5],2,-14,y+13,3,y+17,14,y+13);gem(bronze,lean+5,y+17,3);
  for(let d of [-1,1]){
   const x=head+15*d;
   ball(ink,x,y-10,7,8);ball(fur,x,y-11,6,7,1);ball(bark[2],x,y-10,4,5);line(muzzle[6],1,x-3,y-15,x+1,y-16)
  }
  ball(fur,head,y-1,19,15,2);
  for(let j=0;j<8;j++)line(fur[j%2?4:5],1,head-14+j*3,y-9-j%3,head-12+j*3,y-12-j%3);
  if(!back){
   const n=head+(front?0:6);
   for(const d of [-1,1]){
    const x=n+d*(front?10:9);
    ball(bark[2],x,y,4,4);
    eye(x,y,3,null,blink);line(muzzle[6],2,x-3,y-5,x+2,y-5)
   }
   ball(muzzle,n+1,y+6,11,7,1);ball(ink,n+2,y+4,7,5);
   ball('#543339',n+1,y+2,5,2);box('#e4b294',n-1,y+1,4,1);
   line(bark[1],1,n+2,y+9,n+2,y+10,n-2,y+11)
  }else line(silk[4],4,head-14,y+9,head,y+13,head+13,y+10);
  if(!back)sword(g,grip,handY,s.angle,f,s.fire);
  if(evo>=0||skin)gem(accent,head-2,y-12,3)
 }
 function state(id,t,walking,p){
  const dead=p.dead||0,cast=p.cast||0;
  const action=dead?'fall':p.won?'win':p.ascend?'rise':p.dash>0?'dodge':p.flash>.08?'hit':cast>0?'cast':p.swing>0?'strike':walking?'run':'idle';
  const speed=action==='idle'?3:12;
  const part={fall:dead,win:p.won,rise:1-p.ascend,dodge:1-p.dash/.19,hit:1-p.flash/.22,cast:1-cast/.45,strike:1-p.swing/.23};
  let f=part[action]===undefined?Math.floor(t*speed)%8:clamp(Math.floor(part[action]*8),0,7);
  if(p.coarse)f&=6;
  const vertical=walking&&Math.abs(p.dy)>.76&&!['strike','cast'].includes(action);
  const facing=vertical?p.dy<0?'back':'front':'side';
  return {f,action,facing}
 }
 function pose(id,evo,skin,{f,action,facing}){
  const phase=f*Math.PI/4,step=action==='run'?Math.round(7*Math.sin(phase)):0;
  const atk=action==='strike'?Math.sin(Math.PI*(f+1)/9):action==='cast'?1:action==='win'?.7:0;
  const down=action==='fall'?f/7:0;
  const b=Math.round((action==='run'?-2*Math.abs(Math.sin(phase)):Math.sin(phase))+(action==='hit'?3:action==='dodge'?7:action==='cast'?f<2?4:-3:0)+down*12);
  const lean=action==='hit'?-5:action==='dodge'?6:Math.round(atk*3);
  const angle=action==='strike'?[.15,.54,1.11,1.56,1.82,1.38,.87,.56][f]:action==='cast'?[-.08,-.08,1.71,1.85,1.63,1.17,.84,.62][f]:action==='win'?.1:.48+step*.019;
  const metal=skin?bronze:evo===0?steel:evo===1?ruby:evo===2?moon:bronze;
  return {f,b,step,lean,atk,down,angle,action,phase,front:facing==='front',back:facing==='back',blink:action==='idle'&&f===7||down>.4,
   silk:skin?shade:ruby,metal,accent:skin?jade:evo===0?moon:evo===1?flame:evo===2?shade:ruby,evo,skin,fire:evo===2?moon:flame}
 }
 const painters=[wombat];
 function draw(c,id,e,x,y,size,t,walk,dir,p={}){
  if(!painters[id])return false;
  const a=state(id,t,walk,p),skin=!!p.skin;
  const k=['hero',id,e,skin,a.f,a.facing,a.action].join('/');
  const img=cell(k,120,112,103,g=>painters[id](g,pose(id,e,skin,a)));
  c.save();
  if(p.dead)c.globalAlpha*=Math.min(1,(1-p.dead)*3);
  blit(c,img,x,y,size/65,dir);c.restore();return true
 }
 return {draw,state}
})();
