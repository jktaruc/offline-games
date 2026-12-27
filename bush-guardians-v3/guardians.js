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
  regalia(g,0,s,head,y-15);if(skin)gem(accent,head-2,y-12,3)
 }
 const snow=ramp('2d2135 594055 886f78 b19da1 d4c4bb f0e7cd fff7de ffffff');
 const blue=ramp('141329 1c214b 28357a 214eb6 2376d6 38a3eb 71e8ff c6ffff');
 const black=ramp('0f0c21 151124 211d32 32283d 47394d 645771 8c7990 b59ba0');
 const fern=ramp('15232d 163538 1e523b 41753e 7c9f3d adc552 e3eb7a fff49c');
 const coats=[fur,honey,snow,bark,steel,fur,black,muzzle,black,honey];
 const scarves=[ruby,jade,blue,moon,fern,ruby,ruby,fern,blue,jade];
 // Material and crest shape are independent. A skin keeps the equipped
 // evolution's profile and replaces only the trim.
 const crests=[[steel,flame,honey],[moon,jade,flame],[blue,moon,flame],
  [fern,moon,shade],[fern,shade,jade],[honey,moon,steel],[ruby,flame,shade],
  [jade,honey,fern],[moon,bronze,blue],[shade,jade,flame]];
 function regalia(g,id,s,x,y){
  const {line,poly,gem}=g,p=s.metal,a=s.accent;
  if(s.evo<0)return;
  if(s.evo===0){
   // Riveted circlet with swept-back, hammered leaf guards.
   for(let d of [-1,1]){
    poly(p[2],x+d*6,y+4,x+d*19,y-8,x+d*15,y+3,x+d*10,y+5);
    line(p[6],2,x+d*6,y+3,x+d*17,y-6)
   }
   line(p[4],4,x-14,y+1,x,y+4,x+14,y+1)
  }else if(s.evo===1){
   for(let d=-1;d<2;d++){
    const n=x+d*8;
    poly(a[3],n-5,y+5,n+3*d,y-10+Math.abs(d)*4,n+5,y+5);
    poly(a[6],n-4,y+3,n+3*d,y-10+Math.abs(d)*4,n,y+3)
   }
   line(p[6],2,x-12,y+4,x+12,y+4)
  }else{
   for(let i=0;i<5;i++){
    const u=x-6-i*2,v=y+3-i*2;
    poly(a[3],u+4,v+3,u-16,v-5+i,u-5,v+5);
    line(a[6],2,u+2,v+3,u-12,v-3+i)
   }
   line(p[5],3,x-13,y+2,x+3,y+5,x+13,y+2)
  }
  gem(a,x,y+3,3)
 }
 function spikes(g,x,y,p,t){
  for(let j=0;j<21;j++){
   const a=1.09+j*.188,r=25+4*Math.sin(j*5)+t;
   const point=(l,k)=>[x+Math.cos(a)*l-Math.sin(a)*k,y+Math.sin(a)*l+Math.cos(a)*k];
   g.poly(ink,...point(10,-6),...point(r+2,0),...point(10,6));
   g.poly(p[3],...point(10,-5),...point(r,0),...point(10,5));
   g.line(p[6],2,...point(16,-1),...point(r,0));g.line(ivory,1,...point(r-4,0),...point(r,0))
  }
 }
 function wing(g,x,y,side,p,s){
  const lift=9*Math.sin(s.phase)+(s.atk*20)+s.down*20,d=side;
  for(let i=0;i<6;i++){
   const dx=x+d*(33-i*3),dy=y-lift+6*i-4,shade=s.evo===2?flame:p;
   g.poly(ink,x,y-6,dx,dy-1,dx-5*d,dy+5,x,y+14);
   g.poly(shade[6-i%3],x,y-5,dx-d,dy,dx-6*d,dy+4,x,y+11);
   g.line(shade[7],1,x,y+i,dx-3*d,dy)
  }
  g.ball(s.silk,x+d*4,y,9,7);g.line(bronze[6],2,x-5*d,y,x+3*d,y+4,x+11*d,y+2)
 }
 function animal(g,s,id){
  const {ball,line,box,poly,tube,gem,eye}=g;
  const {phase,action,front,back,atk,step,lean,metal,accent,silk,blink}=s;
  const roo=id===1,bird=id===2,cass=id===8,plat=id===3,koala=id===4,quill=id===5,devil=id===6,quokka=id===7,tiger=id===9;
  const fur=coats[id],walking=action==='run',sway=Math.sin(phase);
  const leap=walking?Math.max(0,sway)*(roo?10:quokka?4:0):0;
  const lift=bird?4+3*sway:leap;
  const b=s.b-lift,base=-24+b+(plat?4:cass?-4:0);
  const x=lean+(front||back?0:cass?9:plat?8:4),y=base-(cass?29:plat?15:18)+(bird?0:koala?1:0);
  const n=x+(front||back?0:5),ear=walking?sway*3:Math.sin(phase);
  if(quill&&action==='dodge'){
   spikes(g,0,-23,s.evo===1?moon:honey,1);ball(fur,0,-23,17,17);
   for(let i=0;i<4;i++)gem(silk,Math.cos(phase+i*1.57)*12,-23+Math.sin(phase+i*1.57)*12,3);
   return
  }
  // Independent tail joints. A hopping roo balances on its tail between landings.
  if(roo||tiger||devil||quokka){
   const v=base+10+ear*2;
   tube(fur,roo?11:6,0,base+4,-17,base+10,-30,v);
   tube(fur,roo?7:4,-28,v,-39,v-(roo?0:10),-48,v-(roo?6:13)-ear*2);
   line(fur[6],1,-12,base+6,-26,v-3,-38,v-(roo?2:11));
   if(tiger)for(let j=0;j<4;j++)line(black[1],3,-15-j*5,v-3,-13-j*5,v+2)
  }
  if(plat){
   tube(bark,13,-5,base+4,-30,base+7);ball(fur,-32,base+4+ear*2,18,10,2);
   for(let j=0;j<3;j++)line(bark[5],1,-47+j*3,base+3+ear*2,-33+j*3,base+ear*2)
  }
  if(quill)spikes(g,-11,base-7,s.evo===1?moon:honey,s.atk*4);
  const leg=bird?bronze:cass?steel:fur;
  for(const d of [-1,1]){
   const kick=cass&&d===1?atk:0,stride=roo?sway*(walking?8:0):d*step*(cass?1.45:.77);
   const px=d*9+stride+kick*19,py=-5-lift-Math.max(0,stride*.57)-kick*14;
   tube(leg,cass?6:9,d*8,base+6,px-3,py-6,px,py);
   if(roo)ball(fur,px-4,py-8,7,9,1);
   ball(plat?bronze:leg,px+3,py,roo?11:7,4);
   for(let j=0;j<3;j++)line(cass?ivory:leg[6],2,px+j*3,py-1,px+2+j*3,py+2)
  }
  const wind=ear*2-5*atk;
  if(!bird&&!quill){
   poly(silk[1],lean,base-11,-15,base-8,-37,base+4+wind,-28,base+3+wind,-33,base+10+wind,lean,base+11);
   line(silk[4],4,-9,base-5,-22,base+2+wind,-30,base+4+wind);
   line(silk[6],1,-8,base-8,-26,base+wind)
  }
  if(bird)wing(g,lean+9,base,1,fur,s);
  ball(fur,lean,base+2,plat?20:16,15,2);
  ball(back?silk:metal,lean,base+3,15,12);
  line(bark[1],5,lean-10,base-5,lean+9,base+12);
  line(bronze[6],1,lean-8,base-6,lean+11,base+10);
  if(devil)line(snow[5],4,-12,base-3,lean,base+6,13,base-4);
  if(tiger)for(let i=0;i<3;i++)line(black[2],3,-11+i*5,base-4,-8+i*5,base+7);
  if(quokka){ball(bark,-13,base+1,9,10);ball(bronze,-15,base-2,7,6);ball(bark,-15,base-2,4,4)}
  if(bird)wing(g,lean-9,base,-1,fur,s);
  else if(cass){
   for(let i=0;i<7;i++)poly(black[3+i%3],-2,base-9,-15-i*2,base+i*3,-8,base+9);
   tube(blue,12,lean,base-3,x,y);tube(ruby,5,x+2,y+5,x-4,base-6,x+2,base+2)
  }else{
   const hx=lean+16+atk*8,hy=base+6-atk*8;
   tube(metal,8,lean+11,base-5,hx,hy);ball(metal,lean-13,base-1,8,8);
   ball(fur,lean-14,base+7,5,5);gem(accent,lean-13,base-1,3);
   if(roo){
    const a=atk*1.48+step*.035;
    tube(bronze,6,hx+Math.sin(a)*17,hy-Math.cos(a)*17,hx,hy,hx+16*Math.cos(a),hy+16*Math.sin(a));
    line(ivory,2,hx+Math.sin(a)*15-1,hy-Math.cos(a)*15,hx-1,hy,hx+14*Math.cos(a),hy+14*Math.sin(a))
   }else if(koala||quokka){
    tube(bark,4,hx-4,base+18,hx+3,base-13,hx+8,base-21);
    gem(accent,hx+6,base-20,5);
    if(koala)for(let i=0;i<4;i++)poly(fern[4+i%3],hx+6,base-22,hx+1+i*5,base-38+i*3,hx+10,base-25);
    else for(let i=0;i<8;i++){let a=i*Math.PI/4+phase*.25;line(honey[6],2,hx+6+7*Math.cos(a),base-20+7*Math.sin(a),hx+6+11*Math.cos(a),base-20+11*Math.sin(a))}
   }else if(plat){
    ball(jade,hx+4,hy,7,8);box(jade[5],hx+1,hy-10,7,6);box(bronze[6],hx,hy-11,9,3);ball(snow[6],hx+2,hy-3,2)
   }else if(devil||tiger||quill){
    for(let i=-1;i<=1;i++)poly(tiger?jade[6]:ivory,hx,hy+4*i-3,hx+14+atk*5,hy+4*i-5,hx+5,hy+4*i+2)
   }
   ball(fur,hx,hy,5,4)
  }
  ball(silk,lean,base-5,17,6);line(silk[6],2,lean-13,base-5,lean+1,base-1,lean+13,base-5);gem(accent,lean+3,base,3);
  if(roo||tiger||devil||koala||quokka)for(let d of [-1,1]){
   const xx=x+d*(koala?16:11);
   if(roo||tiger){
    const top=y-(roo?29:17)+ear*d;
    poly(ink,xx-6,y-8,xx+5*d,top-3,xx+6,y-7);
    poly(fur[5],xx-5,y-7,xx+5*d,top,xx+5,y-6);
    line(bark[2],3,xx,y-7,xx+4*d,top+5)
   }else{
    ball(fur,xx,y-10,koala?11:7,koala?11:8,2);ball(devil?ruby:bark,xx,y-10,koala?7:4,koala?7:5);
    if(koala)for(let j=0;j<7;j++)line(snow[4+j%3],2,xx+d*7,y-15+2*j,xx+d*12,y-16+2*j)
   }
  }
  if(bird){
   for(let j=0;j<6;j++){
    const h=13+j*2+atk*6;
    poly(honey[3],x-8,y-5,x-24+j*5+ear,y-h-3,x-13+j*4,y-7);
    line(flame[6],3,x-6+j*2,y-8,x-13+j*3,y-13,x-23+j*5+ear,y-h)
   }
  }
  if(cass){
   poly(bark[2],x-12,y,x-9,y-24+ear,x,y-20,x+10,y-5);
   line(bronze[5],3,x-9,y-9,x-8,y-21+ear,x-3,y-18,x+8,y-5);
   line(bronze[7],1,x-6,y-17+ear,x-3,y-10)
  }
  const cheek=cass?blue:fur;
  ball(cheek,x,y,cass?12:quill?14:17,cass?10:14,1.6);
  if(tiger){
   for(let j=-1;j<=1;j++)poly(black[2],x+5*j-2,y-13,x+5*j+2,y-13,x+5*j,y-5);
   line(jade[6],2,x-12,y+3,x-7,y+5)
  }
  if(!back){
   if(!plat&&!bird&&!cass&&!quill&&!koala)ball(muzzle,n,y+6,11,6);
   for(let d of [-1,1]){
    if(!front&&d>0&&(cass||bird||quill))continue;
    let xx=n+d*(cass||bird?4:8);
    eye(xx,y-1,3,null,blink);
    line(devil?ruby[5]:cheek[6],2,xx-3,y-6-d,xx+3,y-6+d)
   }
   if(bird||cass){
    const end=n+(front?4:cass?19:13);
    poly(ink,n-2,y,n+5,y-4,end,y+4,end-3,y+(cass?5:11),n+1,y+6);
    line(steel[5],2,n,y,n+5,y-2,end-1,y+4);
    if(bird)ball(honey[6],n-10,y+4,4,2)
   }else if(plat){
    ball(bronze,n+4,y+6,16,6);line(ink,1,n-8,y+8,n+5,y+10,n+17,y+8);
    box(ink,n+8,y+3,2,1);box(ink,n+4,y+3,2,1)
   }else if(quill){
    tube(bark,6,n,y+2,n+(front?2:18),y+10);ball(ink,n+(front?2:18),y+10,3)
   }else{
    const snout=n+(front?0:roo||tiger?6:2);
    if(roo||tiger)ball(muzzle,snout,y+4,9,5);
    ball(ink,snout,y+3,koala?5:4,koala?8:3);box(steel[5],snout-2,y+(koala?-2:1),3,2);
    if(devil){ball(ink,snout,y+9,10,3+atk*2);for(let j of [-1,1])line(ivory,2,snout+6*j,y+6,snout+6*j,y+10)}
    if(quokka)line(ink,2,n-6,y+7,n+1,y+10,n+7,y+6)
   }
  }else line(cheek[5],2,x-9,y-4,x-4,y-9,x+4,y-7);
  if(quokka)for(let k=0;k<5;k++)ball(k%2?fern:honey,x-14+k*3,y-12+k%2,3);
  regalia(g,id,s,x,y-14)
 }

 const turns=new WeakMap();
 const cadence=[11,13,15,10,9,10,16,14,13,14];
 function state(id,t,walking,p){
  const dead=p.dead||0,cast=p.cast||0;
  const action=dead?'fall':p.won?'win':p.ascend?'rise':p.dash>0?'dodge':p.flash>.08?'hit':p.flash>0?'stagger':cast>0?'cast':p.swing>0?'strike':walking?'run':'idle';
  const speed=action==='idle'?3:cadence[id];
  const part={fall:dead,win:p.won,rise:1-p.ascend/1.1,dodge:1-p.dash/.19,hit:(.22-p.flash)/.14,stagger:1-p.flash/.08,cast:1-cast/.45,strike:1-p.swing/.23};
  let f=part[action]===undefined?Math.floor(t*speed)%8:clamp(Math.floor(part[action]*8),0,7);
  if(p.coarse)f&=6;
  const vertical=Math.abs(p.dy)>.76&&!['strike','cast'].includes(action);
  const facing=vertical?p.dy<0?'back':'front':'side';
  return {f,action,facing}
 }
 function pose(id,evo,skin,{f,action,facing}){
  const phase=f*Math.PI/4,step=action==='run'?Math.round(7*Math.sin(phase)):0;
  const atk=action==='strike'?Math.sin(Math.PI*(f+1)/9):action==='cast'?[.15,.45,.9,1,1,.84,.6,.3][f]:action==='win'?f/8:action==='rise'?Math.sin(Math.PI*f/7):0;
  const down=action==='fall'?f/7:0;
  const b=Math.round((action==='run'?-2*Math.abs(Math.sin(phase)):Math.sin(phase))+(action==='hit'?3:action==='dodge'?7:action==='cast'?f<2?4:-3:0)+down*12-(action==='rise'?atk*8:0));
  const lean=action==='hit'?-Math.max(2,6-f):action==='stagger'?Math.round(-2+2*f/7):action==='dodge'?6:action==='fall'?-6*down:Math.round(atk*(id===6?8:3));
  const angle=action==='strike'?[.15,.54,1.11,1.56,1.82,1.38,.87,.56][f]:action==='cast'?[-.08,-.08,1.71,1.85,1.63,1.17,.84,.62][f]:action==='win'?.1:.48+step*.019;
  const metal=skin?bronze:evo>=0?crests[id][evo]:[bronze,bark,blue,bark,fern,bronze,steel,honey,steel,steel][id];
  return {f,b,step,lean,atk,down,angle,action,phase,front:facing==='front',back:facing==='back',blink:action==='idle'&&f===7||down>.4,
   silk:skin?shade:evo>=0?metal:scarves[id],metal,accent:skin?jade:evo>=0?crests[id][evo]:scarves[id],evo,skin,fire:evo===2?moon:flame}
 }
 const painters=heroes.map((_,i)=>i?(g,s)=>animal(g,s,i):wombat);
 function frame(id,e,skin,a){
  const k=['hero',id,e,skin,a.f,a.facing,a.action].join('/');
  return cell(k,136,128,104,g=>painters[id](g,pose(id,e,skin,a)))
 }
 function draw(c,id,e,x,y,size,t,walk,dir,p={}){
  if(!painters[id])return false;
  const a=state(id,t,walk,p),skin=!!p.skin;
  if(p.anchor){
   const prior=turns.get(p.anchor);
   if(!prior||prior.dir!==dir||t<prior.time)turns.set(p.anchor,{time:t,dir,changed:!!prior});
   const now=turns.get(p.anchor);
   if(now.changed&&t-now.time<.068&&a.action==='run'&&a.facing==='side')a.facing='front'
  }
  const img=frame(id,e>=0&&e<3?e:-1,skin,a);
  c.save();
  if(p.dead)c.globalAlpha*=Math.min(1,(1-p.dead)*3);
  const z=size/[65,71,75,51,62,56,61,61,76,62][id];
  if(p.outline)battleArt.outlined(c,img,x,y,z,dir,p.flash,t);
  else blit(c,img,x,y,z,dir);
  c.restore();return true
 }
 return {draw,state,frame,cadence}
})();
