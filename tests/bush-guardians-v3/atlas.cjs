'use strict';
// Native-resolution contact sheet and guard-pixel checks, keyed by stable IDs.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const out=process.argv[2]||'captures',all=process.argv[3]==='all';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const host=await require('../bush-guardians/serve.cjs')(()=>require('node:path').resolve('bush-guardians-v3'));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-gpu']});
 try{
  const page=await browser.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(host.url);
  const result=await page.evaluate(all=>{
   const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
   canvas.width=1160;canvas.height=all?1260:900;c.fillStyle='#385361';c.fillRect(0,0,canvas.width,canvas.height);
   const issues=[];let tried=0;
   function validate(img,key){
    const {width:w,height:h,foot}=img;
    const data=new Uint32Array(img.getContext('2d').getImageData(0,0,w,h).data.buffer);
    let found=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[y*w+x]){
     found++;
     if(x<2||x>w-3||y<2||y>h-3){issues.push([key,'clip',x,y]);return}
    }
    if(found<35||foot>=h||foot<=0)issues.push([key,'empty or anchor']);
    tried++
   }
   for(const {id,index:i} of heroes){
    for(let k=0;k<10;k++){
     const action=['idle','run','strike','cast','dodge','hit','rise','win','fall','run'][k];
     const img=guardianArt.frame(i,k>=5?k%4-1:-1,false,{f:2,action,facing:k===9?'back':'side'});
     BushArt.blit(c,img,k*116+58,i*89+84,.88,1)
    }
    for(const action of ['idle','run','strike','cast','dodge','hit','stagger','rise','win','fall']){
     for(const facing of ['side','front','back']){
      for(let f=0;f<8;f++){
       const evo=f%4-1,img=guardianArt.frame(i,evo,false,{f,action,facing});
       validate(img,[id,evo,action,facing,f])
      }
     }
    }
   }
   if(all){
    let n=0,b=0;
    for(const kind of Object.keys(enemies)){
     const boss=biomes.some(v=>v.boss===kind);
     for(let k=0;k<24;k++){
      const e={kind,boss,stage:k%3+1,id:1,ice:0,warn:k>=8&&k<16?1:0,dash:k>=16?1:0};
      const img=fauna.frame(e,k/11);
      if(!img)throw Error(kind);
      validate(img,[kind,k]);
      if(!k){
       if(boss)BushArt.blit(c,img,126+b++*295,1230,1,1);
       else{BushArt.blit(c,img,58+n%10*116,970+Math.floor(n/10)*80,1,1);n++}
      }
     }
    }
   }
   return {issues:issues.slice(0,45),count:issues.length,tried,used:BushArt.cells.size,max:BushArt.limit,url:canvas.toDataURL()}
  },all);
  fs.writeFileSync(out+'/atlas.png',Buffer.from(result.url.split(',')[1],'base64'));delete result.url;
  console.log(JSON.stringify(result));assert.equal(result.count,0);assert(result.used<=result.max);assert.deepEqual(errors,[])
 }finally{await browser.close();host.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
