// The north-bank extension stops at Victoria Road. The road ends at
// O'Connell Street. Keep the original park and the roost to its west open.
import data from './north-data.js?v=074d5472e3';
const west=data.border[0][0];
export function victoriaZ(x) {
  const p=data.border;
  for(let i=1;i<p.length;i++){
    const [a,b]=p[i-1], [c,d]=p[i];
    if(x<=c)return b+(d-b)*Math.max(0,x-a)/(c-a);
  }
  return p[p.length-1][1];
}
// Positive on the playable side of the L, negative over the road.
export function clearance(x,z) {return Math.max(west-x,z-victoriaZ(x));}
export function constrainNorth(p) {
  if(p.x<west||p.z>0)return false;
  const limit=victoriaZ(p.x);
  if(p.z>=limit)return false;
  // The nearer arm also keeps old saved positions on this side of the line.
  if(p.x-west<limit-p.z)p.x=west-.05;
  else p.z=limit+.05;
  return true;
}
export function steerNorth(a,dt){
  const p=a.pos;
  if(p.x<west-42||p.z>0)return;
  const d=clearance(p.x,p.z), flight=a.state==='fly';
  const range=Math.min(39,Math.max(13,a.speed*1.25));
  if(d>range)return;
  const nearWest=p.x<west && p.z<victoriaZ(p.x);
  const out=nearWest?-Math.sin(a.yaw):Math.cos(a.yaw)-.14*Math.sin(a.yaw);
  if(constrainNorth(p)){
    if(a.state==='approach')a.act('abort');
    p.y=Math.max(p.y,a.env.floor(p.x,p.z)+.3);
  }
  if(!flight||out<-.34)return;
  // Blend toward a safe heading along the verge before reaching the hard stop.
  const safe=nearWest?1.9:(Math.sin(a.yaw)<-.15?-2.26:2.26);
  const delta=Math.atan2(Math.sin(safe-a.yaw),Math.cos(safe-a.yaw));
  a.yaw+=delta*Math.min(1,dt*(1+5*Math.max(0,1-d/range)));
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
