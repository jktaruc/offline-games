import {west, kerb, victoriaZ, constrainNorth} from '../../shared/ronin-parramatta/north-edge.js';
export {victoriaZ, constrainNorth, clearance, drawDistrict} from '../../shared/ronin-parramatta/north-edge.js';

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
