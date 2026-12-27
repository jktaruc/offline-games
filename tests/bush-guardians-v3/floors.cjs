// From the repository root: node tests/bush-guardians-v3/floors.cjs [game tree] [capture directory]
// Stream real WebPs through Chromium. No image metadata, pixel data or timers are mocked.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),serve=require('../bush-guardians/serve.cjs');
const root=path.resolve(process.argv[2]||'bush-guardians-v3'),out=process.argv[3];
const plates=['grove','range','marsh','vale'];
if(out)fs.mkdirSync(out,{recursive:true});
async function capture(p,name){
 if(out)await p.screenshot({path:path.join(out,name+'.png')})
}
async function open(browser,host,offline=false){
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:offline?'allow':'block'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load resource'))errors.push(m.text())});
 await p.addInitScript(()=>{
  const raf=requestAnimationFrame;
  window.requestAnimationFrame=f=>f.name==='frame'?0:raf(f);
  // Observe decoding requested by the game without initiating any from the test.
  window.decoded=new Set();
  const decode=Image.prototype.decode;
  Image.prototype.decode=function(){
   return decode.call(this).then(()=>{decoded.add(new URL(this.src).pathname.split('/').pop())})
  };
  window.fight=(wave,seed=399)=>{
   const r=run=profile.run=newRun(0,'story',profile,seed);
   r.wave=wave;compute(r);startWave(r);enterRun()
  };
  window.cross=()=>{
   waveEnd(run);takeChoice(run,0);enterRun()
  };
  window.sample=()=>{
   // Sample a grid from both the baked map and the actual displayed frame.
   function dark(c){
    const w=c.width,h=c.height,data=c.getContext('2d').getImageData(0,0,w,h).data;
    let count=0,n=0;
    for(let y=9;y<h;y+=19)for(let x=9;x<w;x+=19){
     const k=(y*w+x)*4;
     if(data[k]+data[k+1]+data[k+2]<24)count++;
     n++
    }
    return +(count/n).toFixed(3)
   }
   return {region:run.region,painted:!!arena.painted,floor:dark(arena.canvas),view:dark(cv)}
  }
 });
 await p.goto(host.url);
 if(offline){
  await p.waitForFunction(()=>navigator.serviceWorker.controller&&$('offline').textContent.includes('Offline ready'));
  await p.context().setOffline(true);await p.reload()
 }
 p.verify=async()=>{await p.close();assert.deepEqual(errors,[])};
 return p
}
function check(data,region,painted){
 assert.equal(data.region,region);
 assert(data.floor<.02&&data.view<.02,'Black floor '+JSON.stringify(data));
 if(painted!==undefined)assert.equal(data.painted,painted)
}
async function regression(browser,host){
 // Pause after the real image header, with the body still in flight.
 const handler=host.listeners('request')[0];
 const file=fs.readFileSync(path.join(root,'range.webp'));
 let release;
 host.removeListener('request',handler);
 const stream=(req,res)=>{
  if(!req.url.endsWith('/range.webp'))return handler(req,res);
  res.writeHead(200,{'Content-Type':'image/webp','Content-Length':file.length});
  res.write(file.subarray(0,65536));release=()=>res.end(file.subarray(65536))
 };
 host.on('request',stream);
 try{
  const p=await open(browser,host);
  await p.evaluate(()=>{fight(4);cross()});
  await p.waitForFunction(()=>{const img=daylight.load(1);return img.naturalWidth&&!img.complete});
  const partial=await p.evaluate(()=>{draw(run,profile.settings);return sample()});
  await capture(p,'partial');
  release();
  await p.waitForFunction(()=>daylight.load(1).complete);
  const settled=await p.evaluate(()=>{draw(run,profile.settings);return sample()});
  await capture(p,'settled');
  console.log('Redstone streaming and settled',partial,settled);
  check(partial,1,false);check(settled,1,true);
  await p.verify()
 }finally{host.removeListener('request',stream);host.on('request',handler)}
}
async function recovery(browser,host){
 const p=await open(browser,host);
 let failed=0;
 await p.route('**/marsh.webp',route=>++failed===1?route.abort():route.continue());
 await p.evaluate(()=>fight(10));
 await p.waitForFunction(()=>daylight.load(2).complete&&!daylight.load(2).naturalWidth);
 check(await p.evaluate(()=>{draw(run,profile.settings);return sample()}),2,false);
 await p.waitForFunction(()=>{draw(run,profile.settings);return arena.painted},{},{polling:100,timeout:15000});
 assert.equal(failed,2);check(await p.evaluate(()=>sample()),2,true);
 await p.reload();
 await p.waitForFunction(()=>decoded.has('marsh.webp'));
 await p.locator('#begin').tap();await p.locator('[data-do=go]').tap();
 check(await p.evaluate(()=>sample()),2,true);
 console.log('Failed request, fallback, retry and own-region predecode before Resume passed.');
 await p.verify()
}
async function transitions(browser,host,rate){
 for(let i=0;i<5;i++){
  const p=await open(browser,host,rate==='offline');
  if(typeof rate==='number'){
   const cdp=await p.context().newCDPSession(p);
   await cdp.send('Network.enable');
   await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:25,downloadThroughput:rate*1e6/8,uploadThroughput:-1})
  }
  for(let region=1;region<=3;region++){
   const wave=5*region-1;
   await p.evaluate(({wave,i})=>fight(wave,90001+i),{wave,i});
   assert(await p.evaluate(()=>run.activeBoss));
   // First four crossings wait for the prefetch during the boss. The fifth
   // also exercises winning immediately, before the download can finish.
   const ready=()=>p.waitForFunction(name=>decoded.has(name),plates[region]+'.webp');
   if(i<4)await ready();
   const first=await p.evaluate(()=>{cross();return sample()});
   check(first,region,i<4?true:undefined);
   if(i===4)await ready();
   check(await p.evaluate(()=>{draw(run,profile.settings);return sample()}),region,true);
   if(i===0&&rate==='normal')await capture(p,plates[region])
  }
  await p.verify()
 }
 console.log(rate, '5 crossings each into Redstone, Rainveil and Moonfall passed')
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-gpu']});
 const host=await serve(()=>root);
 try{
  await regression(browser,host);
  await recovery(browser,host);
  for(const rate of ['normal',10,3,'offline'])await transitions(browser,host,rate)
 }finally{await browser.close();host.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
