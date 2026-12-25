'use strict';
// One specialist per region. Old saves still use the same enemy identifiers.
const locals=['beetle','ant','frog','owl'];
Object.assign(enemies,{
 beetle:['Gum beetle','Its amber shell absorbs the first hit. A second strike shatters it.',5,43,29,13],
 ant:['Cinder ant','Burns a patch of ground when defeated. Back away before it flares.',4,65,24,11],
 frog:['Bell frog','Leaps onto a marked spot. Leave the circle before it lands.',10,33,31,14],
 owl:['Lantern owl','Restores health to a nearby shadow. Follow the green beam to its source.',11,49,34,14]
});
function localMoves(r,e,dt){
 if(e.kind==='owl'){
  if(e.cast<=0){
   let a=r.mobs.filter(m=>m!==e&&!m.dead&&m.hp<m.max&&dist(e,m)<161).sort((x,y)=>x.hp/x.max-y.hp/y.max)[0];
   if(a){
    a.hp=Math.min(a.max,a.hp+(a.boss?3:5));
    effect(r,'bolt',{x:e.x,y:e.y-15},.38,{color:'#4bffb1',end:{x:a.x,y:a.y-11}});
    effect(r,'heal',a,.31,{num:a.boss?3:5})
   }
   e.cast=3.7
  }
  e.cast-=dt
 }else if(e.kind==='frog'){
  if(e.leap>0){
   e.leap-=dt;
   const u=clamp((.52-e.leap)/.52,0,1);
   e.x=e.origin.x+(e.goal.x-e.origin.x)*u;e.y=e.origin.y+(e.goal.y-e.origin.y)*u;
   if(e.leap<=0)effect(r,'burst',e,.31,{color:'#83f58e'});
   return true
  }
  if((e.cast-=dt)<=0){
   e.goal={x:r.p.x,y:r.p.y};e.cast=4.8;e.origin={x:e.x,y:e.y};e.leap=1.47;
   area(r,e.goal.x,e.goal.y,32,'#ec7191',1.42);return true
  }
 }
 return false
}
const paintLocal=(()=>{
 const schemes=[
  ['#621a39','#b34527','#fd9a32','#ffec82'],
  ['#600c2b','#c33a1d','#ff832a','#ffe67b'],
  ['#16505c','#11856f','#66d157','#d5ff75'],
  ['#34134f','#6041a1','#b98eff','#f9edaa']
 ];
 const rows=[
 [
 '   h     h   ',
 '    h   h    ',
 '  ssiiiii ss ',
 ' sslllllllss ',
 ' slddlll ddls',
 ' slqdlmldqds ',
 '  sllmmllls  ',
 'iimmmilmmmmi ',
 ' imhhilimhm i',
 ' imhhilimhm i',
 'ismmmilimmmss',
 'i ssssis ss i',
 '  ii     ii  '],
 [
 '    h    h   ',
 '    i    i   ',
 '     i  i    ',
 '    mmmmmm   ',
 ' mmmhmmhhm   ',
 'mhmmmdhhddm  ',
 'mhmmmdqdqdm h',
 'mmmmmmlllmi h',
 ' ss sisllish ',
 ' s   is  is  ',
 ' s   s   s   '],
 [
 '  mmm   mmm  ',
 ' mhhhmmmhhhm ',
 ' mhqdmmmqdhm ',
 ' mdddmmmdddm ',
 'mmllmlllmllmm',
 'mlllllllllllm',
 ' mmsssssssmm ',
 '  mhhhhhhhm  ',
 ' msmlhhhlmsm ',
 'msmsmlllsmsmm',
 'lllsmmmmmslll',
 'hhh       hhh'],
 [
 ' m         m ',
 ' mm       mm ',
 ' mmmmmsmmmmm ',
 ' smhlmmmhlms ',
 ' mlhhlslhhlm ',
 ' mlqdlsldqlm ',
 ' msllshsllsm ',
 'i mmmmhmmmm i',
 ' mlsmmlmmslm ',
 'mlmslllllsmlm',
 ' lmmslhlsmml ',
 '  ssmlll mss ',
 '   ssmhmss   ',
 '   hh   hh   ']
 ];
 let cache={};
 return (c,key,x,y,size,t,moving=true,dir=1)=>{
  let i=locals.indexOf(key),img=cache[key];
  if(!img){
   img=cache[key]=document.createElement('canvas');img.width=16;img.height=16;
   const ct=img.getContext('2d'),[s,m,l,h]=schemes[i],cols={s,m,l,h,i:'#1b1327',d:'#231938',q:'#fffffa'};
   for(let pass of [0,1])rows[i].forEach((line,w)=>[...line].forEach((k,u)=>{
    if(cols[k]){ct.fillStyle=pass?cols[k]:cols.i;ct.fillRect(u+pass,w+pass,pass?1:3,pass?1:3)}
   }))
  }
  const hop=moving?Math.sin(t*12):0;
  c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y-(i===3?8+hop*4:Math.abs(hop*3))));
  c.scale(dir*size/15,size/15);
  if(i===3||i===0){
   c.fillStyle=schemes[i][1];for(let a of [1,-1]){c.fillRect(a*7-2,-10+hop*2,4,4);c.fillStyle=schemes[i][2];c.fillRect(a*8-1,-11+hop*3,3,3)}
  }
  c.drawImage(img,-7.5,-rows[i].length-2);c.restore()
 }
})();
