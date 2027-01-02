// The usual pair still flies through the Animal controller. Choose a formation,
// a safe place to wait, or a distinct landing point at most twice a second.
import { temperament,updateSocial } from './wild-temper.js?v=a9fa3c7d43';
import { encounter } from './wild-memory.js?v=a9fa3c7d43';
import { Scout, dangerAt } from './wild-scout.js?v=a9fa3c7d43';
export { dangerAt };
import { bond, family, manual, partners } from './wild-family.js?v=a9fa3c7d43';
import { closed, distance, inRange } from './wild-goals.js?v=a9fa3c7d43';

const seated=a=>['perch','hang','ground'].includes(a.state);

const underCover=(g,a)=>g.eco.sheltered?.(a) && (a.state==='perch'||a.state==='hang');
function safeGrip(g,site,kind) {
  const p=site?.[kind];
  return !!p && !closed(g,site.tree) && inRange(g,p) && site.r>=.012 &&
    p.y>g.env.floor(p.x,p.z)+.4 && !g.eco.threats.some(t=>t.kind==='crew' && distance(t,p)<t.r);
}
function seat(g,player,side) {
  const s=player.site,k=player.contact;
  if (!s || s.hollow || !safeGrip(g,s,k)) return null;
  // Keep both companions on the player's actual tree. Prefer real grips to
  // sliding along a short branch. Very sparse trees use the original offsets.
  const nearby=g.env.branches.siblings(s).filter(b=>safeGrip(g,b,k) &&
    b[k].distanceTo(s[k])>.75 && b[k].distanceTo(s[k])<6)
    .sort((a,b)=>a[k].distanceTo(s[k])-b[k].distanceTo(s[k]));
  return nearby[side<0?0:1]||null;
}
function landing(g,p,side) {
  for(const [dx,dz] of [[side*1.25,.7],[side*.9,-1],[-side*.65,-1.5]]) {
    const x=p.x+dx,z=p.z+dz,y=g.env.floor(x,z);
    if(!g.env.overWater(x,z) && g.env.roofAt(x,z)===-Infinity && Math.abs(p.y-y)<.6 &&
       !g.env.branches.treesNear(x,z,.7).length) return p.clone().set(x,y,z);
  }
  return null;
}

// Only the trained companion sets the heading. Stay within view, turn back
// if the player falls behind, and let the player make their own approach.
function leadToMeal(g,trip,a,intent) {
  const player=g.animal, n=trip.meal;
  if (!n || !n.uses || n.dormant || closed(g,n.tree) || dangerAt(g,n)) return false;
  const remaining=distance(player.pos,n);
  // Give the companion a short head start before takeoff. Regroup normally
  // if the player rests, makes a detour to land, or reaches the meal.
  if (player.state!=='fly' && (g.t-trip.startedAt>3 || remaining<35)) return false;
  const gap=distance(a.pos,player.pos);
  const lead=intent.guide;
  lead.active=true;lead.site=null;lead.ground=null;
  lead.returning=gap>(lead.returning?17:34);
  const target=lead.point;
  const ahead=lead.returning?0:Math.min(remaining,a.F.cruise*2.5);
  const k=ahead/Math.max(.01,remaining);
  target.x=player.pos.x+(n.x-player.pos.x)*k;
  target.z=player.pos.z+(n.z-player.pos.z)*k;
  target.y=Math.max(g.env.floor(target.x,target.z)+5,player.pos.y+.25);
  if (remaining<36 && !lead.returning) {
    if (n.kind==='lawn') {
      const centre=target.clone().set(n.x,g.env.floor(n.x,n.z),n.z);
      const spot=landing(g,centre,1);
      if (spot && distance(spot,n)<n.r && !dangerAt(g,spot)) {
        lead.ground=spot;target.copy(spot);target.y+=2;
      }
    } else {
      const sites=g.env.branches.siblings({tree:n.tree,id:-1});
      lead.site=sites.find(s=>safeGrip(g,s,'bottom') && s.height>3 && !dangerAt(g,s.bottom));
      if (lead.site) target.copy(lead.site.bottom);
    }
  }
  return true;
}

export class Company {
  constructor(g,members) {
    this.g=g;this.members=members;this.profiles=partners(g);
    this.scout=new Scout(this);this.decisionTime=0;
    this.scan=0;this.warning='';this.trustedNearby=false;
    this.plans=members.map((m,i)=>({side:m.side,trail:i===0?-4:4,
      guide:{active:false,point:m.a.pos.clone(),returning:false}}));
  }
  think(player) {
    const g=this.g,E=g.eco,k=player.contact;
    if(this.rescue) {
      this.warning='';this.trustedNearby=false;this.decisionTime=0;
      this.rescue.plan(player);
      return;
    }
    const hazard=dangerAt(g,player.pos);
    const storm=['storm','building'].includes(E.weather.phase);
    const heat=E.heat>.65 && seated(player) && !E.shaded?.(player);
    const danger=hazard && (hazard.kind==='crew' || player.state==='ground' || player.state==='approach');
    const cause=danger?hazard.kind:storm?'storm':heat?'heat':'';
    const f=family(g);
    const following=this.trip?.guiding?.() && g.dyn?.cur?.family && manual(g);
    let company=false,changed=false;
    for (const [i,m] of this.members.entries()) {
      const intent=this.plans[i],a=m.a,profile=this.profiles[i];
      const trusted=f.bonds[profile.role].length>0;
      const local=dangerAt(g,a.pos);
      const flee=local && (a.state==='ground' || local.kind==='crew');
      if(a.species.id==='cockatoo') a.crestAlarm=danger || flee ? 1 : storm ? .46 : 0;
      const shelter=!!(danger||flee||storm||heat || (a.site && closed(g,a.site.tree)));
      const d=a.pos.distanceTo(player.pos);
      // The scout ranges ahead, while the second animal follows more closely.
      intent.trail=(i===0?(following?5:trusted?-8:-4):(trusted?2.5:5))+temperament(g,profile).trail;
      intent.site=null;intent.ground=null;intent.avoidGround=shelter;
      intent.leader=null;intent.aim=null;
      const guiding=intent.guide.active;
      intent.guide.active=false;
      if (guiding && (!following || shelter) && a.state==='approach') a.act('abort');
      if (!following || shelter) intent.guide.returning=false;
      if (shelter) {
        let s=intent.refuge;
        if (!safeGrip(g,s,k) || distance(s[k],player.pos)>65 || cause!==intent.cause) {
          s=E.shelterSite?.(player.pos,85,heat,k,.012);
          if (!safeGrip(g,s,k)) s=g.env.branches.nearest(player.pos,player.yaw,65,k,.012,player.site?.id);
          if (!safeGrip(g,s,k)) s=null;
          intent.refuge=s;intent.cause=cause;
        }
        if (s) {
          intent.leader={state:k==='top'?'perch':'hang',site:s,pos:s[k],yaw:s.yaw};
          intent.site=i===1?seat(g,{site:s,contact:k},1):null;
        }
        if (a.state==='approach' && (a.approachTarget?.kind==='ground'||closed(g,a.approachTarget?.site?.tree))) a.act('abort');
        if (a.state==='ground'||closed(g,a.site?.tree) && seated(a)) a.act('takeoff');
      } else if (following && i===1 && leadToMeal(g,this.trip,a,intent)) {
        // The follower performs its own takeoff, banking and approach.
        if (!guiding && a.state==='approach') a.act('abort');
      } else if (player.state==='perch'||player.state==='hang') {
        intent.site=seat(g,player,m.side);
      } else if (player.state==='ground' && k==='top') {
        intent.ground=landing(g,player.pos,m.side);
        intent.avoidGround=!intent.ground;
      } else if (player.state==='fly' && i===0 && trusted && !following) {
        intent.aim=this.trip?.target()||null;
      }
      if (!manual(g) || d>14 || !seated(player) || !seated(a)) continue;
      if (trusted && !danger && !flee) company=true;
      if ((storm||E.heat>.65) && underCover(g,player) && underCover(g,a)) {
        changed=bond(g,profile.role,'sheltered')||changed;
      }
    }
    this.trustedNearby=company;
    if (changed) { g.hud.toast('You took shelter together. Your companions trust you more.',2500); g.persist(); }
    if(cause && cause!==this.warning && manual(g)) {
      const reason={dog:'A dog is close',crew:'Tree work ahead',crowd:'A crowd is close',storm:'A storm is coming',heat:'The canopy is hot'};
      g.hud.toast(reason[cause]+'. '+this.profiles[0].name+' is looking for cover.',2600);
    }
    this.warning=cause;
    // Listening to a signal or waiting for the player to start a chase
    // isn't idle time. Explicit scouting and ongoing trips still run.
    if(this.scout.phase==='with' && (g.communication?.forCompany?.(this) ||
       g.communication?.chase?.company===this ||
       (g.lens?.active && g.lens.companion && g.lens.shot===g.lens.companion)))this.scout.idle=0;
    this.scout.decide(this.decisionTime,player);
    this.decisionTime=0;
  }
  update(dt,player) {
    this.decisionTime+=dt;
    if((this.scan-=dt)<=0) { this.scan=.5; this.think(player); }
    updateSocial(this.g,this,dt);
    for (const [i,m] of this.members.entries()) {
      const intent=this.plans[i];
      m.update(dt,intent.leader || player,intent);
      m.a.events.length=0;
    }
    this.rescue?.update(dt);
    this.trip?.update(dt);
  }
  together() {
    if (!manual(this.g)) return;
    for(const p of this.profiles) {
      bond(this.g,p.role,'landed');
      encounter(this.g,p.role,'landings');
    }
    this.g.persist();
  }
}
