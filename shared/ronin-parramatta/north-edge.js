// The north-bank extension stops at Victoria Road. The road ends at
// O'Connell Street. Keep the original park and the roost to its west open.
import data from './north-data.js';
// The data describes the centre stripe. The road surface is 16.8 m wide.
// Allow for the gradient of its centre line and a spread wing at the junction.
export const west=data.border[0][0]-1, kerb=8.55;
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
