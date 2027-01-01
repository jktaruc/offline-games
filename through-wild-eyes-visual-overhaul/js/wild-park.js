// The park remembers the last place each adult was played in Free Roam.
// Only names earned by a real saved family can appear on the other side.
import {SPECIES} from './species.js?v=abc8bb9e3c';
import {identities} from './wild-family.js?v=abc8bb9e3c';
import {inRange,closed} from './wild-goals.js?v=abc8bb9e3c';
import {manual,supported,distance} from './wild-memory.js?v=abc8bb9e3c';
import {WildVisitors} from './wild-visitors.js?v=abc8bb9e3c';
import {ParkHabitat} from './wild-park-habitat.js?v=abc8bb9e3c';

const other=sp=>sp==='cockatoo'?'flyingfox':'cockatoo';
const known=gen=>Number.isSafeInteger(gen) && gen>0 && gen<Number.MAX_SAFE_INTEGER-2;
const here=g=>g.started && supported(g.animal?.species.id) && g.mode==='free' &&
  !g.photo && !g.autopilot?.on && !g.bench && !g.blackout && !g._switching;
export function namesFor(save,sp) {
  const r=save.species?.[sp],l=r?.life,s=r?.wild?.growth;
  const gen=known(l?.gen)?l.gen:1;
  const who={animal:{species:{id:sp}}},n=identities(who,gen),names=[n.self];
  const growing=s?.v===1 && s.gen===gen && s.practice===(l?.ready!==gen) &&
    ['lesson','home','ready','out','feed','return','proved','wild','greet','visit'].includes(s.stage);
  if(l?.ready===gen || growing)names.push(n.young);
  if(growing && s.kin===true && s.trips>=2 && s.visits>0 && ['wild','visit','greet'].includes(s.stage))
    names.push(identities(who,gen+1).young);
  return names;
}

function record(g) {
  const raw=g.save.onePark;
  if(Number.isInteger(raw?.v)&&raw.v>1)return null;
  const fresh={v:1,places:{},meetings:{}};
  if(raw?.v!==1)return fresh;
  for(const sp of ['cockatoo','flyingfox']){
    const p=raw.places?.[sp],met=raw.meetings?.[sp];
    if(p && inRange(g,p) && Number.isFinite(p.y) && Math.abs(p.y)<500 && known(p.gen) &&
        ['ground','perch','hang','fly'].includes(p.state))
      fresh.places[sp]={x:p.x,y:p.y,z:p.z,gen:p.gen,state:p.state};
    if(known(met?.from) && known(met.to) && [1,2,3].includes(met.count))
      fresh.meetings[sp]={from:met.from,to:met.to,count:met.count};
  }
  return fresh;
}
const senseVerb=sp=>sp==='cockatoo'?'Look':'Sniff';
const danger=card=>['dogwarn','storm','water'].includes(card?.id);
const fixed=v=>Math.round(v*100)/100;

export class OnePark {
  constructor(g) {
    this.g=g;
    this.habitat=new ParkHabitat(g);
    this.visitors=new WildVisitors(g);
    this.log=record(g);
    this.stop();
  }
  get immersive(){
    const g=this.g;
    return g.save.settings.immersive===true && supported(g.animal?.species.id) &&
      ['free','survival'].includes(g.mode) && !g.autopilot?.on && !g.photo && !g.bench;
  }
  get sp(){return this.g.animal.species.id;}
  get visitor(){return other(this.sp);}
  get blocked(){
    const g=this.g,cur=g.dyn?.cur;
    return !!(g.encounters?.active || g.growth?.visible || g.growth?.active || g.growth?.leading ||
      g.pair?.members || g.pair?.company?.rescue || g.rec().wild?.guided ||
      cur?.family || cur?.rescue || cur?.growth || cur?.guide || cur?.scout);
  }
  capture() {
    const g=this.g,a=g.animal;
    if(!here(g)||!a)return;
    this.habitat.capture();
    if(!this.log || g.growth?.piloting || !inRange(g,a.pos) || !Number.isFinite(a.pos.y))return;
    const {x,y,z}=a.pos,gen=g.rec().life.gen;
    if(!known(gen))return;
    this.log.places[this.sp]={x:fixed(x),y:fixed(y),z:fixed(z),gen,
      state:['perch','hang','ground'].includes(a.state)?a.state:'fly'};
    g.save.onePark=this.log;
  }
  reset() {
    this.stop();
    const g=this.g;
    // A scent from the previous animal is not a destination for this one.
    g.hud?.showMarks?.([],0);
    this.habitat.restore();
    const sp=this.visitor,p=this.log?.places[sp],r=g.save.species?.[sp];
    const available=g.mode==='free' && !g.autopilot?.on && !g.bench && p && p.gen===r?.life?.gen;
    this.visitors.reset(available?{...p,sp,names:namesFor(g.save,sp)}:null);
  }
  stop() {
    this.tracking=null;this.found=false;this.answerAt=0;this.tagUntil=this.portraitUntil=this.end=0;
  }
  follow(entry=null) {
    if(!here(this.g)||this.blocked||(!entry && !this.visitors.target()))return false;
    this.stop();
    this.tracking=entry || {kind:'family'};
    this.g.senseReady=this.g.t;
    this.g.hud.tipClose();
    return true;
  }
  // A deliberately selected viewpoint in Free Roam. Place the second
  // animal on an unoccupied grip facing the marked tree. Ordinary animal
  // switching and getting there by flying still use the player's old spot.
  visit() {
    const g=this.g;
    if(!here(g)||!this.log || this.blocked || g.animal.feedT>0 || !inRange(g,g.animal.pos))return false;
    const to=this.visitor;
    if(g.save.species[to]?.wild?.guided)return false;
    // Water and open grass may have no safe grip. Do not switch the
    // player or overwrite the other animal's position on a failed visit.
    const p=g.animal.pos.clone();
    p.set(fixed(p.x),fixed(p.y),fixed(p.z));
    const contact=(SPECIES[to].perch||SPECIES[to].hang).contact;
    const E=g.env,B=E.branches;
    let best=null,score=Infinity;
    for(const ti of B.treesNear(p.x,p.z,40)) {
      if(closed(g,ti))continue;
      for(const site of B.siblings({tree:ti,id:-1})){
        const q=site[contact],d=q.distanceTo(p);
        if(d<1.55 || d>60 || distance(q,p)<1.25 || site.hollow || site.r<.021 ||
           q.y<Math.max(E.floor(q.x,q.z),E.roofAt(q.x,q.z))+1.5 || !inRange(g,q))continue;
        const cost=Math.abs(d-2.5)+Math.abs(q.y-p.y)*1.4;
        if(cost<score){score=cost;best=site;}
      }
    }
    if(!best)return false;
    g.setSpecies(to,{quiet:true});
    if(!this.follow())return false;
    const a=g.animal;
    a.feedT=a.feedAnim=a.call=a.roll=a.pitch=a.boost=a.flare=a.flip=a.hold=0;
    a.approach=a.approachTarget=a.hop=null;a.events.length=0;
    a.placeOnSite(best);
    const angle=Math.atan2(a.pos.x-p.x,a.pos.z-p.z);
    a.yaw=a.faceYaw=angle;
    g.target=g.feeding=null;g.food=g.res.at(a);
    a.animate(.01,false);
    g.rig.set('third');g.rig.pos=null;g.rig.pitch=.12;
    g.rig.update(0,a,{lookX:0,lookY:0,zoom:1});
    g.lastTreeView=null;
    g.persist();
    return true;
  }
  get close(){
    const row=this.visitors.nearby()[0];
    return row && row.pos.distanceTo(this.g.animal.pos)<=70?row:null;
  }
  refreshWatch(){
    const route=this.tracking;
    if(!route || route.kind==='family')return;
    // Follow a moving dog while it is here. For a site, only the exact
    // location counts, even if another lawn or gum now has the same label.
    const current=this.habitat.entries().find(e=>e.kind===route.kind &&
      (route.kind==='dog' || distance(e.point,route.point)<.1));
    this.tracking=current || {...route,text:'Earlier sighting · conditions have changed'};
    this.nextWatch=this.g.t+1;
  }
  sense(){
    const g=this.g;
    if(!here(g)||this.blocked)return;
    if(this.tracking && this.tracking.kind!=='family'){
      this.refreshWatch();
      if(distance(g.animal.pos,this.tracking.point)<=35){
        const result=this.tracking.text;this.stop();return result;
      }
      return;
    }
    if(!this.tracking || !this.close || danger(g.dyn?.cur))return;
    this.found=true;this.tagUntil=g.t+10;this.portraitUntil=g.t+4;
    return this.visitors.nearby().map(v=>v.name).join(' · ')+' nearby';
  }
  get greeting(){
    return this.tracking?.kind==='family' && this.found && !this.end &&
      !this.blocked && !danger(this.g.dyn.cur) && !!this.close;
  }
  call(){
    const g=this.g;
    if(!manual(g))return false;
    if(this.end && g.t<this.end)return true;
    if(!this.greeting)return false;
    const reply=this.visitors.call();
    if(!reply)return false;
    const sp=this.sp,other=this.visitor;
    g.animal.call=1;
    if(sp==='cockatoo')g.voices.screech(0,.8);else g.voices.chatter(0,.75);
    if(this.log)this.log.meetings[sp]={from:g.rec().life.gen,to:g.save.species[other].life.gen,
      count:this.visitors.nearby().length};
    this.tagUntil=this.end=g.t+5;this.portraitUntil=this.end;
    this.reply=reply;this.answerAt=g.t+.44;
    g.persist();
    return true;
  }
  portrait(){
    if(this.g.t<this.portraitUntil && this.close)return this.close.pos;
    return null;
  }
  tag(){
    if(this.g.t>=this.tagUntil||this.immersive||this.blocked)return null;
    return this.close;
  }
  card(){
    const g=this.g,route=this.tracking;
    if(!route || !here(g)||this.blocked||danger(g.dyn.cur))return null;
    const verb=senseVerb(this.sp);
    if(route.kind!=='family'){
      const near=distance(route.point,g.animal.pos)<=35;
      return {title:'Park watch',text:near?'Tap '+verb+' to inspect the area.':route.text,point:route.point};
    }
    const point=this.visitors.target(),name=this.visitors.record?.names[0];
    if(!point || !name)return null;
    let text='Find '+name+' near the last sighting.';
    if(this.close)text=this.found?'Tap Call to greet '+name+'.':'Tap '+verb+' to recognise '+name+'.';
    return {title:this.end?'Crossed paths':'One park',point:this.end?null:point,text:this.end?this.reply:text};
  }
  update(dt){
    const g=this.g;
    this.habitat.update(dt);
    this.visitors.update(dt);
    if(!this.tracking)return;
    if(this.blocked || (this.end && g.t>=this.end)){this.stop();return;}
    if(this.tracking.kind!=='family' && !(g.t<this.nextWatch))this.refreshWatch();
    if(this.answerAt && g.t>=this.answerAt) {
      this.answerAt=0;
      if(this.close) {
        if(this.visitor==='cockatoo')g.voices.screech(.2,.6);
        else g.voices.chatter(.2,.58);
      }
    }
  }
}
