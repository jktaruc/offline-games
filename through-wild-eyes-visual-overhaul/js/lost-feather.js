import { Story } from './story.js?v=962e692c3f';
import { Dusk } from './dusk.js?v=962e692c3f';
import { wildRecord, homeKey, closed, distance } from './wild-goals.js?v=962e692c3f';
import { FeatherFriend, friendGrip } from './feather-friend.js?v=962e692c3f';

const steps=['play','explore','shelter','feather','answer','reunite','leadHome'];
const titles=['Play with Pip','Fly together','Out of the rain','A pale feather','Two taps','Side by side','Lead Pip home'];
const owner='cockatoo';
const profile='pip-1';
export function validFeather(cp) {
  return cp?.v===1 && cp.owner===owner && cp.partner===profile && steps.includes(cp.step) &&
    (cp.step==='play' || typeof cp.shared==='boolean') && typeof cp.high==='boolean' &&
    typeof cp.far==='boolean' && Array.isArray(cp.trees) && cp.trees.length===4 &&
    cp.trees.every(t=>typeof t==='string' && /^-?\d{1,6}\/-?\d{1,6}$/.test(t)) &&
    (!['reunite','leadHome'].includes(cp.step) || cp.confirmed===true) &&
    (cp.step!=='leadHome' || cp.greeted===true);
}

// Stable tree keys survive a preset change. Rebuild actual branch sites
// against this tree mesh, never restore a perch index or an airborne pose.
export function resolvePerch(g,x,z,exclude,key,pair,paired=friendGrip) {
  const b=g.branches;
  const candidates=b.treesNear(x,z,270).filter(t=>!exclude.has(t) && !closed(g,t));
  const cost=t=>homeKey(g,t)===key?-1:distance(g.env.trees[t],{x,z});
  candidates.sort((a,b)=>cost(a)-cost(b));
  let backup;
  for(const tree of candidates) {
    const sites=b.siblings({tree,id:-1}).filter(p=>p.height>4.5 && p.r>.022 && !p.hollow &&
      g.env.floor(p.top.x,p.top.z)<p.top.y-1);
    sites.sort((a,b)=>Number(a.r>.09)-Number(b.r>.09) || Math.abs(a.height-8)-Math.abs(b.height-8));
    for(const s of sites) {
      if(pair && !paired(g,s))continue;
      if(!pair && !g.eco.sheltered({site:s,pos:s.top,state:'perch'})) {backup??=s;continue;}
      return s;
    }
  }
  return backup;
}
export class LostFeather {
  constructor(g,restart) {
    this.signal=document.getElementById('kinSignal');
    this.g=g; this.name='Pip'; this.ending=null; this.born=g.t;
    this.assist=false;
    this.storm=this.reply=this.age=this.timer=this.debounce=this.waited=0;
    this.pending=null; this.heard=this.greeted=this.confirmed=false;
    const saved=wildRecord(g).lostFeather;
    // Map the earlier five-beat journey to safe starting perches. Its tree
    // keys and companion state cannot be used with Pip's paired perches.
    const legacy=saved?.version===1 && saved.friend==='Cloud' &&
      ['explore','storm','reply','home'].includes(saved.step);
    const cp=restart ? null : validFeather(saved) ? saved : legacy ? {
      step:({explore:'explore',storm:'feather',reply:'answer',home:'leadHome'})[saved.step],
      shared:false,high:!!saved.high,looked:!!saved.clue
    } : null;
    this.shared=cp?.step==='play'?null:cp?.shared??null;
    this.far=!!cp?.far; this.high=!!cp?.high;
    this.looked=!!cp?.looked;
    this.oldWeather={...g.eco.weather};
    // Populate the flock first so nobody takes the paired grip reserved for Pip.
    g.flock.reset({x:290,z:236});
    this.layout(cp?.trees);
    const a=g.animal;
    g.needs.set('off'); g.stageMods={size:.93,cruise:1.17};
    g.clock.set(8.1,0); g.storyT0=g.t;
    g.storyDef={id:'lostFeather',title:'The Lost Feather',scale:0,
      steps:steps.map((id,i)=>({id,text:titles[i],target:()=>this.point(),
        check:()=>this.consume(id),start:()=>this.enter(id)}))};
    // No ordinary Story owner field. wild-checkpoint owns First Day and
    // can never serialize this run to the same location.
    g.story=new Story(g,g.storyDef);
    g.story.i=cp?steps.indexOf(cp.step):0;
    const k=g.story.i;
    this.confirmed=k>=5; this.greeted=k===6;
    this.heard=this.confirmed;
    const seat=k>=6?this.friend:k>=3?this.refuge:this.home;
    a.feedT=0; a.hop=null; a.energy=100; a.placeOnSite(seat);
    a.roll=a.pitch=0; g.feeding=g.target=null;
    g.rig.set('third'); g.rig.pos=null; g.rig.pitch=.09; g.rig.zoom=1;
    this.post={x:110,z:45,y:g.env.waterLevel+24};
    g.story.begin(); g.objTarget=this.point();
    this.actor=new FeatherFriend(g,this);
    this.actor.update(0);
    g.hud.tipClose();
    document.body.classList.add('nightFlight','featherFlight');
  }
  layout(keys=[]) {
    const g=this.g,used=new Set();
    const pick=(x,z,i,pair=false)=>{
      const s=resolvePerch(g,x,z,used,keys[i],pair);
      if(!s) throw Error('No safe perch for '+titles[i]);
      used.add(s.tree);
      return s;
    };
    this.home=pick(290,236,0,true);
    this.shelter=pick(35,40,1);
    this.alternate=pick(-60,12,2);
    this.setRefuge(this.far,keys[3]);
  }
  setRefuge(far,key) {
    this.far=far; this.refuge=far?this.alternate:this.shelter;
    this.clue=this.refuge;
    const used=new Set([this.home.tree,this.shelter.tree,this.alternate.tree]);
    this.friend=resolvePerch(this.g,(far?-90:60)+(this.high?55:0),far?-150:-120,used,key,true);
    if (!this.friend) throw Error('Missing reunion tree');
  }
  get step(){return this.ending!==null?'ending':this.g.story?.step?.id;}
  get site(){
    switch(this.step) {
      case 'play': case 'leadHome':return this.home;
      case 'shelter':return this.far?this.alternate:this.shelter;
      case 'feather':return this.on(this.friend)?'Pip is here! Call and listen for two taps.':this.looked?this.friend:this.refuge;
      case 'answer':case 'reunite':return this.friend;
      default:return null;
    }
  }
  point(){return this.step==='explore'?this.post:this.site?.top;}
  get label(){
    return ({play:'Home',explore:'River',shelter:'Shelter',feather:'Feather',answer:'Pip',reunite:'Pip',leadHome:'Home'})[this.step]||'';
  }
  toggle() {
    this.assist=!this.assist;
    this.g.hud.toast(this.assist?'Steer to take over. You choose when to perch and call.':'You have the lead.',2200);
  }
  // Both adventures guide the flight alone. The companion has its own motor.
  drive(input) { Dusk.prototype.drive.call(this,input); }
  course(p){return Dusk.prototype.course.call(this,p);}
  altitude(p,d){return p.y+(this.site?Math.min(13,d*.22):0);}
  on(site) { const a=this.g.animal;return a.state==='perch' && !a.hop && a.site?.id===site?.id; }
  landing(){
    const a=this.g.animal;
    if(a.state!=='fly')return null;
    if(this.step==='feather' && this.friend.top.distanceTo(a.pos)<34)return this.friend;
    const s=this.site;
    if(s && !closed(this.g,s.tree) && s.top.distanceTo(a.pos)<47)return s;
    return null;
  }
  save() {
    if(this.ending!==null || !this.step || this.g.animal.species.id!==owner)return;
    const cp={v:1,owner,partner:profile,step:this.step,shared:this.shared,far:this.far,
      high:this.high,looked:this.looked,confirmed:this.confirmed,greeted:this.greeted,
      trees:[this.home,this.shelter,this.alternate,this.friend].map(s=>homeKey(this.g,s.tree))};
    if(validFeather(cp))wildRecord(this.g).lostFeather=cp;
  }
  enter(id) {
    this.age=0; this.complete=null; this.pending=null;this.timer=0;
    if(id==='shelter'){this.g.flock.alarm();this.gustAt=this.g.t;}
    if(id==='feather'){this.heard=false;this.reply=0;this.confirmed=false;}
    if(id==='answer' && this.heard)this.confirmed=true;
    // "Lead home" is a new action. The last 350 ms of the greeting's
    // call cooldown used to swallow a press made as the prompt appeared.
    if(id==='leadHome'){this.greeted=true;this.debounce=0;}
  }
  consume(id) {
    if(id!==this.complete)return false;
    this.complete=null;
    return true;
  }
  queue() {
    if(this.pending!==null || this.debounce>0)return;
    this.pending={at:this.g.t+.75,step:this.step,actor:this.actor};
    this.debounce=2.25;
  }
  get takeoffLocked() {
    if(this.g.animal.state!=='perch')return false;
    const s=this.step;
    return !!this.complete || s==='play' || s==='ending' ||
      s==='feather' && this.looked && this.timer>0 ||
      s==='answer' && this.on(this.refuge) ||
      s==='reunite' && this.on(this.friend) ||
      s==='leadHome' && (!this.invited || this.on(this.home));
  }
  action(k) {
    const {g,step}=this, a=g.animal;
    const perch=a.state==='perch';
    if(!['call','sense','land','tap','primary-down','alt','ground'].includes(k))return false;
    if(this.ending!==null || g.autopilot.on)return true;
    if(k==='alt' || k==='ground')return true;
    if(k==='primary-down' && this.takeoffLocked)return true;
    if(step==='play' && this.on(this.home) && (k==='land'||k==='call')) {
      if(this.shared===null){
        this.shared=k==='land'; this.reply=2;this.timer=1.65;
        a.call=.56;g.voices.pip(0,.8);
      }
      return true;
    }
    if(k==='sense'){
      if(this.looked && step==='feather')return true;
      if(this.on(this.refuge) && step==='feather'){
        this.looked=true;this.timer=3.4;g.voices.leaves();
      }else if(step==='answer' || step==='feather')this.showPip();
      else if(step==='shelter' && !perch)this.far=!this.far;
      return true;
    }
    if(k==='call') {
      if(this.debounce>0)return true;
      a.call=.7;g.voices.screech(0,.48,'signal');
      if(step==='answer' || step==='feather' && a.pos.distanceTo(this.friend.top)<53)this.queue();
      else if(step==='reunite' && this.on(this.friend) && this.actor.paired && !this.timer) {
        this.reply=2; this.timer=1.65; this.debounce=2;
        g.voices.pip(0,.8);
      }else if(step==='leadHome'){
        this.invited=true; this.reply=2;this.debounce=2;
        this.showPip();g.voices.pip(.26,.78);
      }
      return true;
    }
    if(k==='land' || k==='tap') {
      if(a.state==='fly') {
        const s=this.landing();
        if(s)a.act('perchAt',{site:s});
      }else if(perch && k==='land' && step==='feather')this.action('sense');
      return true;
    }
    return false;
  }
  showPip() {
    const p=this.actor.source;
    if(p) this.g.hud.showMarks([{x:p.x,y:p.y+.45,z:p.z,kind:'flock',label:'Pip'}],3.25);
  }
  update(dt) {
    const {g,step,actor}=this,a=g.animal;
    if(!step || step==='ending')return;
    // Game.simulate may already have replaced the previous focus. Release
    // our close-up independently, without clearing another visitor's focus.
    if(a.familyView===actor.featherPoint)a.familyView=null;
    a.inspectFeather=false;a.featherBearing=null;
    this.age+=dt;
    this.reply=Math.max(0,this.reply-dt);this.debounce=Math.max(0,this.debounce-dt);
    if((this.checkAt=(this.checkAt||0)-dt)<=0) {
      this.checkAt=.75;
      const sites=[this.home,this.shelter,this.alternate,this.friend];
      if(sites.some(s=>closed(g,s.tree)))this.layout(sites.map(s=>homeKey(g,s.tree)));
    }
    if(this.gustAt!=null) {
      const elapsed=g.t-this.gustAt;
      this.storm=.82*Math.min(1,elapsed/3,Math.max(0,(24-elapsed)/10));
    }
    const p=this.pending;
    if(p && g.t>=p.at && p.actor===actor && p.step===step) {
      this.reply=2;this.pending=null;this.heard=true;
      const pos=actor.source;
      const pan=Math.sin(a.yaw-Math.atan2(a.pos.x-pos.x,a.pos.z-pos.z));
      g.voices.pip(pan,.89);this.showPip();
      if(step==='answer')this.confirmed=true;
    }
    actor.update(dt);
    if(step==='feather' && this.looked && this.on(this.refuge) && this.timer>0) {
      a.familyView=actor.featherPoint; a.inspectFeather=true;
      // Face the vane broadside, from the side away from the perched
      // bird. The player keeps full manual camera and zoom control.
      const bearing=actor.feather.rotation.y;
      const dot=(a.familyView.x-a.pos.x)*Math.sin(bearing)+(a.familyView.z-a.pos.z)*Math.cos(bearing);
      a.featherBearing=dot<0?bearing+Math.PI:bearing;
    }
    // The visual rhythm is the same with the speaker muted. Keep
    // directional information in the objective instead of covering Pip.
    if(this.signal?.firstElementChild) {
      const age=2-this.reply;
      this.signal.hidden=age<.23 || this.reply<=0 || g.photo;
      if(!this.signal.hidden) {
        const pos=actor.source;
        const angle=a.yaw-Math.atan2(a.pos.x-pos.x,a.pos.z-pos.z);
        this.signal.firstElementChild.style.transform='rotate('+angle+'rad)';
        // The two bill dips peak at .32 and .65 s. Give both beats
        // a readable label too, even with sound and motion switched off.
        this.signal.lastChild.textContent=g.rig.reduced ? ' Pip · two taps' :
          age<.60?' Pip · tap':age<.98?' Pip · tap, tap':' Pip’s reply';
        this.signal.dataset.beat=g.rig.reduced?'3':age<.60?'1':age<.98?'2':'3';
      }
    }
    const prev=this.timer;
    this.timer=Math.max(0,this.timer-dt);
    switch(step) {
      case 'play':
        if(prev && !this.timer && this.on(this.home))this.complete=step;
        break;
      case 'explore':
        if(a.state==='fly' && distance(a.pos,this.post)<62){
          this.high=a.pos.y>g.env.waterLevel+26;
          this.setRefuge(false);this.complete=step;
        }
        break;
      case 'shelter':
        if(this.on(this.shelter)||this.on(this.alternate)){
          this.setRefuge(this.on(this.alternate));this.complete=step;
        }
        break;
      case 'feather':
        if(this.heard || (this.looked && !this.timer))this.complete=step;
        break;
      case 'answer':
        if(this.confirmed && this.reply<.68)this.complete=step;
        else if(this.age>12 && !this.heard && this.reply<=0 && this.waited===0) {
          this.waited=1;this.reply=2;this.showPip();
        }
        break;
      case 'reunite':
        if(!this.on(this.friend))this.timer=0;
        else if(prev && !this.timer && actor.paired)this.complete=step;
        break;
      case 'leadHome':
        if(this.on(this.home) && actor.settled && actor.paired && this.invited)this.complete=step;
        break;
    }
  }
  objective(){
    switch(this.step){
      case 'play':return this.shared===null?'A storm is coming. Help your friend Pip get home safely.':'Watch Pip answer with two taps.';
      case 'explore':return 'Fly with Pip to the river. Guide can help you steer.';
      case 'shelter':return this.far?'Pip vanished! Try the farther shelter.':'Pip vanished! Perch here or use Look to find another shelter.';
      case 'feather':return this.on(this.friend)?'Pip is here! Call and listen for two taps.':this.looked?'A pale feather points across the river.':'Use Look to check the bark for a feather, or fly to Pip if you see him.';
      case 'answer':return this.heard?'Two taps. That’s Pip!':this.pending?'Listen for two taps.':'Call and watch for Pip’s two taps.';
      case 'reunite':return !this.on(this.friend)?'Follow the reply. Perch beside Pip.':
        !this.actor.paired?'Wait for Pip to settle beside you.':
        this.timer?'Pip lifts his crest. Watch for two taps.':'Two taps again. Answer Pip.';
      case 'leadHome':return this.on(this.home)?'Wait for Pip to settle beside you.':this.invited?'Keep Pip close on the flight home. Call to regroup.':'Invite Pip to follow you home.';
      default:return '';
    }
  }
  hint(touch = false) {
    const a=this.g.animal,s=this.step;
    const call=touch ? 'Tap Call' : 'Tap Call or press R';
    if(a.state==='approach')return 'Reaching for the branch…';
    if(s==='play' && this.on(this.home))return this.shared===null?(touch
      ? 'Tap Share to give Pip the gumnut, or Keep it.'
      : 'Share the gumnut (E) or keep it (R).'):'';
    // A player can spot and reach Pip without inspecting the feather.
    // At his tree, answer him instead of sending the player back upriver.
    if(s==='feather' && this.on(this.friend))return this.pending || this.heard?'':call;
    if(s==='feather' && this.on(this.refuge))return this.looked?'':(touch ? 'Tap Look' : 'Tap Look or press F');
    if(s==='answer')return this.pending || this.heard?'':call;
    if(s==='reunite' && this.on(this.friend))return this.timer||!this.actor.paired?'':call;
    if(s==='leadHome' && !this.invited)return (touch ? 'Tap Lead home' : 'Lead home or press R');
    if(s==='leadHome' && this.on(this.home))return '';
    if(a.state!=='fly')return (touch ? 'Hold Take off to fly' : 'Hold Take off or Space to fly');
    if(this.landing())return (touch ? 'Tap Perch' : 'Tap Perch or press E');
    if(this.assist)return 'Steer to take over';
    if(this.lift==='Climb')return (touch ? 'Hold Flap and steer up' : 'Hold Flap or Space and steer up');
    if(this.lift==='Descend')return 'Release Flap and steer down';
    return (touch ? 'Release Flap to glide' : 'Release Flap or Space to glide');
  }
  get callLabel() {return this.step==='play'?'Keep':this.step==='leadHome'&&!this.invited?'Lead home':'Call';}
  finish() {
    this.assist=false;this.ending=0;this.reply=2; this.pending=null;
    delete wildRecord(this.g).lostFeather;
    this.g.voices.pip(.15,.8);
    const skip=document.getElementById('nightSkip');
    skip.textContent='Skip ending';skip.onclick=()=>this.skip();skip.hidden=false;
    document.body.classList.add('nightEnd');
    document.getElementById('summary').classList.add('reunion');
    skip.focus({preventScroll:true});
  }
  finalFrame(dt) {
    const {g}=this;
    if(this.over || g.paused)return;
    this.ending+=dt;g.t+=dt;this.reply=Math.max(0,this.reply-dt);
    g.animal.animate(dt,g.rig.mode==='first');
    this.actor.update(dt);
    if(this.ending>1.8 && !this.chorus){this.chorus=true;g.voices.screech(-.45,.28);}
    g.rig.update(dt,g.animal,g.input.read());
    if(this.ending>4.65)this.skip();
  }
  skip() {
    this.over=true;
    document.getElementById('summary').classList.remove('reunion');
    document.getElementById('nightSkip').hidden=true;
    document.getElementById('sumAgain').focus({preventScroll:true});
  }
  dispose(){
    if(this.g.animal.inspectFeather){this.g.animal.familyView=null;this.g.animal.inspectFeather=false;this.g.animal.featherBearing=null;}
    this.actor.dispose();this.pending=null;
    Object.assign(this.g.eco.weather,this.oldWeather);
    if(this.signal){this.signal.hidden=true;
      if(this.signal.lastChild)this.signal.lastChild.textContent=' Mum’s call';}
    this.g.hud.showMarks([],0);
    document.body.classList.remove('nightFlight','featherFlight','nightEnd');
    document.getElementById('summary').classList.remove('reunion');
    const skip=document.getElementById('nightSkip');
    skip.hidden=true;skip.onclick=null;skip.textContent='Skip reunion';
  }
}
