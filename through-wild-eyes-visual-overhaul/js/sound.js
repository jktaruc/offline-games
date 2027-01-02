// Recorded calls and edited Foley. See audio/credits.txt for the distinctions.
export function bearingPan(g, point, listener = g.animal.pos) {
  const x = point.x-listener.x, z = point.z-listener.z;
  // Project onto screen-right, including a turned head, a perch close-up
  // or a cinematic camera. Keep distance relative to the animal.
  const q=g.camera?.quaternion;
  const yaw=g.rig?.mode==='third' ? g.rig.chase+g.rig.yawOff : g.animal.yaw;
  const right=q ? (1-2*(q.y*q.y+q.z*q.z))*x+2*(q.x*q.z-q.y*q.w)*z
    : Math.cos(yaw)*x-Math.sin(yaw)*z;
  return Math.max(-.88, Math.min(.88, right/Math.max(1,Math.hypot(x,z)))) || 0;
}
export class Voices {
  constructor(amb) { this.amb = amb; this.last = {}; this.seed = 9873; }
  random() {
    this.seed = (Math.imul(1664525,this.seed)+1013904223)>>>0;
    return this.seed / 4294967296;
  }
  variant(id) { return id+'-'+(this.last[id] = this.last[id] === 1 ? 2 : 1); }
  contact(species,pan,vol,role,delay=0) {
    const a = this.amb;
    if (!a.audible || !a.levels.calls) return;
    const familiar = role === 'friend' || role === 'mother';
    const near = familiar || role === 'signal' || vol > .66;
    const key = familiar ? role : role==='signal' ? 'signal'+Math.sign(pan) : near ? 'caller' : 'distant';
    const now = a.ctx.currentTime;
    if (now < a.cool.get(key) || (!near && (a.ducked || now < this.priorityUntil))) return;
    if (near) {
      this.priorityUntil = Math.max(this.priorityUntil || 0,now + delay + 1.9);
      a.g.tourVoice?.protect();
    }
    // The familiar answer keeps its pitch and identity across the journey.
    const id = familiar ? species+'-3' : this.variant(species);
    a.play(id,'calls',vol * (.73+this.random()*.12),{
      // Leave the second half of the exchange clear for Pip's answer.
      duration:role==='signal' && species==='cockatoo' && a.g.feather ? .8 : undefined,
      important:near,key,delay,pan,rate:familiar ? 1 : .975+this.random()*.05,
      gap:familiar ? 1.8 : near ? .56 : 4+this.random()*4,ttl:near ? .8 : .32
    }).then(s=>{if (near && s) this.priorityUntil = Math.max(this.priorityUntil,s.end+.12);});
  }
  screech(pan=0,vol=1,role) { this.contact('cockatoo',pan,vol,role); }
  chatter(pan=0,vol=1,role) { this.contact('fox',pan,vol,role); }
  pip(pan=0,vol=.8) {
    // Match the two head dips and the open bill in FeatherFriend.
    const a=this.amb;
    if (!a.audible || a.ctx.currentTime < a.cool.get('friend')) return;
    const pip=a.g.feather?.actor?.source;
    if (pip) pan=bearingPan(a.g,pip);
    for (const delay of [.32,.65]) {
      a.play('crack','effects',vol*.29,{key:'tap'+delay,delay,pan,gap:1.5,offset:.035,duration:.16,
        rate:delay===.32 ? 1.18 : 1.08,fade:.005,important:true});
    }
    this.contact('cockatoo',pan,vol,'friend',.88);
  }
  kin(pan,volume,young=false) {
    const g=this.amb.g, mother=g.night?.family?.source;
    if (!young && mother) pan=bearingPan(g,mother);
    this.contact('fox',pan,volume,young?'signal':'mother');
  }
  colony(pan,volume) {
    const a=this.amb;
    if (a.ducked) return;
    const opening=a.g.dusk?.step==='leave';
    a.play('colony','calls',.23*volume,{pan,gap:18+this.random()*10,fade:.35,
      ttl:opening?Infinity:.4,valid:()=>!a.ducked && (!opening || a.g.dusk?.step==='leave')});
  }
  effect(id,level,gap=.45,key=id,pan=0) {
    this.amb.play(id,'effects',level*(.86+this.random()*.14),{
      key,gap,pan,rate:.94+this.random()*.12,ttl:.24,fade:.006
    });
  }
  wing(species,strength=1) {
    const a=this.amb;
    if (!a.audible || !a.levels.effects || a.ctx.currentTime<a.cool.get('wing')) return;
    const bird=species!=='flyingfox', now=a.ctx.currentTime;
    // A stronger downstroke after a glide, then quieter, irregular groups.
    // Keep each attack tied to the animation and alternate the two takes.
    if (!this.strokes || now-this.lastWing>1 || strength>1) {
      this.strokes=3+Math.floor(this.random()*4);
      this.effort=.76+this.random()*.18;
    } else strength*=this.effort;
    this.lastWing=now;
    this.strokes--;
    this.effect(this.variant(bird?'bird-wing':'fox-wing'),.26*strength,.24,'wing',(this.random()-.5)*.35);
  }
  meal(kind) { this.effect(kind==='water'||kind==='blossom'?'drink':kind==='gumnut'||kind==='lawn'?'crack':'feed',.5); }
  grip(landing=false) { this.effect(landing?'land':'climb',landing?.44:.21,.65); }
  leaves() { this.effect('preen',.17,1.35); }
  step() { this.effect('climb',.13,.88); }
  splash() { this.effect('drink',.43,.65); }
  rummage() { this.leaves(); }
  rain(level) { this.rainLevel=level; }
  thunder() { this.amb.play('rain','ambience',.09,{gap:20,fade:1}); }
  // Legacy modes can still request a short contact or rustle.
  burst({f,vol}) { this.effect(f>1500?'preen':'land',Math.min(.3,vol*3),.7); }
  // No unverified stand-ins for local fauna. Their visible reactions and
  // existing captions remain available while awaiting cleared recordings.
  croak() {}
  growl() {}
  laugh(vol=1,pan=0) { this.amb.play('kookaburra','calls',.25*vol,{pan,gap:35}); }
  quack(vol=1,n,pan=0) { this.amb.play('duck','calls',.3*vol,{pan,gap:9}); }
  peep() {}
  bark(vol=1) { this.amb.play('bark','calls',.26*vol,{gap:14}); }
}
