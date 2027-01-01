// Two fixed-seed, quality-scored scenarios. ChallengeRun owns entry, timing, results and cleanup.
import { FLOCK_HOME } from './kit.js?v=7c5250b5ff';
import { CAMP } from './ambient.js?v=7c5250b5ff';
import { closed, distance, inRange, nodeKey, roostTarget, routeFood, usableFood } from './wild-goals.js?v=7c5250b5ff';

const rules={kind:'mission',better:'high',tiers:[60,80,100],unit:'points',needs:true,limit:720};
export const steward={
  ...rules,id:'sc_steward',title:'Flock Steward',h:9,scale:15,
  blurb:'Scout two trees, warn the flock, then lead it to safety and roost. Finish for 60 points. Earn 20 for an early warning and 20 for bringing company to shelter.',
  setup(g,run) {
    const lawns=g.res.nodes.filter(n=>n.kind==='lawn').sort((a,b)=>distance(a,FLOCK_HOME)-distance(b,FLOCK_HOME));
    const patch=lawns.find(n=>usableFood(g,n)&&lookoutSites(g,n).length>=2);
    if (patch) g.kit.lookout(patch);
    run.mission=new Steward(g);
  }
};
export const pathfinder={
  ...rules,id:'ff_pathfinder',title:'Colony Pathfinder',h:g=>g.clock.sunset+.3,scale:60,
  blurb:'Carry pollen between two gums, skim the river and hang in camp before dawn. Finish for 60 points. Earn 20 for a third gum and 20 for returning with at least 40 energy and water.',
  setup(g,run) { g.placeAtStart(g.animal); g.lastBlossomTree=null; run.mission=new Pathfinder(g); }
};

export function lookoutSites(g,patch) {
  const B=g.env.branches, sites=[];
  for(const tree of B.treesNear(patch.x,patch.z,60)) {
    if (closed(g,tree)) continue;
    const site=B.siblings({tree,id:-1}).find(s=>s.height>5 && s.r>=g.animal.species.perch.minR &&
      distance(s.top,patch)<50 && inRange(g,s.top) && g.env.roofAt(s.top.x,s.top.z)<s.top.y-1);
    if (site) sites.push(site);
  }
  return sites.sort((a,b)=>distance(g.env.trees[a.tree],patch)-distance(g.env.trees[b.tree],patch));
}
class Steward {
  constructor(g) {
    this.g=g; this.patch=g.kit.patch;
    if (!this.patch) {this.failure='No safe lookout is open.';return;}
    this.sites=lookoutSites(g,this.patch);
    this.scouted=new Set(); this.phase='scout'; this.score=60;
    this.roost=roostTarget(g);
    this.refuge=routeFood(g,['lawn'],[nodeKey(this.patch)],this.patch);
    if (this.sites.length<2 || !this.refuge || !this.roost) this.failure='No safe route. Try again.';
  }
  target() {
    if (this.failure) return null;
    if (this.phase==='scout') return this.sites.find(s=>!this.scouted.has(s.tree))?.top;
    if (this.phase==='warn') return this.g.kit.walkerObj?.pos;
    return this.phase==='lead'?this.refuge:this.roost?.point;
  }
  text() {
    if (this.failure) return this.failure;
    if (this.phase==='scout') return 'Scout '+this.scouted.size+'/2 · Perch over 5 m high in two trees near the feeding lawn.';
    if (this.phase==='warn') {
      const d=distance(this.patch,this.g.kit.walkerObj.pos);
      return d>50?'Watch the walker. Warn the flock within 50 m.':'Screech near the feeding lawn now · '+Math.round(d)+' m';
    }
    if (this.phase==='lead') return 'Lead the flock to the other lawn. Land and let a companion catch up.';
    return 'Perch in the roost tree to finish.';
  }
  warn() {
    const g=this.g;
    if (this.phase!=='warn' || distance(g.animal.pos,this.patch)>55) return false;
    const range=distance(this.patch,g.kit.walkerObj.pos);
    if (range>50 || range<9) return false;
    if (range>=25) this.score+=20;
    g.flock.join(); g.flock.alarm();
    this.phase='lead'; g.hud.toast('They heard you. Lead them to the other lawn.',2200);
    return true;
  }
  update(dt,prevState) {
    const g=this.g,a=g.animal;
    if (this.failure) return;
    if (this.phase==='scout' && a.state==='perch' && prevState!=='perch' && a.site?.height>5 &&
        distance(a.pos,this.patch)<50 && this.sites.some(s=>s.tree===a.site.tree)) {
      const n=this.scouted.size;
      this.scouted.add(a.site.tree);
      if (this.scouted.size===2) { this.phase='warn';g.kit.walker(.67); }
      return n!==this.scouted.size;
    }
    if (this.phase==='warn' && distance(this.patch,g.kit.walkerObj.pos)<9) {
      this.failure='The flock scattered. Call while the walker is still approaching.';return;
    }
    if (this.phase==='lead') {
      if (a.state!=='ground' || distance(a.pos,this.refuge)>this.refuge.r) {this.rest=0;return;}
      this.rest=(this.rest||0)+dt;
      if (g.flock.nearPlayer(a,20)>0) this.score+=20;
      else if (this.rest<8) return;
      this.phase='roost';g.flock.roost();return true;
    }
    if (this.phase==='roost' && a.state==='perch' && a.site?.tree===this.roost.tree) this.complete=true;
  }
  dispose() {
    const g=this.g;g.kit.reset();g.flock.mode='wander';g.flock.joinedOnce=false;
  }
}

class Pathfinder {
  constructor(g) {
    this.g=g;this.phase='nectar';this.seen=[];this.since=g.t;this.score=60;
    this.night=(g.clock.sunrise-g.clock.h+24)%24;
    this.food=routeFood(g,['blossom']);
    if (!this.food) this.failure='No flowering gum is accessible. Try again.';
  }
  target() { return this.phase==='nectar'?this.food:this.phase==='water'?this.river:CAMP; }
  text() {
    if (this.phase==='nectar') return 'Sniff, hang and feed · '+this.seen.length+'/2 different gums';
    if (this.phase==='water') return 'Skim the river for a drink. '+(this.seen.length===2?'A third gum earns 20 more.':'Third gum found.');
    return 'Hang in camp before dawn · Energy '+Math.floor(this.g.animal.energy)+' · Water '+Math.floor(this.g.needs.v.water);
  }
  update(dt) {
    const g=this.g,a=g.animal;
    this.night-=dt/60;
    if (this.night<=0) {this.failure='Dawn arrived. Try a shorter route.';return;}
    if (this.phase==='camp') {
      if (a.state==='hang' && distance(a.pos,CAMP)<CAMP.r) {
        this.complete=true;
        if (a.energy>=40 && g.needs.v.water>=40) this.score+=20;
      }
      return;
    }
    if (g.lastFedT>this.since && a.state==='hang') {
      this.since=g.lastFedT;
      const n=g.res.nodes.find(n=>n.id===g.lastFedNode && n.tree===a.site?.tree && n.kind==='blossom');
      if (n && !this.seen.includes(nodeKey(n)) && !closed(g,n.tree) && this.seen.length<3) {
        this.seen.push(nodeKey(n));
        if (this.seen.length===1) {
          this.food=routeFood(g,['blossom'],this.seen);
          if (!this.food) this.failure='The second patch is unavailable. Try another route.';
        }
        if (this.seen.length===2) {
          this.phase='water';this.river=g.riverPoint();this.waterStart=g.t;
          if (!this.river) this.failure='No safe stretch of water is available.';
        }
        if (this.seen.length===3) this.score+=20;
        return true;
      }
    }
    // The flowering map can change at midnight or while a tree is occupied.
    if (this.phase==='nectar' && (!this.food?.uses || this.food.dormant || closed(g,this.food.tree))) {
      this.food=routeFood(g,['blossom'],this.seen);
      if (!this.food) this.failure='No flowering gum is open. Try again.';
      else g.hud.toast('That gum is empty. Follow the arrow to fresh blossom.',2200);
    }
    if (this.phase==='water' && g.lastSkimT>this.waterStart) {
      this.phase='camp';return true;
    }
  }
}

export function updateMission(run,dt,prevState) {
  const m=run.mission;
  if (run.g.autopilot?.on || run.g.bench) return run.finish(null,'Practice only');
  const advanced=!m.failure && m.update(dt,prevState);
  if (m.failure) return run.finish(null,m.failure);
  if (m.complete) return run.finish(m.score);
  if (run.t>=run.def.limit) return run.finish(null,'Out of time');
  return advanced?'cp':null;
}
