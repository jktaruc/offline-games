// Local to this edition. Keep the shared park and other games on their own mixer.
// Source nodes are single-use. Reuse mixer strips and the decoded samples instead.
const clamp = n => Math.max(0, Math.min(1, n));
const channels = ['music','narration','calls','ambience','effects'];
const MAX_BYTES = 26 * 1024 * 1024;
const MAX_VOICES = 16;
const FETCH_MS = 10000;
const RETRY_MS = 5000;
const $ = id => document.getElementById(id);
const bytes = b => b.length * b.numberOfChannels * 4;

export class ParkAudio {
  constructor(game,button=$('enableSound')) {
    this.g = game;
    this.levels = game.save.settings.audio;
    this.ctx = null;
    this.cache = new Map();
    this.loading = new Map();
    this.failed = new Map();
    this.queue = [];
    this.inFlight = this.decodedBytes = this.peakBytes = this.peakVoices = this.epoch = 0;
    this.live = new Set();
    this.cool = new Map();
    this.pool = [];
    this.button = button;
    this.wake = e => {
      if (e && (!e.isTrusted || e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey ||
        (e.button != null && e.button !== 0))) return;
      if (this.levels.master && !document.hidden) this.unlock(true);
    };
    for (const k of ['pointerdown','touchend','click','keydown'])
      window.addEventListener(k,this.wake,{capture:true,passive:true});
    this.button.onclick = () => this.wake();
    const sleep = () => {
      this.away = true;
      this.silence();
      this.g.tourVoice?.interrupt(true);
      if (this.ctx?.state === 'running') this.ctx.suspend().catch(()=>{}).then(()=>this.recover());
    };
    const back = () => { this.away = document.hidden; this.recover(); };
    document.addEventListener('visibilitychange',()=>document.hidden ? sleep() : back());
    window.addEventListener('pagehide',sleep);
    window.addEventListener('pageshow',back);
    window.addEventListener('focus',back);
  }
  get running() { return this.ctx?.state === 'running'; }
  get audible() {
    const g = this.g;
    return this.running && !!this.levels.master && g.started && !this.away && !document.hidden &&
      !g.photo && !g.paused && !g.bench && !g.tour?.hold && !g.tour?.ended;
  }
  notice() {
    this.button.hidden = !this.g.started || !this.levels.master || this.running || this.g.bench || !!this.away;
    this.button.textContent = this.unsupported ? 'Sound unavailable · captions only' : 'Enable sound';
    this.button.disabled = !!this.unsupported;
  }
  recover() {
    if (this.away || document.hidden || !this.levels.master || !this.ctx) return;
    this.unlock(false);
  }
  unlock(gesture) {
    if (this.running || this.unsupported || !this.levels.master) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { this.unsupported = true; this.notice(); return; }
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        if (!gesture) return this.notice();
        this.open(new AC());
      }
      const c = this.ctx;
      // Call resume and start a buffer synchronously in the activation task.
      // Never await a network request, decoder or game load before doing this.
      if (gesture && !this.running) {
        const prime = c.createBufferSource();
        prime.buffer = c.createBuffer(1,1,c.sampleRate);
        prime.connect(this.master); prime.onended = () => prime.disconnect(); prime.start();
      }
      if (!this.running) c.resume().then(()=>this.notice(),()=>this.notice());
      this.primeStory();
    } catch { /* Safari may require a fresh activation after an interruption. */ }
    this.notice();
  }
  open(c) {
    this.ctx = c;
    this.pool = [];
    this.bus = {};
    this.master = c.createGain();
    const limiter = this.output = c.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.knee.value = 5;
    limiter.ratio.value = 10;
    this.master.connect(limiter).connect(c.destination);
    for (const k of channels) {
      const node = this.bus[k] = c.createGain();
      node.connect(this.master);
    }
    this.apply(true);
    c.onstatechange = () => {
      if (this.ctx !== c) return;
      this.notice();
      if (c.state !== 'running') {
        this.silence();
        this.g.tourVoice?.interrupt(true);
      }
    };
  }
  apply(immediate = false) {
    this.notice();
    if (!this.ctx) return;
    for (const key of ['master', ...channels]) {
      const knob = key === 'master' ? this.master.gain : this.bus[key].gain;
      const v = clamp(this.levels[key]) * (this.ducked && (key === 'music' || key === 'ambience') ? .34 : 1);
      const now = this.ctx.currentTime;
      knob.cancelScheduledValues(now);
      if (immediate || !v) knob.setValueAtTime(v,now);
      else knob.setTargetAtTime(v,now,this.ducked ? .06 : .17);
    }
    if (!this.levels.master) this.silence();
    if (this.g.tourVoice) this.g.tourVoice.labels();
  }
  duck(on) { if (this.ducked !== on) { this.ducked = on; this.apply(); } }
  // Start the selected story's short calls, voice and score before the first
  // expensive draw. On a blocked launch the same work starts on the gesture.
  primeStory() {
    const g=this.g;
    if (!this.ctx || !g.started || !this.levels.master || document.hidden || this.away) return;
    const fox=g.dusk?.step==='leave', bird=g.feather?.step==='play';
    if (!fox && !bird) return;
    if (this.levels.narration && g.save.settings.narrate) this.load(fox?'fox-leave':'bird-play',true);
    if (this.levels.calls) this.load(fox?'fox-3':'cockatoo-3',true);
    if (this.levels.music) this.load(fox?'leave':'play',true);
    if (bird && this.levels.effects) this.load('crack');
    if (fox && this.levels.calls) this.load('colony');
    if (this.levels.ambience) this.load('leaves');
  }
  // Coalesce requests. Reject work beyond a small queue instead of playing late effects.
  load(id,priority = false) {
    if (!this.ctx || (this.failed.get(id) || 0) > Date.now()) return Promise.resolve(null);
    if (this.cache.has(id)) {
      const b = this.cache.get(id);
      this.cache.delete(id); this.cache.set(id,b);
      return Promise.resolve(b);
    }
    if (this.loading.has(id)) return this.loading.get(id);
    // Leave two waiting slots available for the next call, voice or cue.
    if (this.queue.length >= (priority ? 12 : 10)) return Promise.resolve(null);
    const task = new Promise(resolve => this.queue[priority ? 'unshift' : 'push']({id,resolve}));
    this.loading.set(id,task);
    this.pump();
    return task;
  }
  async fetchSample(id) {
    const url='./audio/'+id+'.mp3?v='+this.g.opts.build, epoch=this.epoch;
    for (let attempt=0;attempt<2;attempt++) {
      const cancel=new AbortController(), start=performance.now();
      // A busy initial WebGL draw can block JS long enough for the timeout
      // task to beat a completed service-worker response. Give a late alarm
      // one fresh deadline. The timer covers only I/O, never decode.
      let timer=setTimeout(()=>{
        if (performance.now()-start > FETCH_MS*1.1)
          timer=setTimeout(()=>cancel.abort(),FETCH_MS);
        else cancel.abort();
      },FETCH_MS);
      try {
        const r=await fetch(url,{signal:cancel.signal});
        if (r.ok) return await r.arrayBuffer();
        if (r.status!==408 && r.status<500) break;
      } catch {
        // A transient network error or abort gets one shared retry.
      } finally { clearTimeout(timer); }
      if (epoch!==this.epoch || !this.levels.master || this.away || document.hidden) break;
    }
    throw Error('Audio unavailable: '+id);
  }
  async pump() {
    if (this.inFlight >= 2 || !this.queue.length) return;
    const {id,resolve} = this.queue.shift();
    this.inFlight++;
    try {
      const data = await this.fetchSample(id);
      const b = await this.ctx.decodeAudioData(data);
      this.failed.delete(id);
      const size = bytes(b);
      for (const [k,old] of this.cache) {
        if (size + this.decodedBytes <= MAX_BYTES) break;
        if ([...this.live].some(s=>s.id===k)) continue;
        this.cache.delete(k); this.decodedBytes -= bytes(old);
      }
      if (size + this.decodedBytes <= MAX_BYTES) {
        this.cache.set(id,b);
        this.decodedBytes += size;
        this.peakBytes = Math.max(this.peakBytes,this.decodedBytes);
        resolve(b);
      } else resolve(null);
    } catch {
      this.failed.set(id,Date.now()+RETRY_MS);
      resolve(null); // Missing or unsupported audio never stalls the game.
    } finally {
      this.loading.delete(id); this.inFlight--; this.pump();
    }
  }
  async play(id,bus,volume,options = {}) {
    const {gap=0,key=id,pan=0,rate=1,fade=.012,valid,important=false,ttl=.4,offset=0,delay=0,finish} = options;
    if (!this.audible || !this.levels[bus] || volume < .001) return null;
    const c = this.ctx, t = c.currentTime, epoch = this.epoch;
    if (t < this.cool.get(key)) return null;
    this.cool.set(key,t+gap);
    const buffer = await this.load(id,important);
    if (!buffer || !this.audible || epoch !== this.epoch || !this.levels[bus] ||
        c.currentTime - t > ttl || (valid && !valid()) ||
        this.live.size >= MAX_VOICES - (important ? 0 : 3)) return null;
    const strip = this.pool.pop() || {gain:c.createGain(),pan:c.createStereoPanner?.()};
    const src = c.createBufferSource(), now = Math.max(c.currentTime,t+delay);
    const duration = Math.min(buffer.duration-offset,options.duration ?? Infinity);
    const s = {id,bus,src,strip,end:now+duration/rate,important};
    src.loop = !!options.loop;
    src.buffer = buffer; src.playbackRate.value = rate;
    const g = strip.gain.gain;
    g.cancelScheduledValues(now); g.setValueAtTime(0,now);
    g.linearRampToValueAtTime(clamp(volume),Math.min(s.end,now+fade));
    if (options.duration) {
      g.setValueAtTime(clamp(volume),s.end-.045);
      g.linearRampToValueAtTime(0,s.end);
    }
    src.connect(strip.gain);
    if (strip.pan) {
      strip.pan.pan.value = Math.max(-1,Math.min(1,pan));
      strip.gain.connect(strip.pan).connect(this.bus[bus]);
    } else strip.gain.connect(this.bus[bus]);
    src.onended = () => {
      src.disconnect(); strip.gain.disconnect(); strip.pan?.disconnect();
      this.live.delete(s);
      if (this.ctx === c) this.pool.push(strip);
      finish?.(s);
    };
    this.live.add(s); this.peakVoices = Math.max(this.peakVoices,this.live.size);
    if (options.duration) src.start(now,offset,duration);
    else src.start(now,offset);
    return s;
  }
  stop(s,seconds=.035) {
    if (!this.live.has(s) || (s.stopping && seconds)) return;
    s.stopping = true;
    const t = this.ctx.currentTime, p = s.strip.gain.gain;
    // Hold the current level before cancelling a fade-in. Anchor the start
    // explicitly even if the previous automation ended several seconds ago.
    const value=p.value;
    p.cancelScheduledValues(t);
    if (seconds) {
      p.setValueAtTime(value,t);
      p.linearRampToValueAtTime(0,t+seconds);
    }
    s.src.stop(t+seconds);
  }
  silence() {
    this.epoch++;
    if (this.g.voices) this.g.voices.priorityUntil=0;
    for (const s of this.live) this.stop(s,0);
    this.cool.clear();
    this.musicId = '';
    this.g.natureSound?.reset();
  }
  score(id,stillHere=()=>true) {
    if (!this.audible || this.musicId === id) return;
    this.musicId = id;
    this.play(id,'music',.47,{important:true,fade:.7,ttl:Infinity,valid:()=>this.musicId===id && stillHere()})
      .then(s=>{ if (s) for (const v of this.live) if (v.bus==='music' && v!==s) this.stop(v,1.05); });
  }
}
