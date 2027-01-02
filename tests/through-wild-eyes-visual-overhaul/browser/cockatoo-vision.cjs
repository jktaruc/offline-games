// Serve the package over loopback and set TWE_URL. Run with Playwright
// and CHROME_BINARY. Optional TWE_SHOTS saves the actual rendered frames.
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const base=process.env.TWE_URL||'http://127.0.0.1:8770/through-wild-eyes-visual-overhaul/';
const quality=process.env.QUALITY||'low';
async function run(){
  const b=await chromium.launch({executablePath:process.env.CHROME_BINARY||undefined,
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-compositing','--autoplay-policy=user-gesture-required']});
  try {
    const errors=[];
    const p=await b.newPage({viewport:{width:760,height:480},isMobile:true,hasTouch:true,deviceScaleFactor:1});
    p.setDefaultTimeout(180000);
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,420));});
    p.on('console',m=>{
      if(m.type()==='error'||/INVALID_OPERATION|GL_INVALID|shader error/i.test(m.text())){
        console.error(m.text().slice(0,1250)); errors.push(m.text().slice(0,120));
      }
    });
    // Keep the film on the same pose for an actual pixel comparison.
    await p.addInitScript(()=>{
      const raf=requestAnimationFrame;
      window.requestAnimationFrame=cb=>raf(t=>{
        if(!window.__twe?.started)cb(t);
        else __twe.renderer.setAnimationLoop(null);
      });
    });
    await p.goto(base+'?mode=tour&species=cockatoo&q='+quality,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.TWE?.started||window.TWE?.failed,null,{polling:200});
    assert.equal(await p.evaluate(()=>!!TWE.failed),false);
    const tap=async id=>{
      const xy=await p.evaluate(id=>{
        const el=document.getElementById(id),r=el.getBoundingClientRect();
        if(!r.width||!r.height||el.disabled)throw Error('Unavailable '+id);
        return [r.x+r.width/2,r.y+r.height/2];
      },id);
      await p.touchscreen.tap(...xy);
    };
    console.log('Loaded',await p.evaluate(()=>{
      const g=__twe;
      g.advance(1/30);g.hud.update(.2);g.tour.seek(1);
      for(let i=0;i<90;i++)g.advance(1/30);
      g.tour.togglePause();
      // A slow software renderer would otherwise downscale between captures.
      // Keep the paused clock and pixel dimensions identical across frames.
      g.timer.getDelta=()=>0;
      g.meter.sample=()=>null;
      return [TWE.build,g.presetName,g.tour.time];
    }));
    if(await p.isVisible('#enableSound'))await tap('enableSound');
    await p.evaluate(()=>{__twe.frame();__twe.renderer.getContext().finish()});
    const capture=async(name,baseline=false)=>{
      const data=await p.evaluate(baseline=>{
        const g=__twe, v=g.vision;
        // Advance the transition clock without advancing animal behaviour.
        for(let i=0;i<10;i++)v.advance(.05);
        g.frame();g.hud.update(.2);
        const gl=g.renderer.getContext(), w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
        const rgba=new Uint8Array(w*h*4);
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
        if(baseline)window.reference=rgba;
        if(rgba.length!==reference.length)throw Error('Resolution changed during comparison');
        let changed=0, brightness=0;
        for(let i=0;i<rgba.length;i+=4){
          brightness+=rgba[i]+rgba[i+1]+rgba[i+2];
          if(Math.abs(rgba[i]-reference[i])+Math.abs(rgba[i+1]-reference[i+1])+Math.abs(rgba[i+2]-reference[i+2])>24)changed++;
        }
        return {w,h,clock:g.tour?.time,active:v.active()?.name||'off',filter:v.mat.uniforms.strength.value,
          visible:!!v.seeds?.mesh.visible,changed:changed/(w*h),brightness:brightness/(w*h*3),gl:gl.getError()};
      },baseline);
      console.log(name,JSON.stringify(data));
      assert.equal(data.gl,0);assert.ok(data.brightness>1);
      if(process.env.TWE_SHOTS)await p.screenshot({path:process.env.TWE_SHOTS+'/'+quality+'-'+name+'.png'});
      return data;
    };
    const start=await capture('natural',true);
    await tap('bVision');
    const uv=await capture('uv');
    assert.equal(uv.clock,start.clock);assert.equal(uv.active,'Cockatoo vision');
    assert.equal(uv.filter,1);assert.ok(uv.changed>.035);
    assert.equal(uv.visible,false);
    assert.equal(await p.getAttribute('#bVision','aria-pressed'),'true');
    assert.ok(await p.isVisible('#tVisionKey'));
    if(await p.isVisible('#spoken')){
      const speech=await p.locator('#spoken').boundingBox();
      const film=await p.locator('#tourBar').boundingBox();
      assert.ok(speech.x+speech.width<760/2 && speech.y>=film.y+film.height);
    }
    await p.keyboard.press('g');
    const after=await capture('restored');
    assert.equal(after.filter,0);assert.equal(after.clock,start.clock);assert.ok(after.changed<.005);
    await tap('bVision');
    await p.evaluate(()=>{const g=__twe;g.tour.seek(2);g.tour.togglePause()});
    assert.equal((await capture('seed',true)).visible,false);
    await tap('tExit');
    await p.evaluate(()=>{__twe.hud.update(.2);__twe.hud.tipClose()});
    const roam=await capture('roam',true);
    assert.equal(roam.active,'Cockatoo vision');
    await p.evaluate(()=>{const g=__twe;g.setSpecies('flyingfox');g.hud.update(.2);g.hud.tipClose()});
    const fox=await capture('fox',true);
    assert.equal(fox.active,'off');assert.equal(fox.filter,0);assert.equal(fox.visible,false);
    await tap('bVision');
    const night=await capture('night');
    assert.equal(night.active,'Flying-fox vision');assert.equal(night.filter,0);
    assert.ok(night.changed>.01);
    assert.equal(await p.getAttribute('#bVision','aria-describedby'),'foxGuide');
    // Controlled black/white fields let us distinguish the meter response
    // from a different park, cloud pattern or time of day. Read the real GPU
    // output in this test only. Gameplay never stalls to retrieve pixels.
    const levels=await p.evaluate(async()=>{
      const {DataTexture}=await import('../parramatta-park-v3/js/vendor/three-bundle.min.js');
      const g=__twe,r=g.renderer,v=g.vision,m=v.meter;
      const pixels=new Uint8Array([0,0,0,255]), out=new Uint8Array(4);
      const field=new DataTexture(pixels,1,1);
      const sample=(level,n=1)=>{
        pixels.fill(level,0,3);
        field.needsUpdate=true;
        for(let i=0;i<n;i++)m.update(r,v.cam,field,.1);
        r.readRenderTargetPixels(m.front,0,0,1,1,out);
        return out[0];
      };
      m.reset();
      const levels=[sample(0),sample(255),sample(255,14),sample(0),sample(0,23)];
      field.dispose();m.reset();
      return levels;
    });
    console.log('Exposure',levels);
    const [dark,first,lit,shade,recovered]=levels;
    assert.ok(dark<5 && first>10 && first<130 && lit>230);
    assert.ok(shade<lit && shade>170 && recovered<70);
    assert.ok(lit-shade<first-dark,'shadows open more slowly');
    await p.keyboard.press('g');
    const human=await capture('fox-restored');
    assert.equal(human.active,'off');
    assert.ok(human.changed<.005);
    assert.ok(await p.evaluate(()=>!__twe.vision.scent.mesh.parent));
    await tap('bVision');
    assert.deepEqual(await p.evaluate(()=>{
      const g=__twe;g.setSpecies('cockatoo');g.hud.update(.2);
      const s=JSON.parse(localStorage.getItem('twe-visual-overhaul-save')).settings;
      return [g.vision.active()?.name,s.cockatooVision,s.vision];
    }),['Cockatoo vision',true,true]);
    assert.deepEqual(errors,[]);
    console.log('PASS',quality);
  } finally { await b.close() }
}
run().catch(e=>{console.error(e);process.exitCode=1});
