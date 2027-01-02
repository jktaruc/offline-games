// Start an HTTP server at repo root. Set TWE_URL to this edition's local URL.
// node tests/audio-browser.cjs chromium direct  OR  node tests/audio-browser.cjs webkit menu
// This is a deterministic audio test. It pauses GPU draws after boot, controls
// the game clock, and samples real-time browser output after the compressor.
const pw = require(process.env.PW_MODULE||'playwright'), assert=require('node:assert/strict');
const fs=require('node:fs');
const engine=process.argv[2]||'chromium', direct=process.argv[3]!=='menu';
const base=process.env.TWE_URL||'http://127.0.0.1:8770/through-wild-eyes-visual-overhaul/';
const all=require('../manifest.json').files.filter(x=>x.endsWith('.mp3')).map(x=>x.slice(6,-4));
const opts=engine==='chromium'?{executablePath:process.env.CHROME_BINARY||undefined,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-compositing','--autoplay-policy=user-gesture-required']}:{};
async function check() {
 const b=await pw[engine].launch(opts);
 try {
  const ctx=await b.newContext({isMobile:true,hasTouch:true,viewport:direct?{width:390,height:844}:{width:768,height:1024},deviceScaleFactor:1});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(170000);
  p.on('pageerror',e=>{errors.push(String(e));console.error(e.stack?.slice(0,400))});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())});
  await p.addInitScript(()=>{
    const raf=requestAnimationFrame;
    window.requestAnimationFrame=cb=>raf(t=>{
      if(!window.__twe?.started)cb(t);
      else window.__twe.renderer.setAnimationLoop(null);
    });
  });
  const wait=(fn,timeout=160000)=>p.waitForFunction(fn,null,{polling:80,timeout});
  const url=base+'?q=low'+(direct?'&mode=river&species=flyingfox&autostart=1':'');
  const t0=Date.now();
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await wait(()=>window.TWE?.failed||window.TWE?.tReady);
  assert.equal(await p.evaluate(()=>!!TWE.failed),false);
  console.log('Loaded',engine,direct?'direct':'menu',Date.now()-t0);
  const tap=async id=>{
    const rect=await p.evaluate(id=>{
      const b=document.getElementById(id);b.scrollIntoView({block:'center'});
      const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];
    },id);
    await p.touchscreen.tap(...rect);
  };
  if(direct) {
    assert.ok(await p.locator('#enableSound').isVisible());
    await tap('enableSound');
  } else await tap('ldFeather');
  await wait(()=>window.__twe.started && __twe.amb.running,15000);
  await p.evaluate(()=>{
    const g=__twe,a=g.amb,c=a.ctx;
    const splitter=c.createChannelSplitter(2);
    a.output.connect(splitter);
    window.meters=[0,1].map(i=>{const m=c.createAnalyser();m.fftSize=4096;splitter.connect(m,i);return m;});
    window.rms=()=>meters.map(m=>{const v=new Float32Array(m.fftSize);m.getFloatTimeDomainData(v);return Math.sqrt(v.reduce((s,x)=>s+x*x,0)/v.length);});
    window.mixTick=()=>{g.tourVoice.update();g.natureSound.update(g.animal.pos,8);};
    window.mixTimer=setInterval(mixTick,100);
    mixTick();
  });
  const sample=()=>p.evaluate(async()=>{
    let left=0,right=0;
    for(let i=0;i<12;i++){const [x,y]=rms();left=Math.max(left,x);right=Math.max(right,y);await new Promise(r=>setTimeout(r,55));}
    const a=__twe.amb;
    return {left,right,live:[...a.live].map(v=>v.id),bytes:a.decodedBytes,fail:[...a.failed.keys()]};
  });
  await wait(()=>__twe.amb.live.size>=2,20000);
  await p.waitForTimeout(350);
  const intro=await sample();console.log('intro',intro);assert.ok(intro.left>.0001&&intro.right>.0001);
  if (direct) {
    await p.keyboard.down('Space');
    await p.evaluate(()=>{__twe.step(40);mixTick()});
    await p.keyboard.up('Space');
    await wait(()=>__twe.tourVoice.utterance,8000);
    assert.equal(await p.evaluate(()=>__twe.tourVoice.current),'fox-leave');
  }
  if(process.env.CAPTURE_AUDIO) {
    const clip=await p.evaluate(async()=>{
      const a=__twe.amb,c=a.ctx,rec=c.createScriptProcessor(4096,2,2),out=[];
      rec.onaudioprocess=e=>{
        const b=e.inputBuffer,L=b.getChannelData(0),R=b.getChannelData(1);
        for(let i=0;i<b.length;i++)out.push(Math.round(L[i]*32767),Math.round(R[i]*32767));
      };
      a.output.connect(rec);rec.connect(c.destination);
      __twe.tourVoice.replay();
      await new Promise(r=>setTimeout(r,6000));
      a.output.disconnect(rec);rec.disconnect();
      const v=new Uint8Array(new Int16Array(out).buffer);let data='';
      for(let i=0;i<v.length;i+=8192)data+=String.fromCharCode(...v.subarray(i,i+8192));
      return {data:btoa(data),rate:c.sampleRate};
    });
    fs.writeFileSync(process.env.CAPTURE_AUDIO,Buffer.from(clip.data,'base64'));
    console.log('capture',clip.rate,clip.data.length);
  }
  await p.evaluate(()=>{const g=__twe; g.tourVoice.replay();});
  await wait(()=>__twe.amb.ducked,8000);
  console.log('narration',await sample());
  assert.ok(await p.evaluate(()=>__twe.amb.bus.music.gain.value < .4));
  await p.evaluate(()=>{skipLine.click();});
  await p.waitForTimeout(100);
  assert.equal(await p.evaluate(()=>__twe.amb.ducked),false);
  await p.evaluate(()=>{const g=__twe;g.hud.openMenu();for(const [id,value] of Object.entries({music:.3,calls:.6,effects:.35,narration:.7,ambience:.55})){
    const e=document.getElementById('a_'+id);e.value=value;e.dispatchEvent(new Event('input'));
  }muteAudio.click();g.hud.closeMenu();dispatchEvent(new Event('pagehide'));dispatchEvent(new Event('pageshow'));});
  await p.waitForTimeout(350);
  const mute=await sample();assert.equal(mute.left+mute.right,0);
  console.log('muted after interruption',mute.left,mute.right);
  await p.evaluate(()=>{__twe.hud.openMenu();muteAudio.click();__twe.hud.closeMenu()});
  await p.keyboard.press('Shift');
  await wait(()=>__twe.amb.running && __twe.amb.live.size>=2,12000);
  await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  await wait(()=>__twe.amb.ctx.state==='suspended',6000);
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
  await p.keyboard.press('Shift');
  await wait(()=>__twe.amb.running && __twe.amb.live.size>=2,12000);
  assert.ok((await sample()).left>.0001);
  console.log('recovered');
  // Accelerate the flight between goals. Use the game's real feed, pollen,
  // landing and family logic, then check each new cue in real audio time.
  if(direct) {
    const verifyBeat = async (id,score)=>{
      await p.waitForFunction(([id,score])=>{
        const g=__twe;
        return g.tourVoice.utterance?.id===id && [...g.amb.live].some(s=>s.id===score);
      },[id,score],{polling:80,timeout:12000});
      const v=await sample();
      assert.ok(v.left>.0001 && v.right>.0001);
      console.log('story',id,score,v.left,v.right);
    };
    const feed=async expected=>{
      const step=await p.evaluate(()=>{
        const g=__twe,d=g.dusk,a=g.animal;
        if (d.step==='scent') { g.useSense();g.step(4); }
        a.placeOnSite(d.site);g.step(4);document.getElementById('bLand').click();g.step(96);mixTick();
        return d.step;
      });
      assert.equal(step,expected);
    };
    await feed('carry');
    await verifyBeat('fox-carry','discovery');
    await feed('bend');
    const step=await p.evaluate(()=>{
      const g=__twe,a=g.animal,d=g.dusk;
      window.through=point=>{
        a.state='fly';a.site=null;a.pos.set(point.x,Math.max(point.y,g.env.waterLevel+30),point.z);
        a.speed=10;a.vy=0;g.step(3);
      };
      for(let i=0;i<14&&d.step==='bend';i++)through(d.point());
      through(d.city);mixTick();return d.step;
    });
    assert.equal(step,'home');
    await verifyBeat('fox-city','lattice');
    const result=await p.evaluate(()=>{
      const g=__twe,d=g.dusk;
      for(let i=0;i<8&&d.back.length;i++)through(d.point());
      g.animal.placeOnSite(d.home);
      for(let i=0;i<6&&g.story;i++)g.step(1);
      for(let i=0;i<18;i++)g.advance(1/30);
      mixTick();return !!g.rec().story.dusk?.done;
    });
    assert.equal(result,true);
    await verifyBeat('fox-home','home');
  }

  if(!direct) {
    // Share the gumnut and verify the two short Foley taps and the reply.
    const sounds=await p.evaluate(async()=>{
      const g=__twe,a=g.amb,play=a.play,events=[];
      // Inspect the scheduled sources as they start. The first brief tap
      // may already have ended by the next round trip to the browser.
      a.play=function(...args) {
        const result=play.apply(this,args);
        if(['crack','cockatoo-3'].includes(args[0]))
          events.push(result.then(v=>v && [v.id,v.end,v.strip.pan?.pan.value]));
        return result;
      };
      try { g.onAction('land');mixTick(); }
      finally { a.play=play; }
      return Promise.all(events);
    });
    assert.deepEqual(sounds.map(v=>v?.[0]),['crack','crack','cockatoo-3']);
    assert.ok(sounds[1][1]>sounds[0][1]+.2 && sounds[2][1]>sounds[1][1]);
    await p.waitForTimeout(850);
    const answer=await sample();
    assert.ok(answer.left>.0001 && answer.right>.0001);
    console.log('Pip reply',sounds,answer.left,answer.right);
    // Fly the seven objectives using HUD guidance and the actual animal
    // motor. Pause at story beats so the Web Audio clock can catch up.
    const stage=async id=>{
      const result=await p.evaluate(id=>{
        const g=__twe,f=g.feather;
        const read=g.input.read;
        try {
          for(let n=0;n<9600;n++) {
            if(id==='storm' && f.step==='shelter' ||
               id==='reply' && f.confirmed && f.heard && f.reply>0 ||
               id==='home' && f.step==='leadHome' && f.invited ||
               id==='saved' && f.ending!==null) {
              mixTick();
              if(id==='saved') {
                const saved=g.rec().story.lostFeather;
                return saved?.done && saved.wins===1 && !g.rec().wild.lostFeather ? id : 'lost';
              }
              return g.tourVoice.current;
            }
            const p=f.point(),label=p?f.course(p).label:'',hint=f.hint();
            const I={x:/Right /.test(label)?1:/Left /.test(label)?-1:0,
              y:label.includes('Climb')?1:label.includes('Descend')?-1:0,flap:label.includes('Climb')};
            g.input.read=()=>({...read.call(g.input),...I});
            if(hint.startsWith('Share')||hint.startsWith('Tap Perch'))g.onAction('land');
            else if(hint.startsWith('Lead')||hint.startsWith('Tap Call'))g.onAction('call');
            else if(hint.startsWith('Tap Look'))g.onAction('sense');
            else if(hint.startsWith('Hold Take off')){g.onAction('primary-down');I.flap=true;}
            g.step(1);
          }
          throw Error('At '+f.step+' during '+id+' '+f.hint());
        } finally { g.input.read=read; }
      },id);
      assert.equal(result,id==='saved'?id:'bird-'+id);
      if (id==='saved') return;
      await p.waitForFunction(id=>__twe.tourVoice.utterance?.id==='bird-'+id,id,{polling:80,timeout:14000});
      const v=await sample();
      assert.ok(v.left>.0001 && v.right>.0001);
      console.log('story',id,v.live,v.left,v.right);
    };
    for(const s of ['storm','reply','home','saved'])await stage(s);
  }
  await p.evaluate(()=>{const g=__twe;g.setMode('free');g.amb.silence();clearInterval(mixTimer);});
  await p.waitForTimeout(200);
  for(const pan of [-.86,.86]) {
    await p.evaluate(pan=>__twe.amb.play('fox-3','calls',.8,{pan,ttl:2}).then(Boolean),pan);
    const v=await sample(); console.log('pan',pan,v.left,v.right);
    assert.ok(pan<0?v.left>v.right*2:v.right>v.left*2);
    await p.evaluate(()=>__twe.amb.silence());await p.waitForTimeout(200);
  }
  for(const species of ['flyingfox','cockatoo']) {
    await p.evaluate(species=>{const g=__twe;g.setMode('free');g.setSpecies(species);g.setMode('tour');},species);
    const ids=[];
    for(let i=0;i<12;i++) {
      const status=await p.evaluate(async i=>{
        const g=__twe,t=g.tour;
        t.seek(i);
        if(t.species==='cockatoo' && i===5){ t.tick(10.01); t.record(); }
        mixTick();
        for(let n=0;n<70&&!g.tourVoice.utterance;n++)await new Promise(r=>setTimeout(r,50));
        return {id:g.tourVoice.utterance?.id,caption:t.displayed,step:t.cue,active:[...g.amb.live].filter(s=>s.bus==='narration'&&!s.stopping).length};
      },i);
      assert.equal(status.id,(species==='flyingfox'?'fox':'bird')+'-doc-'+i,JSON.stringify(status));assert.equal(status.active,1);
      ids.push(status.id);
      if(i===0) {
        assert.ok((await sample()).left>.0001);
        await p.evaluate(()=>{tPause.click();mixTick()});await p.waitForTimeout(250);
        assert.equal((await sample()).right,0);
        await p.evaluate(()=>{tPause.click();mixTick()});
      }
    }
    console.log('chapters',species,ids.length);
  }
  const stats=await p.evaluate(async all=>{
    const g=__twe,a=g.amb;
    g.setMode('free');g.amb.silence();await new Promise(r=>setTimeout(r,100));
    const failed=[];
    for (const id of all) if(!await a.load(id)) failed.push(id);
    return {failed,peak:a.peakBytes,voices:a.peakVoices,pool:a.pool.length};
  },all);
  console.log('all clips',all.length,stats);
  assert.deepEqual(stats.failed,[]);assert.ok(stats.voices<=16 && stats.peak<=26*1024*1024);
  await p.evaluate(()=>{__twe.persist();});
  const workers=await p.evaluate(async()=>{if(!navigator.serviceWorker)return false;
    return await Promise.race([navigator.serviceWorker.ready.then(r=>r.active.scriptURL),new Promise(r=>setTimeout(()=>r(false),30000))]);});
  console.log('worker',workers);
  assert.ok(workers);
  const cached=await p.evaluate(async()=>{const cache=await caches.open((await caches.keys()).find(s=>s.includes(TWE.build)));return (await cache.keys()).filter(r=>r.url.endsWith('.mp3')).length;});
  assert.equal(cached,all.length);
  if (process.env.TWE_OFFLINE_SWITCH) await p.evaluate(url=>fetch(url).then(r=>r.text()),process.env.TWE_OFFLINE_SWITCH);
  else await ctx.setOffline(true);
  await p.waitForTimeout(450);
  await p.setViewportSize({width:1024,height:768});
  await p.goto(base+'?q=low&mode=story&species=cockatoo&adventure=lostFeather&autostart=1',{waitUntil:'domcontentloaded'});
  await wait(()=>window.TWE?.started);
  const saved=await p.evaluate(()=>__twe.save.settings.audio);
  assert.deepEqual([saved.music,saved.narration,saved.calls,saved.ambience,saved.effects],[.3,.7,.6,.55,.35]);
  await p.keyboard.press('Shift');
  await wait(()=>__twe.amb.running,9000);
  await p.evaluate(()=>{const g=__twe,a=g.amb;window.meter=a.ctx.createAnalyser();a.output.connect(meter);g.tourVoice.update();g.natureSound.update(g.animal.pos,6);});
  await wait(()=>{const v=new Float32Array(2048);meter.getFloatTimeDomainData(v);return Math.max(...v)>.001;},12000);
  console.log('offline',cached,await p.evaluate(()=>[__twe.mode,[...__twe.amb.live].map(s=>s.id)]),saved);
  // Run a second, continuous night flight from the offline park. The
  // existing pilot steers with Guide, takes off, feeds and hangs on its own.
  if (process.env.TWE_CONTINUOUS) {
    const pilot=fs.readFileSync(require.resolve('../../tests/through-wild-eyes-visual-overhaul/browser/showcase.js'),'utf8');
    console.log('offline guided flight',await p.evaluate('('+pilot+'\n)("river")'));
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',engine);
 }finally{await b.close();}
}
check().catch(e=>{console.error(e);process.exitCode=1;});
