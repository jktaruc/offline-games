// A bird or bat keeps its character when its role in the family changes.
// Flight spacing is an offset in metres. A positive value hangs further back.
import {family, manual} from './wild-family.js?v=bfde4ecc2e';
import {closed} from './wild-goals.js?v=bfde4ecc2e';
import {dangerAt} from './wild-scout.js?v=bfde4ecc2e';
import {socialPose, clearSocialPose} from './ronin-wildlife/social-motion.js?v=bfde4ecc2e';

import {character} from './wild-character.js?v=bfde4ecc2e';

export function temperament(g,profile) {
  const type=character(profile.name);
  const f=family(g),role=profile.role;
  const known=f.bonds[role]?.includes('rescued') ||
    f.journal.some(e=>e.gen===f.gen && e.role===role && e.event==='rescued');
  return type[known?1:0];
}

// Social cues are local to a single pair. No movement, rewards, timers outside
// the simulation or position changes are needed for either participant.
const duration={groom:4.2,play:3.2,rest:4.8,reunion:4};
function settled(g,a) {
  if (!a || (a.state!=='ground' && a.state!=='perch' && a.state!=='hang') ||
      a.hop || a.walk || a.call>0 || a.feedT>0 || a.feedAnim>0 || a.gift) return false;
  if (a.state!=='ground' && (!a.site || closed(g,a.site.tree))) return false;
  const danger=dangerAt(g,a.pos);
  return !danger || (a.state!=='ground' && danger.kind!=='crew');
}
function available(g,c) {
  const scout=c.scout;
  return manual(g) && !c.trip && !c.rescue && !c.warning &&
    !scout?.active && !scout?.away && scout?.phase!=='out' && scout?.phase!=='waiting' &&
    g.eco.weather.phase!=='storm' && g.eco.weather.phase!=='building' && settled(g,g.animal);
}
function nearby(g,c,i,reunion) {
  const a=g.animal,b=c.members[i]?.a;
  if (i===0 && c.scout?.phase==='return') return false;
  if (!settled(g,b) || b.state!==a.state) return false;
  if (reunion) return i===1 && a.pos.distanceTo(b.pos)<=12;
  return (a.state==='ground' || a.site.tree===b.site.tree) &&
    a.pos.distanceTo(b.pos)<=temperament(g,c.profiles[i]).comfort;
}

export function stopSocial(c) {
  const s=c?.social;
  if (!s) return;
  if (s.style) {
    clearSocialPose(s.player);
    clearSocialPose(s.partner);
  }
  s.style=s.player=s.partner=null;
  s.index=-1;
  s.elapsed=0;
}

function social(g,c,dt,request) {
  if (!c) return false;
  if (!available(g,c)) {
    stopSocial(c);
    return false;
  }
  const s=c.social??={style:null,index:-1,elapsed:0,cycle:[0,0],quiet:0};
  const age=g.t-c.reunionAt;
  const reunion=age>=0 && age<12 && s.lastReunion!==c.reunionAt;
  if (s.style) {
    if (request) return false;
    s.elapsed+=dt;
    if (reunion || s.elapsed>=duration[s.style] || !nearby(g,c,s.index,s.style==='reunion')) {
      stopSocial(c);
      s.quiet=10;
      if (!reunion) return false;
    }
  }
  if (!s.style) {
    s.quiet=Math.max(0,s.quiet-dt);
    if (s.quiet && !request && !reunion) return false;
    // Give the close companion first choice. Only the rescued family member
    // gets a reunion, even when the scout has landed closer to the player.
    const i=nearby(g,c,1,reunion)?1:(!reunion && nearby(g,c,0,false)?0:-1);
    if (i!==s.index) {s.index=i;s.elapsed=0;}
    if (i<0) return false;
    const t=temperament(g,c.profiles[i]);
    s.elapsed+=dt;
    if (!request && !reunion && s.elapsed<t.wait) return false;
    s.style=reunion?'reunion':t.cycle[s.cycle[i]++%t.cycle.length];
    if (reunion) s.lastReunion=c.reunionAt;
    s.player=g.animal;s.partner=c.members[i].a;s.elapsed=0;
  }
  const active=socialPose(s.player,s.partner,s.style,s.elapsed/duration[s.style],!!g.save.settings.reduced);
  if (!active) stopSocial(c);
  return active;
}
export function requestSocial(g,company) {return social(g,company,0,true);}
export function updateSocial(g,company,dt) {return social(g,company,dt,false);}
