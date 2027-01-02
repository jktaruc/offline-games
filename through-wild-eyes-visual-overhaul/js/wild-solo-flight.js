// Each target is an actual bark grip or dry ground within a feeding patch.
// Keep these transient. A new quality preset may have different branch geometry.
import {closed,distance,inRange,usableFood} from './wild-goals.js?v=e11ea1f38f';
import {disturbance} from './wild-scout.js?v=e11ea1f38f';

function reserved(a) {
  if (a?.state==='approach') return a.approachTarget;
  return a?.state==='fly' ? null : a;
}
function crowded(other,pos,margin,site) {
  return !!other?.pos && (site && site.id===other.site?.id || pos.distanceToSquared(other.pos)<margin*margin);
}
function grip(g,tree,near,avoid) {
  const E=g.env,a=g.animal,k=a.contact,origin=E.trees[tree];
  if (!origin || closed(g,tree) || g.eco.threats.some(t=>t.kind==='crew' && distance(t,origin)<t.r+3)) return null;
  const player=reserved(a),guest=reserved(avoid);
  const beside=guest?.site?.tree===tree ? guest : player?.site?.tree===tree ? player : null;
  const yaw=beside?.yaw??beside?.site.yaw;
  let pick=null,cost=Infinity;
  for (const s of E.branches.siblings({tree,id:-1})) {
    const p=s[k];
    if (s.hollow || s.r<.012 || s.height<=3 || !inRange(g,p) ||
        crowded(player,p,.72,s) || crowded(guest,p,.72,s) ||
        E.floor(p.x,p.z)>p.y-1 || E.roofAt(p.x,p.z)>p.y-1) continue;
    // Side by side, at a similar height. A perch directly behind the parent's
    // back would hide the reunion from the chase camera.
    let score;
    if (beside) {
      const v=beside.pos,d=p.distanceTo(v);
      const lateral=Math.abs(Math.cos(yaw)*(p.x-v.x)-Math.sin(yaw)*(p.z-v.z));
      score=Math.abs(d-.95)+1.3*(d-lateral)+1.1*Math.abs(v.y-p.y);
    } else {
      score=distance(near,p)+.38*Math.abs((near.y??origin.y+7)-p.y);
    }
    score+=Math.max(0,1.6-distance(p,origin));
    if (score<cost) {pick=s;cost=score;}
  }
  return pick ? {state:k==='top'?'perch':'hang',pos:pick[k],site:pick,yaw:pick.yaw} : null;
}

export function homeStop(g,near,avoid=null) {
  const p=near?.pos||near;
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return null;
  const a=reserved(g.animal),preferred=near.site||((a?.site && distance(a.pos,p)<5)?a.site:null);
  if (preferred) {
    const stop=grip(g,preferred.tree,p,avoid);
    if (stop) return stop;
  }
  const E=g.env;
  const trees=E.branches.treesNear(p.x,p.z,70)
    .sort((x,y)=>distance(E.trees[x],p)-distance(E.trees[y],p));
  for (const tree of trees) {
    if (tree===preferred?.tree) continue;
    const stop=grip(g,tree,p,avoid);
    if (stop) return stop;
  }
  return null;
}

export function foodStop(g,n,avoid=null) {
  const a=g.animal,E=g.env;
  if (n?.kind!==(a.contact==='top'?'lawn':'blossom') || !usableFood(g,n) || disturbance(g,n)) return null;
  if (n.kind==='blossom') return grip(g,n.tree,n,avoid);
  const player=reserved(a),guest=reserved(avoid);
  const nextTo=[guest,player].find(o=>o?.state==='ground' && distance(o.pos,n)<n.r);
  const origin=nextTo?.pos||n;
  for (let i=-1;i<8;i++) {
    const angle=(nextTo?.yaw??a.yaw)+i*Math.PI/4;
    const x=origin.x+(i<0?0:1.12*Math.cos(angle)),z=origin.z-(i<0?0:1.12*Math.sin(angle));
    const pos=a.pos.clone().set(x,E.floor(x,z),z);
    if (distance(n,pos)>=n.r || crowded(player,pos,.9) || crowded(guest,pos,.9) ||
        !inRange(g,pos) || E.overWater(x,z) || E.roofAt(x,z)>-Infinity ||
        E.branches.treesNear(x,z,1.2).length || Math.abs(pos.y-n.y)>.8) continue;
    // The ground motor resolves fences and other low colliders on the
    // first standing frame. Skip a point that would push the bird away.
    const probe={x,z};
    E.col?.resolve(probe,.15);
    if (distance(probe,pos)>.01) continue;
    return {state:'ground',pos};
  }
  return null;
}

function landed(a,stop) {
  return !!stop && a.state===stop.state && (stop.site ?
    a.site?.id===stop.site.id : a.pos.distanceToSquared(stop.pos)<.16);
}

const assisted={assist:true};

// Feed the existing flight, approach and landing motors. Changing destination
// aborts an old approach without moving the animal to its new destination.
export class SoloFlight {
  constructor(g,follower) {
    this.g=g;
    this.follower=follower;
    this.input={x:0,y:0,flap:false};
  }
  go(dt,stop) {
    const g=this.g,m=this.follower,a=m.a,I=this.input;
    if (!(dt>0)) return false;
    if (stop && ((stop.site && closed(g,stop.site.tree)) ||
        crowded(reserved(g.animal),stop.pos,.55,stop.site))) stop=null;
    I.x=I.y=0;I.flap=false;
    if (a.state==='approach' && (!stop || a.approachTarget.site?.id!==stop.site?.id ||
        a.approachTarget.pos.distanceToSquared(stop.pos)>.01)) a.act('abort');
    if (stop && !landed(a,stop) && a.state!=='fly' && a.state!=='approach') {
      if (a.state==='ground' && a.F.groundTakeoff) I.flap=true;
      else a.act('takeoff');
    }
    if (a.state==='fly' && stop) {
      const p=stop.pos,dx=p.x-a.pos.x,dz=p.z-a.pos.z,d=Math.hypot(dx,dz);
      if (d<22 && Math.abs(p.y-a.pos.y)<Math.max(5.5,d*.65)) {
        if (stop.site) a.act('perchAt',{site:stop.site});
        else a.act('landAt',{pos:p});
      } else {
        const E=g.env;
        // Aim slightly into a crosswind. Fly above the terrain, then
        // shed height before committing to the normal landing curve.
        const lead=Math.min(3,d/a.F.cruise)*.6;
        const delta=Math.atan2(E.wind.x*lead-dx,E.wind.z*lead-dz)-a.yaw;
        I.x=-Math.atan2(Math.sin(delta),Math.cos(delta))*1.8;
        const floor=E.floor(a.pos.x,a.pos.z);
        const clearance=Math.min(20,4+(d-26)*.32);
        const altitude=d<26 ? p.y+1.5 : Math.max(floor+clearance,p.y+1.5);
        I.y=(altitude-a.pos.y)*.19;
        I.flap=I.y>-.2 || a.speed<a.F.min+1;
        m.flown+=a.speed*dt;
      }
    }
    m.t+=dt;
    a.update(dt,I,assisted);
    a.animate(dt,false);
    a.events.length=0;
    return landed(a,stop);
  }
}

// When the only remaining full-size grip is on the far side of the tree,
// find a third, smaller foothold on the same piece of wood. Probe the real
// bark on either side of the claws. Reserve this transient site for AI only.
import {branchSampler} from './ronin-wildlife/bark.js?v=e11ea1f38f';
export function kinStop(g,parent){
  const a=g.animal,k=a.contact,B=g.env.branches;
  const fallback=homeStop(g,parent,parent);
  if(!parent?.site || !a.site || parent.site.tree!==a.site.tree ||
      a.pos.distanceTo(parent.pos)>3.5 || closed(g,a.site.tree))return fallback;
  const dx=Math.cos(a.yaw),dz=-Math.sin(a.yaw);
  const sideways=(p,q)=>Math.abs(dx*(p.x-q.x)+dz*(p.z-q.z));
  const grade=p=>{
    const apart=Math.min(sideways(p,parent.pos),sideways(p,a.pos));
    return Math.max(p.distanceTo(a.pos),p.distanceTo(parent.pos))+
      Math.abs(p.y-(a.pos.y+parent.pos.y)/2)+6*Math.max(0,.49-apart);
  };
  let best=fallback,score=best?grade(best.pos):Infinity;
  for(const b of [parent,a]){
    const s=b.site,local=B.local[s.type]?.[s.id%64],bark=B.bark?.[s.type];
    if(!local || !bark || s.hollow)continue;
    const flat=Math.hypot(s.dir.x,s.dir.z);
    if(flat<.45)continue;
    const probe=branchSampler(bark,local,k==='bottom',g.env.trees[s.tree].s,0,1);
    if(!probe)continue;
    for(const t of [.59,-.59,.62,-.62,.71,-.71,.8,-.8,.94,-.94]){
      const x=flat*t,p=s[k].clone().addScaledVector(s.dir,t);
      if(grade(p)>score+.3)continue;
      for(const d of [0,.021,-.021,.046,-.046,.052,-.052,.063,-.063,.075,-.075,.088,-.088,.1,-.1,.125,-.125]){
        const y=probe(x,d);
        if(y==null || Math.abs(y)>.11)continue;
        const l=probe(x-.023,d),r=probe(x+.023,d);
        if(l==null || r==null || Math.abs(l-r)>.036)continue;
        const q=p.clone();q.x-=d*s.dir.z/flat;q.z+=d*s.dir.x/flat;q.y+=y;
        if(q.distanceTo(a.pos)<.57 || q.distanceTo(parent.pos)<.57 ||
          q.y<g.env.floor(q.x,q.z)+1 || q.y<g.env.roofAt(q.x,q.z)+1)continue;
        const cost=grade(q);
        if(cost>=score)continue;
        const site={...s,id:'family-'+s.id+'-'+t+'-'+d,[k]:q};
        best={site,pos:q,state:parent.state,yaw:s.yaw};score=cost;
      }
    }
  }
  return best;
}
