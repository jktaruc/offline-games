// A sighting of the other playable family is local to the current view.
// Their live models, hunger, progress and reserved grips stay entirely separate.
import { Follower } from './companions.js?v=a9fa3c7d43';
import { SPECIES } from './species.js?v=a9fa3c7d43';
import { closed, distance, inRange, supported } from './wild-goals.js?v=a9fa3c7d43';
import { manual } from './wild-memory.js?v=a9fa3c7d43';
import { disturbance } from './wild-scout.js?v=a9fa3c7d43';
import { SoloFlight } from './wild-solo-flight.js?v=a9fa3c7d43';
import { clearGesture } from './ronin-wildlife/family-motion.js?v=a9fa3c7d43';
import { clearSocialPose, socialPose } from './ronin-wildlife/social-motion.js?v=a9fa3c7d43';

const empty=Object.freeze([]);
function reservations(g) {
  const busy=[];
  function reserve(a) {
    const grip=a?.state==='approach'?a.approachTarget:a;
    if(grip?.pos && !a.parked && a.state!=='fly')busy.push(grip);
  }
  reserve(g.animal);
  reserve(g.growth?.actor);
  reserve(g.growth?.descendant?.a);
  for(const group of [g.pair?.members,g.neighbours?.members,g.flock?.birds]){
    if(group)for(const m of group)reserve(m.a||m);
  }
  return busy;
}
function crowded(busy,p,site) {
  return busy.some(b=>(site && site.id===b.site?.id) || p.distanceToSquared(b.pos)<.49);
}

// The real terrain, water, buildings and fences own contact. Only the cockatoo
// family can meet on the ground, and a dog sends them back into the canopy.
function grass(g,p,count,busy) {
  const E=g.env,group=[];
  for(let i=0;i<13 && group.length<count;i++) {
    const angle=i*2.4,r=i===0?0:i<6?1.05:1.8;
    const x=p.x+Math.cos(angle)*r,z=p.z+Math.sin(angle)*r;
    const pos=p.clone().set(x,E.floor(x,z),z);
    if(!inRange(g,pos)||crowded(busy,pos)||crowded(group,pos)||E.overWater(x,z)||
       E.roofAt(x,z)>-Infinity||E.branches.treesNear(x,z,1.15).length||
       disturbance(g,{kind:'lawn',x,z}))continue;
    const probe={x,z};
    E.col?.resolve(probe,.15);
    if(distance(probe,pos)>.01)continue;
    group.push({pos,state:'ground',yaw:Math.atan2(x-p.x,z-p.z)});
  }
  return group.length===count?group:null;
}

// The family uses actual bark grips in the current quality preset. Camp
// sleepers are offset from those grips by campLayout. Never use a saved
// tree index if it now points into a different part of the park.
function branches(g,record,p,busy) {
  const {env:E}=g,B=E.branches,count=record.names.length;
  const bird=record.sp==='cockatoo',k=bird?'top':'bottom';
  const trees=B.treesNear(p.x,p.z,100);
  const rank=i=>distance(E.trees[i],p)-(i===record.tree && distance(E.trees[i],p)<13?15:0);
  trees.sort((a,b)=>rank(a)-rank(b));
  const fallback=[];
  for(const tree of trees) {
    if(closed(g,tree)||disturbance(g,E.trees[tree]))continue;
    const sites=B.siblings({tree,id:-1}).filter(site=>{
      const v=site[k];
      return site.height>3 && site.r>=.012 && !site.hollow && inRange(g,v) &&
        !crowded(busy,v,site) && Math.max(E.floor(v.x,v.z),E.roofAt(v.x,v.z))<v.y-1;
    });
    if(!sites.length)continue;
    // Keep the adult close to their last position, with the youngsters
    // beside them at a similar height and out of each other's wings.
    const group=[];
    let near=p;
    while(group.length<count) {
      let pick=null,best=Infinity;
      for(const s of sites) {
        const q=s[k];
        if(crowded(group,q,s))continue;
        const d=q.distanceTo(near);
        const score=group.length ? Math.abs(d-1.1)+Math.abs(q.y-near.y) : d;
        if(score<best){pick=s;best=score;}
      }
      if(!pick)break;
      const stop={state:bird?'perch':'hang',site:pick,pos:pick[k],yaw:pick.yaw};
      group.push(stop);
      if(group.length===1)near=stop.pos;
      if(fallback.length<count && !crowded(fallback,stop.pos,pick))fallback.push(stop);
    }
    if(group.length===count)return group;
    if(fallback.length===count)return fallback;
  }
  return null;
}

const still=(a,stop)=>a.state===stop.state && (stop.site?a.site?.id===stop.site.id:a.pos.distanceTo(stop.pos)<.4);
export class WildVisitors {
  constructor(g) {
    this.g=g;
    this.pool=new Map();
    this.rows=[];
    this.reset(null);
  }
  sleep() {
    for(const row of this.rows) {
      clearGesture(row.actor);
      clearSocialPose(row.actor);
      row.actor.model.root.visible=false;
      row.member.dispose();
    }
    this.rows=[];
    this.retry=this.scan=this.age=this.acc=0;
    this.reply=-1;
  }
  reset(record) {
    this.sleep();
    this.point=this.record=null;
    const g=this.g;
    if(!record || !supported(record.sp) || record.sp===g.animal?.species.id ||
       !Array.isArray(record.names) || !record.names.length ||
       ![record.x,record.y,record.z].every(Number.isFinite))return;
    const p=g.animal.pos.clone().set(record.x,record.y,record.z);
    if(!inRange(g,p)||Math.abs(p.y)>500)return;
    const names=record.names.slice(0,3);
    if(names.some(n=>typeof n!=='string'||!n.trim()||n.length>36))return;
    // Saves use centimetre coordinates. Recover the exact contact before
    // ranking tree centres, since adjacent canopies can overlap.
    const k=record.sp==='cockatoo'?'top':'bottom';
    const grip=['perch','hang'].includes(record.state) &&
      g.env.branches.nearest(p,0,.1,k,.012);
    this.record={sp:record.sp,state:record.state,tree:grip?.tree??record.tree,names};
    this.point=p;
  }
  target() { return this.rows[0]?.pos || this.point; }
  nearby() { return this.rows.length && this.rows[0].actor.model.root.visible ? this.rows : empty; }
  // Only ever construct one small portrait per family member per species.
  // Detach sleeping rigs so Three also skips their world matrix updates.
  wake() {
    const g=this.g,r=this.record,p=this.point,busy=reservations(g);
    const ground=r.sp==='cockatoo' && r.state==='ground';
    const stops=(ground && grass(g,p,r.names.length,busy))||branches(g,r,p,busy);
    if(!stops){this.retry=4;return;}
    if(!this.pool.has(r.sp))this.pool.set(r.sp,[]);
    const pool=this.pool.get(r.sp);
    for(const [i,stop] of stops.entries()) {
      const size=i===0 ? 1 : i===1 ? .84 : .7;
      let m=pool[i];
      if(!m) {
        m=pool[i]=new Follower(g.env,g.scene,SPECIES[r.sp],stop.pos,size);
        m.a.model.root.traverse(o=>{if(o.isMesh)o.castShadow=false;});
      }
      const a=m.a,root=a.model.root;
      if(root.parent!==g.scene)g.scene.add(root);
      root.visible=true;
      a.flapping=false;a.approach=a.approachTarget=a.hop=null;
      a.boost=a.flare=a.flip=a.pitch=a.roll=a.feedT=a.feedAnim=a.gaze=a.lookYaw=a.walk=a.call=a.hold=0;
      // Keep each rig's internal blink and breathing clocks monotonic across visits.
      if(!a.t)a.t=.93*i;
      a.events.length=0;
      if(stop.site)a.placeOnSite(stop.site);
      else a.placeOnGround(stop.pos.x,stop.pos.z,stop.yaw);
      // An interrupted flight can still be seen finishing on a real branch.
      // Never spawn a full wingspan through the active player or a roof.
      if(i===0 && r.state==='fly' && p.distanceTo(stop.pos)>4 && g.animal.pos.distanceTo(p)>2 &&
          p.y>Math.max(g.env.floor(p.x,p.z),g.env.roofAt(p.x,p.z),g.env.waterLevel)+3 &&
          !g.env.branches.treesNear(p.x,p.z,1.3).length) {
        a.enter('fly');a.pos.copy(p);a.speed=a.F.cruise;
        a.yaw=Math.atan2(p.x-stop.pos.x,p.z-stop.pos.z);
      }
      a.animate(.01,false);
      this.rows.push({sp:r.sp,name:r.names[i],pos:a.pos,actor:a,member:m,flight:new SoloFlight(g,m),stop,meal:1.4+i*.9});
    }
    this.remember(stops[0]);
  }
  // Returning to the same area should not replay the interrupted launch
  // or send a displaced family straight back to a fenced tree.
  remember(stop) {
    this.point.copy(stop.pos);
    this.record.tree=stop.site?.tree??null;
    this.record.state=stop.state;
  }
  call() {
    const g=this.g,adult=this.nearby()[0];
    if(!adult||!manual(g)||adult.pos.distanceTo(g.animal.pos)>70)return null;
    if(this.reply<0){
      this.reply=0;
      adult.actor.call=1;
      for(const {actor:a} of this.rows) {
        clearSocialPose(a);
        a.feedAnim=a.feedT=0;
      }
    }
    return adult.name+(adult.sp==='cockatoo'?' answers with a screech.':' chatters back.');
  }
  check() {
    const g=this.g,busy=reservations(g);
    // A player landing, new fence or passing dog has priority. Use the flight
    // controller for the whole retreat, including approach and final grip.
    const unsafe=this.rows.some(({stop})=>crowded(busy,stop.pos,stop.site) ||
      (stop.site ? closed(g,stop.site.tree)||disturbance(g,g.env.trees[stop.site.tree]) :
        disturbance(g,{kind:'lawn',x:stop.pos.x,z:stop.pos.z})));
    if(!unsafe)return;
    const stops=branches(g,this.record,this.rows[0].stop.pos,busy);
    if(!stops){this.sleep();this.retry=4;return;}
    this.remember(stops[0]);
    for(const [i,row] of this.rows.entries()) {
      row.stop=stops[i];
      row.actor.feedT=row.actor.feedAnim=0;
      clearSocialPose(row.actor);
    }
  }
  update(dt) {
    const g=this.g;
    if(!this.record || !(dt>0))return;
    if(!['free','survival'].includes(g.mode) || g.autopilot?.on || g.bench ||
       this.record.sp===g.animal.species.id) {
      if(this.rows.length)this.sleep();
      return;
    }
    if(!manual(g))return;
    const player=g.animal.pos,d=this.target().distanceTo(player);
    if(!this.rows.length) {
      if((this.retry-=dt)>0 || d>160)return;
      this.wake();
      if(!this.rows.length)return;
    } else if(d>185) {
      this.sleep();
      return;
    }
    this.acc+=dt;
    if(this.acc<(d>60?1/12:1/30)-1e-6)return;
    dt=Math.min(.1,this.acc);this.acc=0;
    if((this.scan-=dt)<=0) {
      this.scan=.32;
      this.check();
      if(!this.rows.length)return;
    }
    this.age+=dt;
    if(this.reply>=0 && (this.reply+=dt)>2.6)this.reply=-1;
    const quiet=g.save.settings.reduced;
    const greeting=this.reply>=0;
    const phase=(this.age%14)-5;
    if(!greeting && this.rows.length>1 && phase>=0 && phase<3) {
      const i=this.rows.length===3 && Math.floor(this.age/14)%2 ? 1:0;
      socialPose(this.rows[i].actor,this.rows[i+1].actor,'groom',phase/3,quiet);
    } else for(const row of this.rows)clearSocialPose(row.actor);
    for(const [i,row] of this.rows.entries()) {
      const a=row.actor,here=still(a,row.stop),near=here && a.pos.distanceTo(player)<12;
      const answer=greeting && this.reply>=i*.36;
      if(i && answer && this.reply-dt<i*.36)a.call=.9;
      const side=((player.x-a.pos.x)*Math.cos(a.yaw)-(player.z-a.pos.z)*Math.sin(a.yaw))/
        Math.max(.2,distance(player,a.pos));
      a.dayRoost=a.state==='hang' && !g.clock.isNight;
      a.heat=quiet ? 0 : g.eco.heat;
      a.listenSide=here && (answer||near) ? side*(quiet ? .42 : .85) : 0;
      a.lookYaw=-a.listenSide;
      a.crestAlarm=(answer ? .74 : near ? .36 : 0)*(quiet ? .55 : 1);
      if(a.feedT<=0)a.feedAnim=0;
      if(here && !greeting && !a.socialCue && (row.meal-=dt)<=0) {
        row.meal=6.3+i*.4;
        const food=g.res.at(a);
        // Visitors peck or sip at existing food. No background debits or XP.
        if(food && !food.dormant && food.kind!=='water')a.startFeed(1.35);
      }
      row.flight.go(dt,row.stop);
    }
  }
}
