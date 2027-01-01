// These are two residents of each habitat, separate from the player's
// travelling family. Only completed encounters leave an enduring memory.
import { manual, wildRecord } from './wild-memory.js?v=9b48e3f8b8';

const birds = [
  ['Kip', 'Quick to grab a twig, even when Luma has the other end.'],
  ['Luma', 'Patient and affectionate. Often stops to tidy Kip’s crest.'],
];
const foxes = [
  ['Pico', 'Usually the first to stretch a wing and invite a game.'],
  ['Fern', 'Watches from a safe distance before reaching back.'],
];
const valid = value => value==='share' || value==='squabble' || value==='explore';
const cap = (n,limit) => Number.isSafeInteger(n) && n>0 ? Math.min(n,limit) : 0;

class PairHistory {
  constructor(g,species,characters) {
    this.g=g;
    this.species=species;
    this.characters=characters;
    this.names=characters.map(([name])=>name).join(' & ');
    this.turn=0;
    this.ease=0;
    this.last=null;
    this.resetVisit();
  }
  resetVisit() {
    this.sensitiveUntil=this.quietUntil=-Infinity;
    const m=this.g.save?.species?.[this.species]?.wild?.playmates;
    this.turn=m?.v===1 && valid(m.last) ? cap(m.turn,999) : 0;
    this.last=this.turn ? m.last : null;
    this.swing=this.last==='explore' && this.species==='cockatoo' && m.swing===true;
    this.ease=this.turn ? cap(m.ease,3) : 0;
  }
  get focus() {
    const g=this.g;
    return this.species==='cockatoo' ? g.birdLife?.focus :
      g.foxLife?.play?.root.visible ? g.foxLife.play.focus : null;
  }
  get cautious() {return this.g.t<this.quietUntil;}
  get wary() {return this.cautious || this.last==='squabble';}
  get familiar() {return this.ease>0 && !this.wary;}
  get mood() {
    if(this.cautious)return 'Keeping quiet';
    if(this.last==='squabble')return 'A little wary';
    if(this.ease>=2)return 'Close friends';
    if(this.familiar)return 'At ease together';
    return 'Getting acquainted';
  }
  get note() {
    if(this.cautious)return 'Two calls close together have put them on alert. Give them a little quiet.';
    if(this.last==='squabble')return this.species==='cockatoo' ?
      'Kip snatched the twig. Luma is giving him a little space.' :
      'The game got rough. Fern hangs back for now.';
    if(this.swing)return 'Kip swung underneath the branch while Luma watched. They are at ease together again.';
    if(this.last==='explore')return this.species==='cockatoo' ?
      'They inspected a twig together. Luma is more willing to share.' :
      'They inspected a fruiting twig together. Fern is growing more confident.';
    if(this.last==='share')return this.species==='cockatoo' ?
      'They passed a twig between them. Look for a gentler exchange next time.' :
      'Pico and Fern have played together. Fern is quicker to join in now.';
    return this.species==='cockatoo' ?
      'After the gumnuts, watch who gets hold of the twig.' :
      'Watch how long it takes Fern to answer Pico’s invitation.';
  }
  call() {
    const s=this.focus,g=this.g;
    // On sparse canopies the nursery can be across the camp from the start.
    const earshot=this.species==='flyingfox' ? 28 : 16;
    if(!s || g.animal.pos.distanceToSquared(s.point)>earshot*earshot)return;
    if(g.t<this.sensitiveUntil)this.quietUntil=g.t+14;
    this.sensitiveUntil=g.t+5;
  }
  finish(what) {
    const g=this.g, shot=this.focus;
    if(!valid(what) || !shot || !manual(g) || g.mode!=='free' ||
       g.animal.species.id!==this.species || g.sky?.danger || g.growth?.piloting ||
       ['storm','building'].includes(g.eco?.weather?.phase))return false;
    // Avoid progressing distant pairs while visiting an unrelated tree.
    if((!g.lens?.active || g.lens.shot!==shot) &&
       g.animal.pos.distanceToSquared(shot.point)>18*18)return false;
    const r=wildRecord(g);
    if(r.playmates?.v>1)return false;
    this.turn=Math.min(999,this.turn+1);
    this.ease=what==='squabble' ? Math.max(0,this.ease-1) : Math.min(3,this.ease+1);
    this.last=what;
    this.swing=what==='explore' && this.species==='cockatoo' && !!g.birdLife?.twigs?.swing;
    r.playmates={v:1,turn:this.turn,ease:this.ease,last:what,swing:this.swing};
    // Ordinary autosaves and page hiding capture later, repeated games.
    if(this.turn<=3 || what==='squabble')g.persist();
    return true;
  }
}

// The local parent and youngster already remember their trust, food and
// flight lessons. Read their existing record instead of keeping a second one.
const localBirds=[
  ['Banksia','Usually turns towards a new call first.'],
  ['Sprig','Checks where Banksia is looking before following that gaze.'],
];
const localFoxes=[
  ['Acacia','Protective. Checks on Dew at the sound of a stranger.'],
  ['Dew','A curious youngster. Often the first to turn towards a call.'],
];
class LocalFamily {
  constructor(g) {this.g=g;}
  get characters(){return this.g.animal.species.id==='cockatoo' ? localBirds : localFoxes;}
  get names(){return this.g.neighbours.names.join(' & ');}
  get turn(){return this.g.neighbours.mem.meals;}
  get cautious(){return !!this.g.neighbours.mem.rival;}
  get mood(){
    return this.cautious ? 'Keeping their distance' :
      this.g.neighbours.friendly ? 'A familiar voice' : 'Listening together';
  }
  get note(){
    const n=this.g.neighbours;
    if(this.cautious)return 'Their last feeding patch was emptied. Leave them a share next time.';
    if(n.friendly)return n.names[1]+' knows your voice and can answer when you call near the resting pair.';
    return this.turn ? n.names[1]+' has started watching how '+n.names[0]+' feeds.' :
      n.names[0]+' makes the first trip for food alone.';
  }
}

export class Playmates {
  constructor(g) {
    this.g=g;
    this.family=new LocalFamily(g);
    this.birds=new PairHistory(g,'cockatoo',birds);
    this.foxes=new PairHistory(g,'flyingfox',foxes);
  }
  get current() {
    const id=this.g.animal?.species.id;
    return id==='cockatoo' ? this.birds : id==='flyingfox' ? this.foxes : null;
  }
  at(shot) {
    if(shot && shot===this.g.lens?.family && this.g.neighbours?.mem)return this.family;
    const pair=this.current;
    return shot && pair?.focus===shot ? pair : null;
  }
}
