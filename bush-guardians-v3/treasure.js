'use strict';
// Hand-drawn, integer pixel stamps. All poses use the original object centre.
// A break only borrows the clock from smash()'s existing flash.
const treasure=(()=>{
 const c=fightInk,ink='#211425',shineGold=c.lemon,gold=c.gold,brass=c.brass;
 const cache=new Map();
 function stamp(key,w,h,paint){
  if(cache.has(key))return cache.get(key);
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const pen=canvas.getContext('2d');
  function box(x,y,w,h,tone){pen.fillStyle=tone;pen.fillRect(x,y,w,h)}
  paint(box);cache.set(key,canvas);return canvas
 }
 // A gold seed pod with a split husk and two fresh leaves. The heart has a
 // different silhouette, white cross and a cool enamel rim even on Low.
 const pod=[
  '.............kkk','............kgLgk','..kkk......kgLLgk',
  '.kgLgk....kgLggk','.kglLgk..kglggk','..kgggkkkgggkk',
  '...kkksyskkk','....ksyyyskk','..kkoyyyyhook','.koywwyyyhhook',
  '.kywwyyhhyoook','kywcyyhhhyhoodk','kycyyyhhhyhoodk',
  'kyyyyhhhyhhoddk','khhhhhhyhhodddk','.koohyyhooddsk',
  '..koyyyooddsk','...kshhhdssk','....kkkkkkk'
 ];
 const heart=[
  '...kkkkk...kkkkk','..kAaaaAk.kAaaaAk','.kAaWWaAAkAaaaAaAk',
  'kAaWWaAAAaAAaaaAAAk','kAaaaAAAkkkAAAAAAAk','kaaaAAAkwwwkAAAAAAk',
  'kAAAAAAkwwwkAAAAAAk','kAAAkkkkwwwkkkkAAik','kAAAkwwwwwwwwwkAiik',
  '.kAAkwwwwwwwwwkiik','.kAAkkkkwwwkkkkiik','..kAAAAkwwwkAiiik',
  '...kiAAkwwwkiiik','....kiiAkkkiiik','.....kiiiiiiik',
  '......kiiiiik','.......kiikk','........kik','.........k'
 ];
 function item(kind){
  return stamp(kind,24,24,box=>{
   const isHeart=kind==='heart',rows=isHeart?heart:pod;
   const tones={k:ink,g:'#187145',l:'#62c936',L:'#c4fc60',s:'#723626',d:'#bd541f',
    o:'#e9821b',h:'#ffa72a',y:gold,c:shineGold,w:'#ffffff',a:c.mint,A:'#18b1a4',i:'#06707c',W:c.white};
   const left=isHeart?2:3,outline=isHeart?c.mint:shineGold;
   for(const border of [true,false])rows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++)if(row[i]!=='.'){
     const x=left+i,y=j+2;
     if(border){box(x-1,y,3,1,outline);box(x,y-1,1,3,outline)}
     else box(x,y,1,1,tones[row[i]])
    }
   })
  })
 }
 // Three poses per region. Upper left highlights, dark bottom rail, solid
 // clasps and a keyhole that becomes a bright gap after the first strike.
 const wood=[
  ['#532333','#903b26','#cb642e','#f69845','#65d159'],
  ['#542133','#96352b','#cf5026','#fb8545','#ffb77b'],
  ['#153144','#185463','#208378','#58bd8b','#afec67'],
  ['#2a1a43','#48285f','#723791','#a261cb','#c297ff']
 ];
 function chest(region,pose){
  return stamp('box'+region+pose,40,38,b=>{
   const [dark,shade,woodTone,lit,accent]=wood[region];
   // Weathered footing and local growth behind the brass frame.
   b(6,31,28,5,ink);b(4,32,32,3,dark);
   for(const side of [-1,1]){
    const x=side===1?35:2;
    if(region===1){
     b(x,29,4,6,ink);b(x+1,27,2,5,shade);b(x,30,3,2,lit)
    }else{
     const stem=region===3?'#553c76':'#28594a';
     b(x+1,27,2,7,stem);b(x,25,2,5,accent);b(x+1,24,1,3,accent);
     b(x+2,31,2,2,accent);b(x+3,30,2,2,stem)
    }
   }
   // Curved lid. The open pose exposes a dark-lined tray full of gold.
   const y=[11,8,2][pose];
   b(8,y,24,2,ink);b(6,y+2,28,3,ink);b(4,y+5,32,8,ink);
   b(8,y+1,24,3,brass);b(9,y+1,21,1,shineGold);b(7,y+3,26,3,gold);
   b(5,y+6,30,6,brass);b(6,y+5,28,5,gold);
   b(7,y+3,26,1,shineGold);b(5,y+7,30,3,dark);
   for(const [x,w] of [[6,3],[13,14],[31,3]]){
    b(x,y+5,w,5,shade);b(x,y+5,w,2,woodTone);b(x,y+5,w-1,1,lit)
   }
   b(13,y+2,14,2,woodTone);b(14,y+2,11,1,lit);b(14,y+8,8,1,woodTone);
   for(const x of [9,27]){
    b(x-1,y+4,6,6,ink);b(x,y+2,4,8,brass);b(x,y+3,3,5,gold);
    b(x,y+3,2,3,shineGold);b(x+1,y+8,1,1,ink)
   }
   b(5,y+10,30,2,brass);b(6,y+10,27,1,gold);b(6,y+10,7,1,shineGold);
   if(pose){
    b(5,y+13,30,24-y-13,ink);
    if(pose===2){
     b(7,9,26,8,dark);b(8,10,24,5,shade);b(9,11,22,4,dark);
     for(let i=0;i<7;i++){
      const k=8+i*3,z=18+(i*7%3);
      b(k,z,5,4,brass);b(k,z,4,3,gold);b(k+1,z,3,1,shineGold)
     }
    }
    b(6,21,28,2,gold);b(9,21,21,1,c.white)
   }
   b(5,23,30,10,ink);b(6,24,28,8,dark);
   b(7,24,25,3,woodTone);b(7,28,25,3,shade);
   b(13,24,6,1,lit);b(14,29,4,1,woodTone);
   for(const x of [8,27]){
    b(x-1,23,6,10,ink);b(x,24,4,8,brass);b(x,24,3,6,gold);
    b(x,24,1,4,shineGold);b(x+1,26,1,1,shade);b(x-1,30,6,2,brass);b(x-1,30,5,1,gold)
   }
   b(6,32,28,1,brass);b(6,32,14,1,gold);b(7,34,5,1,ink);b(28,34,5,1,ink);
   if(!pose){
    b(15,19,10,9,ink);b(17,27,6,2,ink);
    b(16,20,8,7,brass);b(17,20,6,8,gold);b(16,21,8,4,gold);
    b(17,20,6,1,shineGold);b(16,21,1,4,shineGold);
    b(19,22,3,3,ink);b(20,24,1,3,ink)
   }else{
    b(17,23,6,4,ink);b(18,24,4,2,gold);
    b(20,27,3,3,ink);b(22,29,3,3,ink);b(22,28,2,1,lit)
   }
  })
 }
 function boxes(r,t,q,cam){
  for(const v of r.objects){
   if(!inView(v,cam,48))continue;
   const x=Math.round(v.x),y=Math.round(v.y);
   let pose=v.hp===2?0:1,fade=1;
   if(v.hp<=0){
    // No new timers, active objects, sounds or drops. Look for the most
    // recent impact in case two hits landed on consecutive ticks.
    let i=r.effects.length;
    while(i--){
     const f=r.effects[i];
     if(f.kind==='burst'&&f.color==='#ffc863'&&f.x===v.x&&f.y===v.y){fade=Math.min(1,2*f.t/f.max);break}
    }
    if(i<0)continue;
    pose=2
   }
   ctx.globalAlpha=fade;
   ellipse(x,y,18,5,'#120f2cad');
   ctx.drawImage(chest(r.region,pose),x-20,y-34);
   if(pose&&q)glow(x,y-14,18,c.gold+'70');
   const pulse=Math.sin(3*t+v.id);
   shine(x-8,y-(pose?30:25),q?3+2*pulse:2,shineGold);
   if(q&&pulse<0)shine(x+10,y-14,2,shineGold);
   ctx.globalAlpha=1
  }
 }
 // Tall dome, arched doorway and a visible companion distinguish rescues
 // from the low, broad treasure lid. Keep both rescue marker behaviours.
 function cage(x,y,id,open,t){
  x=Math.round(x);y=Math.round(y);
  const img=stamp('cage'+id+open,36,40,b=>{
   const metal=open?c.mint:gold;
   b(14,1,8,8,ink);b(15,2,6,5,metal);b(16,3,4,3,ink);
   b(11,7,14,4,ink);b(7,10,22,4,ink);b(4,13,28,23,ink);
   b(12,8,12,3,brass);b(9,10,18,3,brass);b(6,13,24,4,brass);
   b(11,9,11,1,metal);b(8,12,6,1,metal);
   b(5,16,26,17,'#39213a');b(7,17,22,4,ink);
   b(3,15,30,3,ink);b(4,15,28,2,metal);b(5,15,12,1,shineGold);
   for(const x of [5,9,25,29]){b(x,17,2,17,brass);b(x,18,1,14,metal)}
   const fur=pals[id][3];
   if(id===3){b(16,21,4,10,fur);b(13,24,10,4,fur);b(16,24,4,4,c.white)}
   else{
    b(12,23,12,9,fur);b(14,21,8,3,fur);
    if(id!==1){b(12,20,3,5,fur);b(21,20,3,5,fur)}
    b(14,24,2,3,ink);b(20,24,2,3,ink);
    b(16,27,4,4,id===1?gold:shineGold);b(17,27,2,1,ink)
   }
   if(!open)for(const x of [12,23])b(x,17,1,17,metal);
   b(3,32,30,5,ink);b(4,33,28,3,brass);b(4,33,28,1,metal);
   if(!open){b(15,30,6,7,ink);b(16,31,4,5,metal);b(17,32,2,2,ink)}
  });
  ctx.drawImage(img,x-18,y-35);
  shine(x-5,y-28,3+Math.sin(t*4),open?c.ice:shineGold)
 }
 function crystal(x,y){
  ctx.drawImage(stamp('quartz',24,30,b=>{
   for(let j=0;j<26;j++){
    const w=Math.min(10,1+j,Math.ceil((26-j)*.65)),a=Math.floor(w*.45);
    b(11-w,j+1,w*2+3,3,ink);b(12-w,j+2,w*2+1,1,j<10?c.teal:'#205ead');
    b(12-w,j+2,w,1,j<10?c.ice:'#19abae');b(12-a,j+2,a+1,1,j<10?c.white:c.teal);
    if(j>9)b(12+a,j+2,1,1,c.ice)
   }
   b(5,11,14,1,c.white)
  }),x-12,y-27)
 }
 return {item,boxes,cage,crystal}
})();
