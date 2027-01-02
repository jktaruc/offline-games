// The north-bank extension stops at Victoria Road. The road ends at
// O'Connell Street. Keep the original park and the roost to its west open.
import data from './north-data.js?v=92422ff06f';
// The data describes the centre stripe. The road surface is 16.8 m wide.
// Allow for the gradient of its centre line and a spread wing at the junction.
const west=data.border[0][0]-1, kerb=8.55;
export function victoriaZ(x) {
  const p=data.border;
  for(let i=1;i<p.length;i++){
    const [a,b]=p[i-1], [c,d]=p[i];
    if(x<=c)return b+(d-b)*Math.max(0,x-a)/(c-a);
  }
  return p[p.length-1][1];
}
// Positive on the playable side of the L, negative over the road.
export function clearance(x,z) {return Math.max(west-x,z-victoriaZ(x)-kerb);}
export function constrainNorth(p) {
  if(p.x<west||p.z>0)return false;
  const limit=victoriaZ(p.x)+kerb;
  if(p.z>=limit)return false;
  // The nearer arm also keeps old saved positions on this side of the line.
  if(p.x-west<limit-p.z)p.x=west-.05;
  else p.z=limit+.05;
  return true;
}
export function steerNorth(a,dt){
  const p=a.pos;
  if(p.x<west-42||p.z>0)return;
  if(constrainNorth(p)){
    if(a.state==='approach')a.act('abort');
    const floor=a.env.floor(p.x,p.z,p.y);
    p.y=a.state==='ground'?floor:Math.max(p.y,floor+.3);
  }
  if(a.state!=='fly')return;
  const westGap=west-p.x, roadGap=p.z-victoriaZ(p.x)-kerb;
  const d=Math.max(westGap,roadGap),range=Math.min(39,Math.max(13,a.speed*1.45));
  if(d>range)return;
  const sin=Math.sin(a.yaw),cos=Math.cos(a.yaw);
  // Use the normal of the nearer usable exit. Northbound flight west of
  // the junction (the stadium and roost side) must remain unobstructed.
  const nearWest=westGap>roadGap;
  if((westGap>0 && sin>=0) || (nearWest && roadGap>0 && cos-.14*sin<=0))return;
  if((nearWest?-sin:cos-.14*sin)<-.34)return;
  const safe=nearWest?(cos>.15?1.12:2.02):(sin<-.15?-2.26:2.26);
  const delta=Math.atan2(Math.sin(safe-a.yaw),Math.cos(safe-a.yaw));
  // Limit the angular velocity even on a slow frame. Give a gentle bank
  // to a forced turn so the body and chase camera follow the same curve.
  const rate=Math.max(-3,Math.min(3,delta*(1+4*(1-d/range))));
  a.yaw+=rate*dt;
  if(a.F?.bank)a.roll+=(rate*.22*a.F.bank-a.roll)*(1-Math.exp(-5*dt));
  a.turningBack=true;
}
export function drawDistrict(ctx,project,fill,scale){
  fill(data.square,'#759963');
  for(const [, ,p] of data.buildings)fill(p,'#85817d');
  fill(data.stadium,'#efece3');
  fill(data.pitch,'#437550');
  fill(data.cathedral,'#b07b49');
  ctx.save();
  ctx.beginPath();
  for(const [i,[x,z]] of data.border.entries()){
    const q=project(x,z);
    if(i)ctx.lineTo(...q);else ctx.moveTo(...q);
  }
  ctx.strokeStyle='#866850';ctx.lineWidth=Math.max(1,scale*13);ctx.stroke();
  ctx.restore();
}
