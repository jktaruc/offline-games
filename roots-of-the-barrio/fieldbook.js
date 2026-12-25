'use strict';

// Sample the page, eyes and pencil on the same resident clock. The first
// graphite pixel is part of the contact pose, never a separate timed effect.
const studyBeats=[
 [0,'hold'],[280,'peek'],[490,'crack'],[640,'fan'],[800,'left'],
 [1160,'track'],[1440,'blink'],[1540,'right'],[1910,'hook'],
 [2100,'turn1'],[2200,'turn2'],[2300,'turn3'],[2400,'turn4'],[2500,'turn5'],
 [2600,'smooth'],[2750,'study'],[3020,'compare'],[3240,'reach'],[3400,'touch'],
 [3650,'reach'],[3770,'idea'],[4000,'find'],[4110,'grip'],[4220,'raise'],
 [4350,'aim'],[4500,'ink1'],[4560,'ink2'],[4620,'ink3'],[4680,'ink4'],[4740,'ink5'],
 [4860,'next'],[5000,'ink6'],[5070,'ink7'],[5140,'ink8'],[5210,'ink9'],
 [5360,'lift'],[5520,'return'],[5660,'done'],[5860,'admire'],[6340,'done'],
 [6670,'tuck'],[6880,'fold'],[7040,'shut'],[7200,'peek'],[7390,'hug'],[7800,'hold']
];
const bookRest=[[0,'hold'],[1210,'peek'],[1720,'hug'],[2150,'hold'],[4180,'peek'],
 [4660,'hold'],[6000,'hug'],[6630,'hold']];
function mikaPose(ms,reaction,reading=false){
 // Keep the pages dry in a shower. The player can still ask about the book.
 const rest=!reading&&(s.weather==='rain'||s.time>=1140);
 const pose=reaction||beatAt(rest?bookRest:studyBeats,ms)[1];
 const leaf=rest||reaction?0:ms>=3400&&ms<3650?1:ms>=3650&&ms<3780?2:0;
 return {pose,leaf};
}
function drawMika(x,y,a){
 shadow(x+24,y,11,3);
 sprite('sitaw_pot_'+a.leaf,x+24,y);
 sprite('mika_'+a.pose,x,y);
}

// An illustrated index into the existing garden. No separate crop progress,
// daily rewards or persistent page state.
const notes={
 pechay:'“I pick the outer leaves first. Save some pechay for Lila’s tilapia sinigang.”',
 sitaw:'“See how the tip curls? Give sitaw a bamboo pole and it finds its own way up.”',
 talong:'“My trick for spotting talong under the leaves? Look for the shine on that purple skin.”',
 kamatis:'“I draw the little star at the top first. The rest is just a red cheek on either side.”',
 sili:'“I drew this sili in red so I’d remember which one made Jun ask for more rice.”',
 kalabasa:'“I tucked a leaf over this kalabasa yesterday. Today the squash has outgrown its hat.”'
};
const pages=Object.keys(notes);
let fieldbook=null;
function fieldPlot(crop){
 // Prefer a ready bed, then a dry one. Reuse the game's own action rules.
 const beds=plots.filter(p=>s.plots[p.index].crop===crop);
 return beds.find(p=>plotAction(p).kind==='harvest')||beds.find(p=>plotAction(p).kind==='water')||beds[0];
}
function describePage(book){
 const key=pages[book.index],crop=crops[key],p=fieldPlot(key);
 $('fieldCount').textContent=(book.index+1)+' / '+pages.length;
 $('fieldName').textContent=crop.name;
 $('fieldTip').textContent=notes[key];
 $('fieldFacts').textContent=crop.days+' watered '+(crop.days===1?'night':'nights')+' · Seed ₱'+crop.cost+' · Sells for ₱'+crop.price;
 const seeds=amt('seed_'+key);
 let status=seeds+(seeds===1?' seed':' seeds')+' in your bag';
 if(p){
  const bed=s.plots[p.index],kind=plotAction(p).kind;
  const ready=kind==='harvest'?'Ready to pick':kind==='water'&&s.weather!=='rain'?'Water before bed':'Watered today';
  status='Plot '+(p.index+1)+' · '+ready;
 }
 $('fieldBed').textContent=status;
 book.walk.textContent=p?'Walk to '+crop.name.toLowerCase():'Walk to the garden';
}
function paintBook(book){
 const turn=book.turn;
 // A short turn can go either way. Keep the current illustration right up
 // to the instant the leaf crosses the spine.
 let pose,leaf=0;
 if(turn){
  const i=Math.min(6,Math.floor((turn.ms+1e-6)/50));
  pose=turnPoses[turn.side===1?i:6-i];
 }else{
  ({pose,leaf}=mikaPose(2750+Math.floor(book.idle%3700),null,true));
 }
 if(book.pose===pose&&book.leaf===leaf&&book.page===book.index)return;
 book.pose=pose;book.leaf=leaf;book.page=book.index;
 const put=(name,x,y)=>{
  const [u,v,w,h,ax,ay]=FRAMES[name];
  book.ctx.drawImage(atlas,u,v,w,h,x-ax,y-ay,w,h);
 };
 put('field_page',0,0);
 put('crop_'+pages[book.index],31,25);
 put('sitaw_pot_'+leaf,112,43);
 put('mika_'+pose,88,43);
}
const turnPoses=['hook','turn1','turn2','turn3','turn4','turn5','smooth'];
function advanceBook(ms,now){
 const book=fieldbook,turn=book.turn;
 if(turn){
  if(now!==undefined)ms=Math.min(ms,Math.max(0,now-turn.start-turn.ms));
  turn.ms+=ms;
  if(turn.ms+1e-6>=200&&!turn.changed){
   turn.changed=true;
   book.index=(book.index+turn.side+pages.length)%pages.length;
   describePage(book);
  }
  if(turn.ms+1e-6>=350){
   book.turn=null;book.idle=turn.ms-350;
   book.walk.disabled=false;
  }
 }else book.idle=(book.idle+ms)%3700;
 paintBook(book);
}
function readFieldbook(){
 if(conversation?.id!=='mika')return;
 openPanel('<div class="eyebrow">Mika’s field notes</div>'+
  '<div id="fieldHeading"><h2 id="fieldName" aria-live="polite"></h2><b id="fieldCount"></b></div>'+
  '<canvas id="fieldArt" width="144" height="50" aria-hidden="true"></canvas>'+
  '<div id="fieldNav"></div><p id="fieldTip"></p><div id="fieldFacts"></div><strong id="fieldBed"></strong><div id="fieldActions"></div>');
 const book={index:0,idle:0,ctx:$('fieldArt').getContext('2d')};
 fieldbook=book;
 for(const side of [-1,1]){
  const b=button(side<0?'‹ Previous':'Next ›',()=>{
   if(fieldbook!==book||book.turn)return;
   book.turn={ms:0,start:performance.now(),side};
   book.walk.disabled=true;
   paintBook(book);
  });
  $('fieldNav').append(b);
 }
 book.walk=button('',()=>{
  if(fieldbook!==book||book.turn)return;
  const p=fieldPlot(pages[book.index])||plots.find(p=>!s.plots[p.index].crop)||plots[0];
  closePanel();
  // Stop just north of the chosen bed without starting a tool action.
  moveTo({x:p.x,y:p.y-10},null);
 },{primary:true});
 $('fieldActions').append(book.walk,button('Close',closePanel));
 describePage(book);paintBook(book);
}
