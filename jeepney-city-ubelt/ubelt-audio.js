/* Offline recording accents. Keep synthetic driving cues available if decoding fails. */
window.UBeltAudio = (() => {
 const files={street:'manila-street.mp3',jeep:'jeepney-cabin.mp3'};
 function settings(storage){
  const key='jc-ubelt/street-mix-v1', v={vehicles:90,voices:80,ambience:80,music:90};
  try{
   const s=JSON.parse(storage.getItem(key)||'{}');
   for(const k of Object.keys(v))if(Number.isFinite(s?.[k]))v[k]=Math.min(100,Math.max(0,s[k]));
  }catch{}
  return {v, save(){try{storage.setItem(key,JSON.stringify(v));}catch{}}};
 }
 function spatial(x,z,yaw,target,range) {
  const dx=target.x-x,dz=target.z-z,d=Math.hypot(dx,dz);
  return {volume:Math.max(0,1-d/range)**2,
          pan:Math.max(-.85,Math.min(.85,(-Math.cos(yaw)*dx+Math.sin(yaw)*dz)/Math.max(3,d)))};
 }
 function create(ac, buses, enabled){
  const clips={}, pending=new Set();
  const tracks={street:{next:0},jeep:{next:0}};
  let liveCount=0;
  for(const [k,f] of Object.entries(files)){
   pending.add(k);
   fetch('./assets/'+f).then(res=>{
    if(!res.ok)throw Error('Audio unavailable');
    return res.arrayBuffer();
   }).then(data=>ac.decodeAudioData(data)).then(buf=>{clips[k]=buf;}).catch(()=>{}).finally(()=>pending.delete(k));
  }
  function update(on, sources) {
   const t=ac.currentTime;
   for(const [k,state] of Object.entries(tracks)){
    const {pan=0,volume=0}=sources[k]||{}, useful=on&&enabled()&&volume>.015;
    if(state.active){
     state.active.target.gain.setTargetAtTime(useful?volume:0,t,.12);
     if(state.active.stereo)state.active.stereo.pan.setTargetAtTime(pan,t,.1);
     if(!useful&&!state.active.stopping){state.active.stopping=true;state.active.source.stop(t+.45);}
    }else if(useful&&clips[k]&&t>=state.next&&liveCount<2){
     const buffer=clips[k], duration=k==='street'?6.5+Math.random()*1.4:3+Math.random()*1.3;
     const source=ac.createBufferSource(), env=ac.createGain(), target=ac.createGain();
     const stereo=ac.createStereoPanner?.()||null;
     source.buffer=buffer;source.connect(env);env.connect(target);
     if(stereo){target.connect(stereo);stereo.pan.value=pan;stereo.connect(buses[k]);}else target.connect(buses[k]);
     target.gain.value=volume;
     env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(k==='street'?.22:.14,t+.6);
     env.gain.setValueAtTime(k==='street'?.22:.14,t+duration-.75);env.gain.linearRampToValueAtTime(0,t+duration);
     const offset=Math.random()*Math.max(0,buffer.duration-duration-.05);
     state.active={source,target,stereo,stopping:false};liveCount++;
     state.next=t+duration+(k==='street'?5:10)+Math.random()*8;
     source.onended=()=>{
      source.disconnect();env.disconnect();target.disconnect();stereo?.disconnect();
      state.active=null;liveCount--;
     };
     source.start(t,offset,duration);
    }
   }
  }
  return {update,stats:()=>({active:liveCount,ready:Object.keys(clips),pending:pending.size})};
 }
 return {create,settings,spatial};
})();
