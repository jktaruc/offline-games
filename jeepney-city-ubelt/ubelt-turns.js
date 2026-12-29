/* University Belt driving aids. The road graph and stop IDs stay unchanged. */
((root,make)=>{const api=make();if(typeof module==='object')module.exports=api;else root.UBeltTurns=api;})(globalThis,()=>{
 // Infill a narrow seam between the mapped España slip and Lerma approach.
 // This is a preview junction detail, not a claim about the real curb or traffic rules.
 const seam=[-313.8,341.1,1.34];
 const onSeam=(x,z)=>(x-seam[0])**2+(z-seam[1])**2<seam[2]**2;
 const profiles=[
  {route:0,name:'Lerma',kind:'around',node:[-315.3,348.6],limit:18,
   points:[[-308.479,338.49],[-310.848,340.772],[-312.632,342.546],[-314.239,344.19],[-315.488,346.112],[-316.096,348.322],[-316,350.611],[-315.209,352.763],[-313.8,354.571],[-311.905,355.862],[-309.708,356.513],[-307.417,356.462],[-305.248,355.713],[-303.061,353.969],[-301.382,351.37],[-299.939,348.308],[-299.077,346.51]]},
  {route:4,name:'Loyola',kind:'right',node:[202.9,100.4],limit:14,
   points:[[191.745,92.082],[193.106,93.545],[195.216,95.812],[196.821,97.28],[198.727,99.324],[199.748,101.889],[199.732,104.65],[198.682,107.203],[197.24,108.809]]},
 ];
 function attach(routes,C){
  for(const p of profiles){
   const R=routes[p.route], at=R.segs.find(s=>Math.hypot(s.a.x-p.node[0],s.a.z-p.node[1])<.08);
   if(!at)throw new Error('Turn guide needs its mapped junction: '+p.name);
   const first=p.points[0], entry=C.routeNear(R,...first).s;
   const segs=C.segments(p.points.map(q=>[q,p.name]),false);
   R.guides=[{...p,s:at.s0,entry,segs}];
  }
 }
 function cue(R,p,near,C){
  for(const g of R.guides||[]){
   if(Math.hypot(p.x-g.node[0],p.z-g.node[1])>78)continue;
   const aim=near&&((g.entry-near.s+R.LEN)%R.LEN);
   let trace=null;
   for(const seg of g.segs){
    const q=C.projection(p.x,p.z,seg);
    if(!trace||q.d2<trace.d2)trace=q;
   }
   const align=Math.sin(p.h)*trace.seg.dx+Math.cos(p.h)*trace.seg.dz;
   if(trace.d2<3.1**2&&align>.33)return {...g,metres:0,inside:true};
   if(aim!=null&&aim<=44&&near.align>.44)return {...g,metres:Math.round(aim),inside:false};
  }
  return null;
 }
 return {seam,onSeam,profiles,attach,cue};
});
