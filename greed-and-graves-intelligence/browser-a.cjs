const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), http=require('node:http');
const {chromium}=require('playwright');
const identity='/greed-and-graves-intelligence/';
const base='/greed-and-graves-0.9.1/';
const roots={[identity]:__dirname,[base]:path.resolve(__dirname,'../greed-and-graves-0.9.1')};
const mime={'.html':'text/html','.js':'text/javascript','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://localhost');
  const key=Object.keys(roots).find(k=>u.pathname.startsWith(k));
  if(!key)return res.writeHead(404).end();
  const file=path.join(roots[key],u.pathname.slice(key.length)||'index.html');
  if(!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
  res.setHeader('Content-Type',mime[path.extname(file)]??'text/plain');
  fs.createReadStream(file).pipe(res);
});
const captures=process.env.CAPTURES, existing=require('./simulate.cjs');
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const origin='http://127.0.0.1:'+server.address().port;
 const sample=existing.engine(roots[base]+'/index.html')(), e=existing.start(sample,42);
 existing.build(sample,e,existing.plans.crown);sample.Rs(e,e.dungeon);
 const saved=Object.entries(sample.storage).filter(([k])=>k.startsWith('ronin.greeds-19.'));
 const errors=[];
 const shots=async(page,name)=>captures&&page.screenshot({path:captures+'/'+name+'.png',animations:'disabled'});
 for(const [route,key] of [[base,'baseline'],[identity,'preview']]){
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const page=await context.newPage();
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
  page.on('dialog',d=>d.accept());
  page.setDefaultTimeout(18000);
  const url=origin+route, get=id=>page.locator('#'+id), tap=id=>get(id).tap();
  let start=Date.now();
  await page.goto(url);await page.waitForSelector('body[data-graphics=ready]');
  const ready=Date.now()-start;
  console.log(key,'graphics ready ms',ready);
  if(key==='preview'){
   await page.evaluate(records=>records.forEach(([k,v])=>localStorage.setItem(k,v)),saved);
   assert.equal(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('ronin.greeds-intelligence.modes.'))),false);
   await tap('titleSettings');
   await Promise.all([page.waitForEvent('load'),tap('intel-import')]);
   await page.waitForSelector('body[data-graphics=ready]');
   const entries=await page.evaluate(records=>records.map(([k])=>[k,localStorage.getItem(k),localStorage.getItem(k.replace('ronin.greeds-19.','ronin.greeds-intelligence.'))]),saved);
   assert(entries.filter(([k])=>k.includes('modes.')).every(([,a,b])=>a===b));
   assert.deepEqual(entries.map(([k,v])=>[k,v]),saved);
   await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
   await context.setOffline(true);
   const res=await page.reload();assert(res.fromServiceWorker());
   await page.waitForSelector('body[data-graphics=ready]');
   console.log('Original save byte-for-byte unchanged; compatible campaign copied; warm offline startup with local art');
  }
  if(await get('allModes').isVisible()){await tap('allModes');await tap('enterClassic');}
  console.log(key, 'open presets');await tap('presets');
  await page.locator('article').filter({hasText:'Elite Encounters'}).getByText('Load',{exact:true}).tap();
  await tap('invade');
  await page.locator('#speeds button').last().tap();
  await page.waitForSelector('body.resolved',{timeout:75000});
  console.log(key, 'resolved');await tap('analysis');
  await shots(page,key+'-report');
  if(key==='preview'){
   await page.locator('.intel-panel summary').tap();
   for(const kind of ['Traffic','Damage to raiders','Defeats']){
    await page.getByRole('button',{name:kind,exact:true}).tap();
    assert(await page.getByRole('button',{name:kind,exact:true}).getAttribute('aria-pressed')==='true');
    assert.match(await page.locator('#intel-legend').innerText(),new RegExp(kind));
   }
   const sel=page.locator('.intel-panel select');
   const option=await sel.locator('option').filter({hasText:/Dungeon Dragon/}).first().getAttribute('value');
   await sel.selectOption(option);
   assert.match(await page.locator('#intel-placement').innerText(),/dealt by this placement/);
   await page.locator('#intel-placement').scrollIntoViewIfNeeded();
   await shots(page,'preview-heatmap');
   for(const [w,h] of [[320,640],[844,390],[1366,768]]){
    await page.setViewportSize({width:w,height:h});
    assert(await page.evaluate(()=>{const d=document.querySelector('#sheet');return d.scrollWidth<=d.clientWidth+1&&document.body.scrollWidth<=innerWidth+1;}));
   }
   await tap('editResult');await tap('lastIntel');assert(await page.locator('#sheetBody').getByText(/Last battle/).isVisible());
   await tap('close');
   console.log('Resolved report, all three heatmaps, placement inspection, Last battle in preparation, and 320/390/844/1366 px layouts passed');
  }
  await context.close();
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
