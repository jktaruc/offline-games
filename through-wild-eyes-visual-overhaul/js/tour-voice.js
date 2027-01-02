import { score } from './river-cue.js?v=a9fa3c7d43';
import { lines, cueNumbers } from './spoken-lines.js?v=a9fa3c7d43';
const $ = id => document.getElementById(id);
const now = () => performance.now()/1000;

export function documentaryLine(tour) {
  if (!tour?.film || tour.replay || tour.ended) return '';
  const id=(tour.species==='flyingfox'?'fox':'bird')+'-doc-'+tour.chapter;
  return tour.cue===cueNumbers[id] && tour.displayed===lines[id] ? id : '';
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

    this.labels();
  }
  interrupt() {
    this.ticket={};
    this.pending=false;
    const a=this.g.amb;
    if (this.utterance) a.stop(this.utterance,0);
    this.utterance=null;
    a.duck(false);
    if (this.current && !this.g.paused && !document.hidden) this.captions(true);
    else $('spoken').hidden=true;
  }
  protect() {
    // A player call or an answer takes precedence even during file loading.
    if (this.current && this.said) this.interrupt();
  }
  stop() {
    if (this.temporary) {
      $('tCaption').hidden=this.settings.tourNotes===false;
      this.temporary=false;
    }
    this.current=''; this.said=false;
    this.interrupt();
  }
  captions(fallback=false) {
    const s=this.settings, film=this.g.tour;
    if (film && fallback && s.tourNotes===false && this.settings.narrate) {
      // Show just this line on a failed decode, respecting the CC setting afterwards.
      this.temporary=true;
      $('tCaption').hidden=false;
    }
    $('spokenText').textContent=!film && (fallback || s.subtitles) ? lines[this.current] || '' : '';
    $('spoken').hidden=!this.current || this.g.paused || document.hidden;
  }
  replay() {
    if (!this.last) return;
    if (this.g.tour && this.last!==documentaryLine(this.g.tour)) return;
    this.line(this.last);
    this.update();
  }
  line(id) {
    this.stop();
    this.current=this.last=id;
    this.expires=now()+Math.max(4,lines[id].length/13);
    this.captions(!this.settings.narrate || !this.settings.audio.master || !this.settings.audio.narration);
    this.labels();
  }
  beat(id) {
    if (this.played.has(id)) return;
    this.played.add(id);
    if (score[id]) this.music=score[id];
    this.line(id);
  }
  arrival() {
    this.beat('fox-home');
  }
  adventure() {
    const g=this.g;
    if (g.dusk) {
      const step=g.dusk.step;
      if (step==='scent' || step==='nectar') this.beat('fox-leave');
      if (step==='carry') this.beat('fox-carry');
      if (step==='home') this.beat('fox-city');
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
      g.amb.score(id);
    }
  }
  update() {
    const g=this.g,a=g.amb,t=g.tour;
    if (g.paused || g.photo || document.hidden || t && (t.hold || t.ended || !g.autopilot.on || t.replay)) {
      if (this.current) { this.stop(); this.cue=''; }
      return;
    }
    if (t) {
      const id=g.rig.mode==='cinematic' && t.rate<=1 ? documentaryLine(t) : '';
      if (id!==this.cue) {
        this.cue=id;
        if (id) this.line(id);
        else { this.stop(); this.last=''; this.labels(); }
      }
    } else this.adventure();
    if (!this.current) return;
    // Autostart can sit at the opening perch for longer than the subtitle.
    // Keep that observation eligible until a gesture, a skip or a scene change.
    if (this.current==='bird-play' && !this.utterance) {
      if (g.feather?.step!=='play' || g.feather.shared!=null) {
        this.stop();
        return;
      }
      if (!this.said && !a.unsupported && this.settings.narrate && a.levels.master && a.levels.narration)
        this.expires=now()+5;
    }
    // The family signal runs on simulation time, including during the reunion shot.
    // Never start a sentence in the gap between a call and its reply.
    if (!this.said && (g.night?.kin.wait != null || g.feather?.pending != null || a.ctx?.currentTime < g.voices.priorityUntil)) {
      this.expires=now()+5;
      return;
    }
    if (now()>this.expires && !this.pending && !this.utterance && (!t || this.said || !this.settings.narrate)) { this.stop(); return; }
    if (this.said || !this.settings.narrate || !a.audible || !a.levels.narration ||
        a.ctx.currentTime < g.voices.priorityUntil) return;
    const ticket=this.ticket,valid=()=>this.ticket===ticket;
    this.said=true;
    this.pending=true;
    a.play(this.current,'narration',.87,{important:true,ttl:8,valid,
      finish:()=>{if(valid())this.stop();}
    }).then(s=>{
      if (!valid()) { if (s) a.stop(s,0); return; }
      this.pending=false;
      if (!s) { this.expires=now()+4;this.captions(true); return; }
      this.utterance=s;
      this.captions();
      a.duck(true);
    });
  }
}
