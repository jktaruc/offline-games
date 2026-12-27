'use strict';
// Optional, deterministic PNG export for review and external pixel editing.
// Regenerate from the same JavaScript models used by the lazy in-game atlas.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const out=path.resolve(process.argv[2]||'living-atlas');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const host=await require('../bush-guardians/serve.cjs')(()=>path.resolve('bush-guardians-v3'));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-gpu']});
 const manifest={version:1,units:'pixels',direction:'east, mirror for west',sheets:[]};
 try{
  const page=await browser.newPage();
  await page.goto(host.url);
  const sheets=await page.evaluate(()=>{
   profile.settings.quality=1;
   const list=[];
   for(const hero of heroes)for(let evo=-1;evo<3;evo++){
    const id=hero.id+(evo<0?'':'-evo-'+evo);
    list.push({id,type:'guardian',model:hero.index,evo,walkHz:guardianArt.cadence[hero.index]})
   }
   for(const id of Object.keys(enemies))list.push({id,type:biomes.some(b=>b.boss===id)?'boss':'enemy'});
   return list
  });
  for(const sheet of sheets){
   const {data,...entry}=await page.evaluate(s=>{
    const hero=s.type==='guardian',boss=s.type==='boss',rows=[];
    if(hero)for(const facing of ['side','front','back']){
     for(const action of ['idle','run','strike','cast','dodge','hit','stagger','fall','win','rise'])rows.push({facing,action})
    }else for(let stage=1;stage<=(boss?3:1);stage++){
     for(const action of ['move','ready','rush'])rows.push({action,stage})
    }
    function frame(row,f){
     if(hero)return guardianArt.frame(s.model,s.evo,false,{...row,f});
     const ready=row.action==='ready';
     return fauna.frame({kind:s.id,id:0,boss,stage:row.stage,warn:+ready,dash:+(row.action==='rush'),shell:s.id==='beetle'},(f+.01)/(ready?13:boss?7:11))
    }
    const {width:w,height:h,foot}=frame(rows[0],0);
    const a=document.createElement('canvas');a.width=w*8;a.height=h*rows.length;
    const c=a.getContext('2d');
    for(let j=0;j<rows.length;j++)for(let f=0;f<8;f++)c.drawImage(frame(rows[j],f),w*f,h*j);
    return {...s,file:s.id+'.png',columns:8,cell:[w,h],anchor:[w/2,foot],rows,data:a.toDataURL()}
   },sheet);
   fs.writeFileSync(path.join(out,entry.file),Buffer.from(data.split(',')[1],'base64'));manifest.sheets.push(entry)
  }
  fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2));
  console.log('Exported',sheets.length,'transparent PNG atlases and manifest')
 }finally{await browser.close();host.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

