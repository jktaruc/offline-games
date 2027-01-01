// Run against a local build with TWE_URL. This isolates real-time audio from
// 3D rendering. One pass defaults to the length of a 6-minute documentary.
const pw=require(process.env.PW_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=process.env.TWE_URL||'http://127.0.0.1:8770/through-wild-eyes-visual-overhaul/';
const manifest=require('../manifest.json');
const seconds=Number(process.env.SOAK_SECONDS)||360;
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROME_BINARY||undefined});
 try {
  const p=await b.newPage({hasTouch:true,isMobile:true});
  p.on('console',m=>console.log(m.text()));
  await p.route(base+'soak',route=>route.fulfill({contentType:'text/html',body:'<button id="enableSound">Start</button>'}));
  await p.goto(base+'soak');
  await p.evaluate(async build=>{
    const {ParkAudio}=await import('./js/park-audio.js?v='+build);
    const {NatureSound}=await import('./js/nature-sound.js?v='+build);
    const {Voices}=await import('./js/sound.js?v='+build);
    const {migrate}=await import('./js/save.js?v='+build);
    const g=window.sessionGame={started:true,save:migrate(null),opts:{build},
      animal:{species:{id:'flyingfox'},yaw:0},env:{waterLevel:0,overWater:x=>x<15},
      parkLight:{weather:{z:0},field:{distance:x=>Math.abs(x-15)}},
      W:{atmo:{night:1},vegetation:{field:{map:{x0:0,z0:0,width:1,height:1,ground:[255,0]}}}},
      flock:{centre:()=>({x:22,z:0})}};
    g.amb=new ParkAudio(g);
    g.voices=new Voices(g.amb);
    g.natureSound=new NatureSound(g);
  },manifest.build);
  await p.touchscreen.tap(30,20);
  await p.waitForFunction(()=>sessionGame.amb.running);
  const stats=await p.evaluate(async seconds=>{
    const g=sessionGame,a=g.amb,m=a.ctx.createAnalyser(),v=new Float32Array(m.fftSize);
    a.output.connect(m);
    const music=['leave','discovery','lattice','home','play','search','together'];
    const played=[];
    const start=performance.now();
    let prev=-1,peak=0,active=0,sampled=0;
    while (true) {
      const dt=(performance.now()-start)/1000;
      if (dt>=seconds)break;
      const i=Math.floor(dt),bird=dt>seconds*.55;
      g.animal.species.id=bird?'cockatoo':'flyingfox';
      g.W.atmo.night=+!bird;
      g.natureSound.update({x:20+20*Math.sin(dt/8),y:7,z:0},7);
      if(prev!==i) {
        prev=i;
        if (i%45===0 && music[i/45]){a.score(music[i/45]);played.push(music[i/45]);}
        if (i%10===0) g.voices[bird?'screech':'chatter'](Math.sin(i),.48);
        if (i%25<7)g.voices.wing(g.animal.species.id);
        if (i%30===14)g.voices.meal(bird?'gumnut':'blossom');
        if (i%60===30)g.voices.rain(.75);
        if (i%60===40)g.voices.rain(0);
        if(i%60===0)console.log(i,a.decodedBytes,a.live.size,a.pool.length);
      }
      if(dt>3) {
        m.getFloatTimeDomainData(v);
        let sum=0;
        for(const n of v) {sum+=n*n;peak=Math.max(peak,Math.abs(n));}
        if(sum/v.length>1e-10)active++;
        sampled++;
      }
      await new Promise(r=>setTimeout(r,200));
    }
    a.silence();
    await new Promise(r=>setTimeout(r,300));
    return {seconds,peak,active,sampled,played,failed:[...a.failed.keys()],peakBytes:a.peakBytes,
      peakVoices:a.peakVoices,pool:a.pool.length,afterStop:a.live.size};
  },seconds);
  console.log(stats);
  assert.deepEqual(stats.failed,[]);
  assert.ok(stats.active>.97*stats.sampled && stats.peak>.002);
  assert.ok(stats.peakBytes<=26*1024*1024 && stats.peakVoices<=16 && stats.pool<=16);
  assert.equal(stats.afterStop,0);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
