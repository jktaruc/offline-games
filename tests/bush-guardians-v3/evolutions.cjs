// Compare the released game, the preceding preview, and all 30 new silhouettes.
// PREVIOUS_DIST must point to a clean preview tree (0a7db2a). Captures are game pixels.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),serve=require('../bush-guardians/serve.cjs');
const out=path.resolve(process.argv[2]||'tests/bush-guardians-v3/.results/evolutions');
const previous=process.env.PREVIOUS_DIST;
fs.mkdirSync(out,{recursive:true});
const opts={viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'};
async function edition(browser,dir,label){
 const host=await serve(()=>path.resolve(dir)),page=await browser.newPage(opts),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 try{
  await page.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='frame'?0:raf(f)});
  await page.goto(host.url);
  const names=await page.evaluate(async()=>{
   await document.fonts.ready;
   if(typeof daylight!=='undefined')await daylight.load(0).decode();
   $('home').hidden=true;$('play').hidden=false;resize();
   return heroes.map(h=>[h.name,...h.evos.map(e=>e[0])])
  });
  const crops=[],shapes=[],scores=[];
  for(let id=0;id<names.length;id++){
   const row=[],idle=[];
   for(let e=-1;e<3;e++){
    const {mask,clip}=await page.evaluate(({id,e})=>{
     const r=run=newRun(id,'story',profile,399);
     r.evo=e;compute(r);startWave(r);
     // Identical idle pose at the starting point, with the respawn ring suppressed.
     r.p.inv=0;r.total=.5;configureHUD();draw(r,profile.settings);
     const zx=innerWidth/VW,zy=innerHeight/VH;
     const clip={x:Math.round((r.p.x-Math.round(r.p.x-VW/2))*zx)-84,
      y:Math.round((r.p.y-Math.round(r.p.y-VH*.51))*zy)-100,width:168,height:122};
     const c=document.createElement('canvas');c.width=192;c.height=160;
     const g=c.getContext('2d');g.imageSmoothingEnabled=false;
     g.translate(96,124);g.scale(zx,zy);
     formSprite(g,id,e,0,0,sizes[id],r.total,false,1,{});
     g.resetTransform();g.globalCompositeOperation='source-in';g.fillStyle='black';g.fillRect(0,0,c.width,c.height);
     return {clip,mask:c.toDataURL()}
    },{id,e});
    const file=await page.screenshot({clip});
    row.push('data:image/png;base64,'+file.toString('base64'));idle.push(mask);
    if(label==='Preview 9'&&e>=0)await page.screenshot({path:path.join(out,'phone-'+id+'-'+e+'.png')})
   }
   crops.push(row);shapes.push(idle);
   scores.push(await page.evaluate(async masks=>{
    const c=document.createElement('canvas');c.width=192;c.height=160;
    const g=c.getContext('2d',{willReadFrequently:true}),all=[],diff=[];
    for(const mask of masks){
     const img=new Image();img.src=mask;await img.decode();
     g.clearRect(0,0,192,160);g.drawImage(img,0,0);
     const pixels=new Uint32Array(g.getImageData(0,0,192,160).data.buffer);
     if(!pixels.some(Boolean))throw Error('Empty silhouette');
     if(pixels.some((v,i)=>v&&(i<192||i>=192*159||i%192===0||i%192===191)))throw Error('Silhouette cut off');
     for(const prior of all){
      let union=0,xor=0;
      for(let n=0;n<pixels.length;n++){
       if(pixels[n]||prior[n])union++;
       if(!!pixels[n]!==!!prior[n])xor++
      }
      diff.push(+(xor/union).toFixed(3))
     }
     all.push(pixels)
    }
    return diff
   },idle))
  }
  console.log(label,'phone silhouette differences',JSON.stringify(scores));
  if(label==='Preview 9'){
   const result=await page.evaluate(()=>{
    let total=0;
    const issues=[];
    for(let id=0;id<heroes.length;id++)for(let evo=0;evo<3;evo++)for(const skin of [false,true])
    for(const action of ['idle','run','strike','cast','dodge','hit','stagger','rise','win','fall'])
    for(const facing of ['side','front','back'])for(let f=0;f<8;f++){
     const frame=guardianArt.frame(id,evo,skin,{action,facing,f});
     const {width:w,height:h,foot}=frame;
     if(w!==136||h!==128||foot!==104)throw Error('Foot anchor or dimensions changed');
     const p=new Uint32Array(frame.getContext('2d').getImageData(0,0,w,h).data.buffer);
     if(!p.some(Boolean)||p.some((v,i)=>v&&(i%w<2||i%w>w-3||i<2*w||i>=w*(h-2))))issues.push([id,evo,skin,action,facing,f]);
     total++
    }
    return {total,issues:issues.length,first:issues.slice(0,6)}
   });
   console.log(result);assert.equal(result.issues,0)
  }
  assert.deepEqual(errors,[]);
  return {names,crops,shapes,scores,label}
 }finally{await page.close();host.close()}
}
async function sheet(browser,editions){
 const page=await browser.newPage({viewport:{width:1160,height:2300}});
 const now=editions.at(-1),base=editions.at(-2);
 const cards=now.names.map((row,id)=>{
  const heads=row.map((name,i)=>'<b>'+(i?name:name+' · Base')+'</b>').join('');
  const shots=editions.map(set=>'<span>'+set.label+'</span>'+set.crops[id].map(pic=>'<img src="'+pic+'">').join('')).join('');
  return '<section><h2>'+row[0]+'</h2><div class="grid"><span></span>'+heads+shots+'</div></section>'
 });
 const masks=now.names.map((row,id)=>'<div>'+row.map((name,i)=>'<img src="'+now.shapes[id][i]+'">').join('')+'</div>').join('');
 await page.setContent(`<!doctype html><meta charset=utf-8><style>
 *{box-sizing:border-box}body{margin:0;background:#0c1b24;color:#f9e9ce;font:16px system-ui}
 main{width:1110px;background:#0c1b24;padding:0 14px 18px}
 h2{margin:0;padding:16px 0 6px;font-size:24px;color:#a4e7ce}
 .grid{display:grid;grid-template-columns:100px repeat(4,240px);gap:5px;align-items:center;text-align:center}
 b{padding:3px 0 8px}span{color:#acd1d8;text-align:left;font-weight:bold}
 img{image-rendering:pixelated;display:block}.grid img{width:240px;height:auto}
 aside{background:white;width:518px;padding:3px}aside div{display:flex;border-bottom:1px solid #ddd}aside img{width:128px;height:128px;object-fit:none;object-position:-32px -20px}
 </style><main>${cards.join('')}</main><aside>${masks}</aside>`);
 await page.evaluate(()=>Promise.all(Array.from(document.images,i=>i.decode())));
 for(let i=0;i<now.names.length;i++)await page.locator('section').nth(i).screenshot({path:path.join(out,now.names[i][0]+'.png')});
 await page.locator('main').screenshot({path:path.join(out,'comparison.png')});
 await page.locator('aside').screenshot({path:path.join(out,'silhouettes.png')});
 await page.close();
 if(previous){
  for(let id=0;id<3;id++)assert.deepEqual(now.shapes[id],base.shapes[id],'Starter silhouette changed');
  for(let id=0;id<now.names.length;id++)assert.equal(now.shapes[id][0],base.shapes[id][0],'Base shape changed')
 }
 for(const [id,scores] of now.scores.entries()){
  assert(Math.min(...scores)>=.12,now.names[id][0]+': less than 12% of silhouette union differs at 390px')
 }
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-gpu']});
 try{
  const versions=[await edition(browser,'bush-guardians','v2.11')];
  if(previous)versions.push(await edition(browser,previous,'Preview 8'));
  versions.push(await edition(browser,'bush-guardians-v3','Preview 9'));
  await sheet(browser,versions)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
