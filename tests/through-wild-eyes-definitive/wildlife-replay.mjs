// Scrub a recorded sequence of player mesh deformations out of order.
import {Scene} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {portrait} from '../../through-wild-eyes-definitive/js/portrait.js';
import assert from 'node:assert/strict';
for(const id of ['flyingfox','cockatoo']){
 const rig=portrait(new Scene(),{id});
 const watched=[];
 rig.root.traverse(o=>{ if(o.isMesh && (o.name==='patagium'||o.name==='Pip crest'||o.parent?.name==='Pip crest'))watched.push(o.geometry.attributes)});
 const frames=[];
 const take=a=>watched.map(g=>g[a].array.slice());
 const contact={radius:.026,heading:-.25,slope:.11};
 for(let i=0;i<600;i++){
   const t=i/60;
   const fly=(t>=1.1&&t<3.7)||t>9,rest=!fly;
   const food=t>4.35&&t<6.9 ? Math.min(1,(6.9-t)*3) : 0;
   rig.pose({dt:1/60,time:t,wind:3.3,rest,mode:fly?'fly':fox?'hang':'perch',
     speed:fly?7.2:0,flapping:fly&&t<2.9,roll:fly?.16*Math.sin(t*3):0,pitch:0,
     contact:rest?contact:null,eta:fly&&t<3.7?3.7-t:Infinity,
     flare:fly&&t>3.2&&t<3.7?(t-3.2)*2:0,feed:food,chew:food,foodKind:fox?'fig':'gumnut',
     oneFoot:t<.8,dayRoost:t>7.4,heat:.99,call:+(t>7&&t<7.34),wet:+(t>8)});
   if(i%15===0)frames.push({pose:rig.captureBend(),aux:rig.captureClaws(),position:take('position'),normal:take('normal')});
 }
 let components=0,max=0;
 // Only test the deformers controlled by showBend. Digits/morph weights
 // are separately restored in the game via tour.Track.
 for(let i=0;i<frames.length;i++) {
   const f=frames[(i*13)%frames.length];
   rig.showBend(f.pose,f.aux);
   for(let j=0;j<watched.length;j++){
     const g=watched[j];
     for(const key of ['position','normal']){
       const a=f[key][j],b=g[key].array;
       for(let k=0;k<a.length;k++)max=Math.max(max,Math.abs(a[k]-b[k]));
       components+=a.length;
     }
   }
 }
 console.log(id,{frames:frames.length,components,max});
 assert(components>0 && max<1e-5)
}
