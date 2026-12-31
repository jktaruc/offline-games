// All the sound is local. A single short noise buffer supplies the bank,
// foliage and breath of the calls. Only a user gesture opens the audio graph.
let ac, bus, noise, on=false, dark=false, timer;
const bursts=new Set();
const rnd=(a,b)=>a+Math.random()*(b-a);
function gain(to,n) {
  const v=ac.createGain();v.gain.value=n;v.connect(to);return v;
}
function source(kind,to) {
  const n=kind==='air'?ac.createBufferSource():ac.createOscillator();
  if(kind==='air'){n.buffer=noise;n.loop=true;}
  else n.type=kind;
  n.connect(to);
  return n;
}
function band(to,hz,q) {
  const f=ac.createBiquadFilter();
  f.type='bandpass';f.frequency.value=hz;f.Q.value=q;f.connect(to);return f;
}
function open() {
  const Audio=window.AudioContext || window.webkitAudioContext;
  if(!Audio)return;
  ac=new Audio();
  bus=gain(ac.destination,0);
  noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
  const pcm=noise.getChannelData(0);
  for(let i=0;i<pcm.length;i++)pcm[i]=rnd(-1,1);
  for(const [hz,vol,speed] of [[570,.087,.13],[2860,.022,.19]]){
    const bed=gain(bus,vol);
    const breeze=source('sine',gain(bed.gain,vol*.36));
    breeze.frequency.value=speed;breeze.start();
    source('air',band(bed,hz,.95)).start(0,rnd(0,2));
  }
}
// A curved pitch or filter sweep with a quick attack and a soft release.
function sweep(kind,delay,duration,hz,endHz,vol) {
  if(!on)return;
  const start=ac.currentTime+delay, end=start+duration;
  const v=gain(bus,0);
  const f=kind==='air'?band(v,hz,1.75):null;
  const n=source(kind,f||v);
  const tone=(f||n).frequency;
  tone.setValueAtTime(hz,start);
  tone.exponentialRampToValueAtTime(endHz,end);
  v.gain.setValueAtTime(0,start);
  v.gain.linearRampToValueAtTime(vol,start+duration*.17);
  v.gain.exponentialRampToValueAtTime(.00001,end);
  n.onended=()=>bursts.delete(n);
  bursts.add(n);
  if(f)n.start(start,rnd(0,2));else n.start(start);
  n.stop(end);
}
function bank() {
  if(!on)return;
  // Randomised droplets, then a distant chirrup or rasp of crickets.
  sweep('sine',0,.085,rnd(390,590),rnd(850,1180),.016);
  if(dark){
    const hz=rnd(3620,4010);
    for(let i=0;i<6;i++)sweep('sine',.5+i*.043,.047,hz,hz*1.04,.008);
  }else{
    const hz=rnd(2300,3150);
    sweep('triangle',.69,.20,hz,hz*.61,.018);
    sweep('sine',.94,.13,hz*.68,hz,.012);
  }
  timer=setTimeout(bank,rnd(3500,8500));
}
function stop() {
  on=false;clearTimeout(timer);
  if(!ac)return;
  bus.gain.cancelScheduledValues(ac.currentTime);bus.gain.value=0;
  bursts.forEach(n=>n.stop());bursts.clear();
  if(ac.state!=='closed')ac.suspend().catch(()=>{});
}
function set(enabled,night) {
  if(!enabled){stop();return;}
  try {
    if(!ac)open();
    if(!ac)return;
    dark=!!night;
    ac.resume().catch(()=>{});
    if(on)return;
    on=true;
    bus.gain.setTargetAtTime(.8,ac.currentTime,.13);
    timer=setTimeout(bank,rnd(1200,2200));
  }catch(_){on=false;}
}
export const sound={
  set,stop,
  call(){
    if(!on)return;
    const hz=dark?rnd(2450,2800):rnd(1140,1350);
    for(const offset of [0,dark?.16:.34]){
      const length=dark?.135:.31;
      sweep('air',offset,length,hz*1.7,hz*.9,.14);
      sweep(dark?'triangle':'sawtooth',offset,length,hz,hz*(dark?.54:.71),dark?.038:.028);
    }
  },
  find(){
    if(!on)return;
    sweep('air',0,.17,4100,1130,.12);
    if(dark)sweep('sine',.05,.14,rnd(430,540),1460,.06);
    else sweep('air',.074,.064,1550,580,.27);
  }
};
