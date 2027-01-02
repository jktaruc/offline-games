import { score } from './river-cue.js?v=7f26312366';
import { lines, cueNumbers } from './spoken-lines.js?v=7f26312366';
const $ = id => document.getElementById(id);
const now = () => performance.now()/1000;

export function documentaryLine(tour) {
  if (!tour?.film || tour.replay || tour.ended) return '';
  const id=(tour.species==='flyingfox'?'fox':'bird')+'-doc-'+tour.chapter;
  return tour.cue===cueNumbers[id] && tour.displayed===lines[id] ? id : '';
}

function activeLine(g) {
  const t=g.tour;
  return t && g.autopilot.on && !t.hold && t.rate<=1 && g.rig.mode==='cinematic' ? documentaryLine(t) : '';
}

export class TourVoice {
  constructor(game) {
    this.g=game;
    this.settings=game.save.settings;
    this.reset();
    $('ldVoice').hidden=$('tVoice').hidden=false;
    $('ldNarration').onchange=()=>this.enable($('ldNarration').checked);
    $('tVoice').onclick=$('narrate').onclick=()=>this.enable(!this.settings.narrate);
    $('skipLine').onclick=()=>this.stop();
    $('replayLine').onclick=()=>this.replay();
    $('repeatLine').onclick=()=>{ game.hud.closeMenu(); this.replay(); };
    $('muteAudio').onclick=()=>{
      const a=this.settings.audio;
      if (a.master) { a.previous=a.master; a.master=0; }
      else { a.master=Math.min(1,Number(a.previous)||.8); game.amb.unlock(true); }
      $('a_master').value=a.master;
      game.applyAudio(); game.persist(); this.labels();
    };
    this.labels();
  }
  labels() {
    const s=this.settings;
    $('ldNarration').checked=s.narrate;
    for (const id of ['narrate','tVoice']) {
      $(id).textContent=(id==='tVoice'?'Voice':'Narration')+(s.narrate?' on':' off');
      $(id).setAttribute('aria-pressed',String(s.narrate));
    }
    // A 6–8 second recording cannot fit its five-second shot at double speed.
    this.fast=this.g.tour?.rate>1;
    $('tVoice').disabled=this.fast;
    if (this.fast && s.narrate) $('tVoice').textContent='Voice paused';
    $('tVoice').setAttribute('aria-label',this.fast?'Narration unavailable at double speed':'Narrate selected scenes');
    $('muteAudio').textContent=s.audio.master?'Mute all':'Unmute';
    $('repeatLine').disabled=!this.last;
  }
  enable(on) {
    this.settings.narrate=on;
    this.labels(); this.g.persist();
    if (!on) this.interrupt();
    else if (this.current && !this.g.paused) this.replay();
  }
  reset() {
    this.stop();
    this.played=new Set();
    this.current=this.last=this.cue=this.music='';
    this.preparedCity=false;
    this.labels();
  }
  interrupt(preserve=this.g.paused) {
    // A page hide can be followed by multiple context and visibility events.
    // Keep just one position in the original clip, never a paused audio node.
    const a=this.g.amb, s=this.utterance;
    const remaining=s ? s.end-a.ctx.currentTime : 0;
    this.held=!!(preserve && this.current && this.settings.narrate &&
      a.levels.master && a.levels.narration &&
      (this.pending || this.held || remaining>.18 || (!this.said && !this.replaying)));
    if (!this.held) this.offset=0;
    else {
      if (s) this.offset=Math.max(0,s.src.buffer.duration-remaining);
      this.said=false;
    }
    this.ticket={};
    this.pending=false;
    if (s) a.stop(s,0);
    this.utterance=null;
    a.duck(false);
    if (this.current && !this.g.paused && !document.hidden) this.captions(!this.held);
    else $('spoken').hidden=true;
  }
  protect() {
    // Leave the whole call and answer clear, then finish the sentence only
    // if the animal is still in the relevant scene.
    if (this.current && this.said) this.interrupt(true);
  }
  stop() {
    this.restoreCaptions();
    this.current=''; this.said=false;
    this.interrupt();
  }
  restoreCaptions() {
    if (!this.temporary) return;
    $('tCaption').hidden=this.settings.tourNotes===false;
    this.temporary=false;
  }
  captions(fallback=false) {
    const s=this.settings, film=this.g.tour;
    if (film && fallback && s.tourNotes===false && this.settings.narrate) {
      // Direct links can start before the first audio gesture. Show just
      // this line until the recording starts or the shot changes.
      this.temporary=true;
      $('tCaption').hidden=false;
    } else this.restoreCaptions();
    $('spokenText').textContent=!film && (fallback || s.subtitles) ? lines[this.current] || '' : '';
    $('spoken').hidden=!this.current || this.g.paused || document.hidden || !!film?.replay;
  }
  replay() {
    if (!this.last) return;
    if (this.g.tour && this.last!==documentaryLine(this.g.tour)) return;
    this.line(this.last,true);
    this.update();
  }
  line(id,replay=false) {
    this.stop();
    this.replaying=replay;
    this.current=this.last=id;
    this.expires=now()+Math.max(4,lines[id].length/13);
    this.captions(!this.settings.narrate || !this.settings.audio.master || !this.settings.audio.narration ||
      (this.g.tour && !this.g.amb.audible));
    this.labels();
  }
  beat(id) {
    if (this.played.has(id)) return;
    this.played.add(id);
    if (score[id]) this.music=id;
    this.line(id);
  }
  arrival() {
    this.beat('fox-home');
  }
  // Deferred audio is eligible for the visible story beat only. GPU stalls
  // must not consume an arbitrary wall-clock allowance during first launch.
  matches(id) {
    const {dusk:d,feather:f}=this.g;
    switch(id) {
      case 'bird-play': return f?.step==='play' && f.shared==null;
      case 'bird-storm': return f?.step==='shelter';
      case 'bird-reply': return f?.step==='answer' || f?.step==='reunite';
      case 'bird-home': return f?.step==='leadHome' && f.invited;
      case 'fox-leave': return !d || d.step==='scent' || d.step==='nectar';
      case 'fox-carry': return !d || d.step==='carry';
      case 'fox-city': return d?.step==='city' || (d?.step==='home' && (d.back?.length ?? 7)>=6);
      default:return true;
    }
  }
  adventure() {
    const g=this.g;
    if (g.dusk) {
      const step=g.dusk.step;
      if (step==='scent' || step==='nectar') this.beat('fox-leave');
      if (step==='carry') this.beat('fox-carry');
      if (step==='city' && !this.preparedCity && g.amb.audible) {
        this.preparedCity=true;
        if (this.settings.narrate && g.amb.levels.narration) g.amb.load('fox-city',true);
        if (g.amb.levels.music) g.amb.load('lattice',true);
      }
      if (g.dusk.revealing || step==='home') this.beat('fox-city');
    } else if (g.feather) {
      const f=g.feather;
      if (f.step==='play' && f.shared==null) this.beat('bird-play');
      if (f.step==='shelter') this.beat('bird-storm');
      if (f.heard && f.confirmed && f.reply>0 && ['answer','reunite'].includes(f.step)) this.beat('bird-reply');
      if (f.step==='leadHome' && f.invited) this.beat('bird-home');
    }
    if (this.music && g.amb.audible) {
      const id=this.music;
      this.music='';
      if (this.matches(id)) g.amb.score(score[id],()=>this.matches(id));
    }
  }
  update() {
    const g=this.g,a=g.amb,t=g.tour;
    if (t && this.fast!==(t.rate>1)) this.labels();
    // A ten-second replay returns to exactly the same live frame as pause.
    if (g.paused || g.photo || document.hidden || t?.hold || t?.replay) {
      if (this.current && !this.held) {
        this.interrupt(true);
        // A line at its tail has already been heard. Keep the film cue so
        // unpausing on that same shot cannot restart the whole sentence.
        if (!this.held) this.stop();
      }
      return;
    }
    if (t && (t.ended || !g.autopilot.on)) {
      if (this.cue || this.last) { this.stop(); this.cue=this.last=''; this.labels(); }
      return;
    }
    if (t) {
      const id=activeLine(g);
      if (id!==this.cue) {
        this.cue=id;
        if (id) this.line(id);
        else { this.stop(); this.last=''; this.labels(); }
      }
    } else this.adventure();
    if (!this.current) return;
    // Autostart can sit at the opening perch for longer than the subtitle.
    // Keep that observation eligible until a gesture, a skip or a scene change.
    if (!this.utterance && !this.replaying && !this.matches(this.current)) {
      this.stop();
      return;
    }
    if (this.held) {
      if (!a.audible) return;
      this.held=false;
      this.expires=now()+5;
    }
    if (this.current==='bird-play' && !this.said && !a.unsupported && this.settings.narrate &&
        a.levels.master && a.levels.narration) this.expires=now()+5;
    // The family signal runs on simulation time, including during the reunion shot.
    // Never start a sentence in the gap between a call and its reply.
    if (!this.said && (g.night?.kin.wait != null || g.feather?.pending != null || a.ctx?.currentTime < g.voices.priorityUntil)) {
      this.expires=now()+5;
      return;
    }
    if (now()>this.expires && !this.pending && !this.utterance && (!t || this.said || !this.settings.narrate)) { this.stop(); return; }
    if (this.said || !this.settings.narrate || !a.audible || !a.levels.narration ||
        a.ctx.currentTime < g.voices.priorityUntil) return;
    const ticket=this.ticket,same=()=>this.ticket===ticket;
    const valid=()=>same() && (t ? g.tour===t && this.current===activeLine(g) :
      this.replaying || this.matches(this.current));
    this.said=true;
    this.pending=true;
    a.play(this.current,'narration',.87,{important:true,ttl:t?8:Infinity,valid,offset:this.offset,
      finish:()=>{if(same())this.stop();}
    }).then(s=>{
      if (!same()) { if (s) a.stop(s,0); return; }
      this.pending=false;
      if (!s) { this.expires=now()+4;this.captions(true); return; }
      this.utterance=s;
      this.captions();
      a.duck(true);
    });
  }
}
