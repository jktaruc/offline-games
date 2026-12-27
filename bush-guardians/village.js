/* Sanctuary. World positions are in pixel art coordinates. Everything except actors,
   flame, water, sails and pollen is baked when the village changes. */
function openVillage(visitTerrace){
 'use strict';
 const $v=id=>document.getElementById('vg'+id),round=Math.round,sin=Math.sin,cos=Math.cos;
 const history=legacyState(profile);
 const shown=i=>history.craft.includes(i)&&!history.hidden.includes(i),terrace=shown(0);
 const costumes=heroes.map(h=>talentSkin(profile,h.index));
 const rank=history.showCrown?legacyRank(history):0;
 const v=profile.village||(profile.village={});
 if(!Array.isArray(v.plums)||(v.regrow!=null&&profile.kills>=v.regrow)){v.regrow=null;v.plums=[]}
 if(!v.trades)v.trades=0;
 if(!profile.unlocked.includes(v.lead))v.lead=profile.unlocked.includes(profile.last)?profile.last:0;
 const berrySites=[[213,160],[400,273],[240,340]],homes=[[280,134],[395,146],[160,147],[152,343],[118,243],[442,244]];
 const camp=[280,229],market=[373,345],extent=[79,481,99,terrace?484:375];
 const tier=profile.levels.reduce((a,b)=>a+b,0);
 const player={x:v.x||280,y:v.y||265,dir:1},speed=104;
 if(visitTerrace===true&&terrace){player.x=280;player.y=465}
 const base='#292339',dark='#422639',shade='#6e3540',timber='#b4653a',oak='#eb994a',cream='#ffe4a1',honey='#ffca57',mint='#afffcc',green='#47874b';
 const section=document.createElement('section');
 section.id='village';section.setAttribute('aria-label','Sanctuary village');
 section.innerHTML='<canvas id="vgWorld" aria-label="Tap to walk to a building, a plum tree or a friend"></canvas>'+
 '<div class="vgTop"><button id="vgBack" class="minor">'+ico('close')+'<span>Home</span></button><h2>Sanctuary</h2><div id="vgFunds" class="hudbox"></div></div>'+
 '<div id="vgDock"><div id="vgTip"></div><div class="vgActions"><button id="vgBuildings" class="minor">'+relic('sanctuary')+'Upgrades</button><button id="vgTerrace" aria-label="Creek terrace" class="minor">'+relic('camp')+'</button><button id="vgTrail" class="minor"></button></div></div>'+
 '<div id="vgTalk" hidden aria-live="polite"></div>';
 hidePopup();$('home').hidden=true;$('play').hidden=true;page='village';back=escapeVillage;
 $('app').appendChild(section);
 const canvas=$v('World'),screen=canvas.getContext('2d',{alpha:false}),talk=$v('Talk'),dock=$v('Dock');
 let seed=2931,camX=0,camY=0,w=0,h=0,keys={},time=0,frame=0,last=0,target=null,walk=false,shut=false;
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},pick=n=>Math.floor(rnd()*n);
 function layer(w,h){let b=document.createElement('canvas');b.width=w;b.height=h;return b}
 const land=layer(1110,terrace?956:876),left=275,top=213,landCtx=land.getContext('2d',{alpha:false});
 let c=landCtx;
 function dot(x,y,a,b,col){c.fillStyle=col;c.fillRect(round(x),round(y),round(a),round(b))}
 function oval(x,y,a,b,col){
  b=round(b);for(let i=-b;i<=b;i++){let dx=round(a*Math.sqrt(1-(i/(b+.32))**2));dot(x-dx,y+i,1+dx*2,1,col)}
 }
 function line(x,y,x1,y1,col,d=1){
  let n=Math.max(1,round(Math.max(Math.abs(x-x1),Math.abs(y-y1))));
  for(let i=0;i<=n;i++)dot(x+(x1-x)*i/n,y+(y1-y)*i/n,d,d,col)
 }
 function glow(x,y,r,col){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');dot(x-r,y-r,2*r,2*r,g)}
 function plant(k,x,y,size){flora(c,k,x,y,size,pick(60))}
 function plank(x,y,a,b,t=timber){dot(x,y,a,b,dark);dot(x+1,y+1,a-2,b-2,t);dot(x+1,y+1,a-2,1,oak)}
 function post(x,y,h){dot(x-3,y,7,h,dark);dot(x-2,y+1,4,h-2,timber);dot(x-2,y+1,1,h-2,oak);dot(x-3,y,6,2,cream)}
 function stone(x,y,a,b){oval(x,y+2,a,b,'#46374a');oval(x,y,a,b,'#88717a');oval(x-1,y-1,a-1,b-1,'#d1ac91');dot(x-2,y-b,4,1,cream)}
 function glowLamp(x,y){
  dot(x-2,y-3,5,10,base);dot(x-3,y-2,7,7,dark);dot(x-2,y-1,5,5,'#f07027');dot(x-1,y-1,3,4,'#fff599');glow(x,y,14,'#ff9b2c80')
 }
 function path(path,width,style){
  for(let i=1;i<path.length;i++){
   let [x,y]=path[i-1],[X,Y]=path[i],n=Math.ceil(Math.hypot(X-x,Y-y)/4);
   for(let j=0;j<=n;j++){
    let a=x+(X-x)*j/n,b=y+(Y-y)*j/n,r=width+pick(4);
    oval(a,b,r,r*.8,style);oval(a+pick(r*2)-r,b+pick(r*2)-r,2,1,style)
   }
  }
 }
 function garden(){
  for(let j=0;j<3;j++){
   let y=310+j*14,x=211;
   plank(x-21,y,42,13);dot(x-19,y+2,38,8,'#733c34');
   for(let i=0;i<4;i++){
    let a=x-15+10*i;
    oval(a,y+7,4,2,dark);
    if(i+j*4>profile.unlocked.length+tier)continue;
    oval(a-2,y+5,2,2,'#338149');oval(a+2,y+3,2,2,'#6ec93c');dot(a+2,y+1,3,1,'#ddffa2');
    if(i<tier+v.trades||i<1){oval(a,y+3,2,2,'#d74b2b');dot(a-1,y+2,2,1,'#ffe572')}
   }
  }
 }
 // Creek terrace is an actual extension of the walkable map. The crossing
 // channels walks to a small floating garden just beyond the southern bank.
 function makeTerrace(){
  const water=['#275574','#1c7898','#30a2ae','#5ccbb8','#abe5bb'];
  for(let y=389;y<547;y++){
   const half=128+Math.round(11*sin(y*.095)+8*cos(y*.18));
   dot(280-half,y,2*half,1,water[Math.max(0,Math.min(4,Math.floor(Math.abs(y-460)/22)))]);
   for(let side of [-1,1]){
    dot(280+half*side-4,y,9,1,'#75d9b4');dot(280+half*side-2,y,5,1,'#d4e496')
   }
  }
  for(let i=0;i<370;i++){
   const x=164+pick(230),y=393+pick(138);
   dot(x,y,2+pick(6),1,pick(2)?'#c1fff076':'#184e7159')
  }
  for(let i=0;i<22;i++){
   const x=169+pick(222),y=401+pick(131);
   oval(x,y+1,4,2,'#115152');oval(x,y,4,2,'#74b34d');
   if(i%3){oval(x,y-2,2,2,'#ff81a8');dot(x-1,y-4,2,2,cream)}
  }
  for(let i=0;i<9;i++){
   const y=377+i*7;
   plank(261,y,39,8,i%2?timber:'#ba6741');
   dot(267+pick(16),y+3,5,1,oak);
   if(i%3===0)for(let x of [261,298]){post(x,y-8,13);glowLamp(x,y-12)}
  }
  for(let j=0;j<10;j++){
   let b=j===0||j===9?74:j===1||j===8?86:94;
   plank(280-b,431+j*7,b*2,9,j%2?'#bb794a':'#b86d3c');
   for(let i=0;i<12;i++)dot(282-b+pick(2*b-12),434+j*7,5+pick(5),1,'#8f5341');
   for(let x of [230,317])dot(x+j%2*19,432+j*7,1,6,'#5d3840')
  }
  for(let x of [193,367]){post(x,448,21);post(x,476,21);glowLamp(x,444);glowLamp(x,472)}
  for(let x=203;x<=358;x+=22){post(x,489,11);if(x<357)plank(x,489,23,4)}
  if(shown(1)){
   for(let x of [247,313]){post(x,391,44);plank(x-5,426,11,6)}
   for(let i=0;i<2;i++){
    plank(237,387+i*7,87,6,'#cf5a3d');plank(249,384+i*7,63,5,'#a63738')
   }
   for(let j=0;j<5;j++){
    const x=252+j*14,y=405+Math.round(6*sin(j*.8));
    dot(x,y-12,1,10,base);oval(x,y,5,6,dark);oval(x,y,4,5,'#ff6a3a');glowLamp(x,y);
    dot(x-2,y+6,5,2,honey);dot(x,y+8,1,4,'#ed5127')
   }
  }
  if(shown(2)){
   for(let i=0;i<20;i++){const a=.315*i;stone(224+cos(a)*21,452+sin(a)*11,5,4)}
   oval(224,451,22,10,'#15556b');oval(224,451,19,8,'#2daca5');
   for(let i=0;i<5;i++){
    const x=212+i*6,y=449+(i%3)*3;
    oval(x,y,4,2,'#93de57');oval(x,y-2,2,2,'#ea5999');dot(x-1,y-4,2,2,cream)
   }
  }
  if(shown(3))for(let x of [335,352]){
   plank(x-8,449,17,11);post(x,423,29);
   for(let j=0;j<9;j++){
    const dx=x+pick(22)-11,dy=418+pick(24);
    oval(dx,dy,9,6,'#226b4d');oval(dx,dy-2,7,5,'#5a9d44');
    for(let k=0;k<5;k++){let u=dx+pick(12)-6,z=dy+pick(7)-4;oval(u,z,2,2,'#e78528');dot(u-1,z-1,3,2,'#fff389')}
   }
  }
 }
 function terrain(){
  c=landCtx;c.imageSmoothingEnabled=false;c.translate(left,top);
  dot(-left,-top,land.width,land.height,'#326643');
  for(let i=0;i<1200;i++){
   let x=pick(850)-139,y=pick(720)-115,r=21+pick(37);
   oval(x,y,r,r*.73,['#265544','#2f6749','#40784a','#528d4d','#508749','#578e48'][pick(6)])
  }
  glow(276,225,242,'#ccea577e');
  for(let i=0;i<5500;i++){
   let x=pick(698)-68,y=pick(540)-50,bright=rnd()>.65;
   dot(x,y,1+pick(4),1,bright?'#def56c45':'#113e392b');dot(x+3,y-1,2,1,bright?'#dcff8544':'#1143311f')
  }
  for(let y=-110;y<550;y+=24)for(let x=-150;x<740;x+=25){
   if(x>40&&x<520&&y>50&&y<440)continue;
   plant('gum',x+pick(16),y+pick(14),78+pick(60))
  }
  for(let i=0;i<730;i++){
   let x=pick(566),y=pick(454);
   if(x>59&&x<490&&y>90&&y<379&&rnd()<.88)continue;
   plant(['bush','fern','grass','grass','flowers'][pick(5)],x,y,5+pick(16))
  }
  const roads=[
   [[160,147],[185,181],[280,232],[376,176],[395,146]],
   [[280,122],[280,210],[280,268],[275,310],[280,380]],
   [[118,242],[195,247],[281,228],[379,242],[442,245]],
   [[135,144],[119,200],[117,261],[135,307],[153,355],[219,361],[275,339],[355,360],[395,356],[437,291],[443,239],[435,178],[402,136]],
   [[150,165],[214,157],[270,161],[335,154],[403,162]],
   [[371,352],[335,314],[275,236],[244,282],[233,297]]
  ];
  for(let [r,col] of [[14,'#709347'],[11,'#af8c4c'],[9,'#d49c52'],[6,'#e3b864']]){
   oval(279,233,47+r,27+r,col);for(let road of roads)path(road,r,col)
  }
  for(let i=0;i<5100;i++){
   let x=40+pick(460),y=73+pick(330);
   dot(x,y,pick(4)+1,1,pick(2)?'#ffeda74a':'#6a3c322a')
  }
  const creek=[[534,57],[462,85],[451,113],[498,183],[497,270],[464,340],[431,400],[375,421],[220,419],[162,446],[70,453]];
  for(let [r,col] of [[22,'#4f8349'],[18,'#784c43'],[16,'#d3aa73'],[14,'#77ddac'],[11,'#3eaeac'],[7,'#1b839d']])path(creek,r,col);
  for(let i=0;i<6;i++)stone(479+pick(14),218+i*11,6,4);
  for(let i=0;i<240;i++){
   let x=70+pick(411),y=77+pick(300);if(x>232&&x<327||y>196&&y<266||y<173)continue;
   plant(['flowers','fern','grass','bush'][pick(4)],x,y,pick(12)+5)
  }
  for(let [x,y,s] of [[214,106,96],[350,99,110],[384,84,120],[89,127,120],[180,245,61],[382,227,64],[157,290,48],[336,330,56],[73,340,106],[67,251,92],[266,68,121],[457,145,85],[494,350,111],[300,400,45],[215,399,51],[401,398,82]]){
   plant('gum',x,y,s);plant('bush',x+11,y+2,16);plant('flowers',x-9,y+3,14)
  }
  garden();
  if(profile.works?.includes(0)){
   for(let [x,y] of [[245,195],[312,255],[248,315]]){
    oval(x,y,10,3,'#1d293265');post(x,y-26,27);
    for(let i of [-1,1]){
     let q=y-20+i*4;
     plank(x-10,q,21,8,i>0?'#238687':'#963c3b');
     for(let n=0;n<4;n++)dot(x+i*(10+n),q+n,1,8-n*2,base);
     for(let n=-1;n<=1;n++)dot(x+5*i+n*4,q+3,2,2,cream)
    }
   }
  }
  if(profile.works?.includes(2)){
   for(let i=0;i<21;i++){
    const a=i*.31,x=280+51*cos(a),y=226+29*sin(a);
    plant('flowers',x,y,12+pick(10))
   }
  }
  for(let [x,y] of [[207,221],[347,219],[247,364],[307,364],[228,144],[330,144]]){
   oval(x+2,y,6,2,'#26413560');post(x,y-17,18);glowLamp(x,y-20)
  }
  for(let [x,y,a,b] of [[207,201,228,124],[330,124,347,199],[247,344,307,344]]){
   let lastx=x,lasty=y;
   for(let i=1;i<=8;i++){
    const nx=x+(a-x)*i/8,ny=y+(b-y)*i/8+sin(i*Math.PI/8)*14;
    line(lastx,lasty,nx,ny,dark);lastx=nx;lasty=ny;
    for(let f=0;f<=4;f++)dot(nx-2+f/2,ny+f,5-f,1,['#e44c32','#feca56','#4bdebf'][i%3])
   }
  }
  for(let [x,y] of berrySites)plant('bush',x,y,25);
  for(let [x,y] of [[282,285],[168,182],[300,376],[425,301],[194,293],[92,190],[203,244],[339,179],[415,245]]){
   for(let i=0;i<3;i++)oval(x+pick(10)-5,y+pick(8)-4,2+pick(2),1,'#ae723d')
  }
  oval(280,228,18,8,'#5c3834');
  for(let i=0;i<13;i++)stone(280+cos(i*.49)*17,226+sin(i*.49)*8,4,2);
  line(270,229,288,224,dark,4);line(270,228,288,223,oak,2);
  line(271,224,285,228,shade,4);line(271,223,285,227,timber,2);
  for(let i=0;i<profile.saved.length;i++){const x=243+22*i;plant('flowers',x,310,17);post(x,298,9);glowLamp(x,294)}
  for(let i=0;i<5;i++){plant('bush',48+i*117,432,25);plant('flowers',54+i*117,434,12)}
  if(terrace)makeTerrace()
 }
 const roofs=[
  ['#286442','#36a75c','#80d642','#cbf780'],['#913545','#d94d30','#f78734','#ffc568'],
  ['#533f71','#65589d','#9481e4','#e9afff'],['#a65623','#d78832','#ffc743','#fff691'],
  ['#365380','#4568b2','#4ca3d3','#99eaed'],['#205073','#147992','#35c5c6','#c6fcd6']
 ];
 function shop(id,x,y){
  const art=layer(144,148);c=art.getContext('2d');c.translate(72,132);
  const lv=profile.levels[id]||0,colors=roofs[id]||roofs[1];
  const r=(id===0?33:id===4?16:23)+2*lv,h=(id===4?48:id===2?38:25)+3*lv;
  oval(3,-2,r+11,8,'#11253277');oval(0,-3,r+3,5,'#281f3485');
  if(id===5){
   for(let i=0;i<18;i++){const a=.35*i;stone(cos(a)*30,-8+sin(a)*12,7,4)}
   oval(0,-10,27,10,'#186c87');oval(0,-11,24,8,'#43c4ca');oval(0,-11,16,4,'#42a9ba');
   for(let j=0;j<lv*2;j++)plant('flowers',-29+j*4,1,14);
   stone(0,-19,10,9);stone(0,-25,7,6);plant('fern',1,-31,14);
   for(let side of [-1,1]){plant('bush',side*32,-13,18);plant('flowers',side*31,-9,14)}
  }else if(id===6){
   for(let j of [-21,21])post(j,-38,38);
   for(let j=-3;j<=3;j++){
    let a=j*9-4,shade=j%2===0;
    for(let i=0;i<14;i++)dot(a,-49+i,10,2,shade?(i<9?'#ffedb8':'#e6b07b'):(i<9?'#ed5345':'#b82942'));
    oval(a+4,-35,4,4,shade?'#e5b07a':'#9d2240');oval(a+4,-36,4,3,shade?'#fff6b8':'#fb6750');
   }
   // Pip the possum peers out through the market stall.
   for(let dir of [-1,1]){oval(11*dir,-26,4,5,base);oval(11*dir,-26,3,3,'#d38174')}
   oval(0,-24,12,9,base);oval(0,-24,11,8,'#ae816b');oval(0,-22,9,6,cream);
   for(let dir of [-1,1]){dot(5*dir-1,-27,3,4,base);dot(5*dir-1,-27,1,1,'#fffef7')}
   dot(-2,-24,4,2,'#923649');dot(-1,-24,2,1,'#ffada8');dot(-1,-21,3,1,shade);
   plank(-23,-14,47,14);plank(-26,-15,53,5,oak);
   for(let i=0;i<3;i++){
    let a=-17+i*17;plank(a-7,-20,15,6);
    for(let j=0;j<(i===1?2:6);j++){let b=a-5+pick(11),z=i===1?-20:-21-pick(5);oval(b,z,2,2,['#f34340','#61d951',honey][i]);dot(b-1,z-2,2,1,cream)}
   }
  }else{
   if(!id){plant('gum',-12,-24,102);plant('gum',14,-29,90)}
   if(id===1){plank(9,-h-31,13,37,'#956153');for(let j=0;j<4;j++)dot(11,-h-26+5*j,10,2,shade);plank(7,-h-36,17,7,'#a57b72')}
   plank(-r,-h,2*r+1,h,'#cb7c45');
   for(let j=0;j<h-4;j+=5){dot(-r+2,-h+1+j,2*r-3,2,timber);dot(-r+2,-h+3+j,r*2-4,1,'#e8ac65')}
   for(let i=0;i<r;i+=5)dot(i,-h,5,h,'#5b2a3633');
   dot(-r,-h,2*r+1,7,'#412635c9');
   plank(-r,-4,2*r+1,6);
   for(let sign of [-1,1]){
    post(sign*(r-2),-h,h+1);
    if(id!==4&&id!==2){
     let xx=sign*(r-10);
     plank(xx-5,-18,11,12);dot(xx-4,-16,9,8,base);
     for(let j=0;j<2;j++)for(let k=0;k<2;k++)dot(xx-3+4*j,-15+k*4,3,3,lv||!id?honey:'#9fb1b2');
     if(lv||!id)glow(xx,-13,14,'#ffbe3470')
    }
   }
   if(id===4){
    for(let s of [-1,1]){line(s*13,-6,-s*13,-33,dark,3);line(s*13,-6,-s*13,-33,oak,1)}
    plank(-r-5,-h+9,2*r+11,7);
    for(let i=-r+5;i<=r-5;i+=6)dot(i,-h+2,4,6,lv?honey:base)
   }else{
    let wd=id===1?9:6;
    oval(0,-12,wd,8,dark);dot(-wd,-12,wd*2+1,13,dark);
    oval(0,-12,wd-2,6,shade);dot(-wd+2,-12,wd*2-3,12,shade);
    if(id===1){
     oval(0,-8,6,5,'#ef5320');oval(-2,-6,3,3,honey);glow(0,-7,12,'#ff5a19c0')
    }else{
     for(let j=-wd+3;j<wd-1;j+=3)dot(j,-15,1,14,timber);
     dot(2,-9,2,2,honey);plank(-9,0,19,4)
    }
   }
   let rr=r+6,hh=16+lv*3+(id===0?7:0);
   for(let i=0;i<=hh;i++){
    let hw=round((rr-4)*i/hh)+5,j=-h-hh+i;
    dot(-hw-1,j,hw*2+3,4,dark);dot(-hw,j,hw*2+1,2,colors[i%5===0?0:1]);
    dot(-hw,j,hw+5,2,colors[i%5===0?1:2]);dot(-hw,j,3,2,colors[3]);dot(hw-3,j,3,2,colors[0]);
    if(i%5===3)for(let z=-hw+4;z<hw-3;z+=6){dot(z,j,1,2,colors[z<0?1:0]);dot(z+1,j+1,3,1,colors[z<0?3:2])}
   }
   plank(-rr-4,-h+1,2*rr+9,5);
   if(id!==2){
    let p=-h-hh/2-1;
    oval(0,p,6,6,dark);oval(0,p,4,4,colors[3]);oval(0,p,3,3,shade);
    dot(-1,p-2,3,5,honey);dot(-2,p-1,5,3,honey);
   }
   if(lv>0||!id){post(1,-h-hh-14,16);dot(4,-h-hh-13,13,8,colors[1]);dot(4,-h-hh-13,12,2,colors[3]);dot(8,-h-hh-11,3,3,cream)}
   if(lv>1){glowLamp(-r,-h+9);glowLamp(r,-h+9)}
   if(id===0){for(let dir of [-1,1]){
     let x=dir*(r+6);post(x,-21,23);
     glowLamp(x,-24);plant('bush',dir*(r+8),-1,15)
    }}
   for(let j=0;j<lv;j++)plant('flowers',(j%2?-1:1)*(r+2+(j>>1)*5),3,10+pick(6))
  }
  if(id===3){
   for(let j=0;j<2;j++){let f=14+j*8;plank(f,-11,11,13);dot(f+1,-8,9,1,shade);dot(f+1,-3,9,1,shade);oval(f+5,-11,5,2,cream);oval(f+5,-11,4,1,honey)}
  }
  if(id!==6)plant('fern',-r-5,1,12);
  plant('flowers',r+2,1,12);
  return {id,x,y,art,lv,h,r}
 }
 function sail(x,y,a){
  for(let k=0;k<4;k++){
   const t=a+k*Math.PI/2;
   let dx=cos(t),dy=sin(t);
   line(x,y,x+dx*27,y+dy*27,shade,3);
   for(let j=8;j<=26;j++){
    let X=x+dx*j,Y=y+dy*j;
    line(X,Y,X-dy*7,Y+dx*7,j%5===0?timber:cream,2)
   }
  }
  oval(x,y,4,4,dark);oval(x,y,3,3,honey);dot(x-1,y-2,2,2,cream)
 }
 function drawShop(b,t){
  let {id,x,y,h,lv,art}=b;
  c.drawImage(art,x-72,y-132);
  if(id<5){
   const u=x+b.r-3,v=y-17;
   line(u-5,v-8,u+3,v-8,dark,2);line(u,v-8,u,v-4,timber);
   oval(u,v,4,5,base);oval(u,v,3,4,'#f49a37');dot(u-1,v-2,2,4,cream);
   dot(u-3,v+4,7,2,shade);
   if(profile.settings.quality)daylight.pool(c,u,v,25+2*sin(4*t+id),'#ffba5560');
   for(let k=0;k<4;k++){
    const f=x-b.r+4+k*5;
    dot(f,y-9+sin(t+id+k),3,3,k%2?honey:mint);
    line(f,y-9,f+1,y-7,green)
   }
  }
  if(id===2)sail(x,y-h-4,t*(.35+.22*lv));
  if(id===1)for(let i=0;i<5;i++){
   let z=(t*12+i*5)%25;c.save();c.globalAlpha=1-z/25;
   oval(x+15+z*.4+sin(t*2+i)*3,y-h-36-z,2+z*.17,2+z*.15,'#efd6a2a0');c.restore()
  }
  if(id===5){
   for(let j=-lv;j<=lv;j++)for(let k=0;k<9;k++){
    let f=(k+t*11)%9/9;dot(x+j*2+j*f*6,y-24+f*16-7*sin(Math.PI*f),3,2,k%3?'#85edeb':'#fffcee')
   }
   for(let i=0;i<7;i++)dot(x-22+(i*7+3*t)%42,y-7-4*(i%3),3+sin(t+i)*2,1,'#d3fffb')
  }
  if(id<6)for(let j=0;j<buildings[id][3].length;j++){
   let x1=x+(j-(buildings[id][3].length-1)/2)*6;oval(x1,y+8,2,2,base);oval(x1,y+8,1,1,j<lv?honey:'#99888a')
  }
 }
 function flame(t){
  for(let i=0;i<7;i++){
   let x=280+sin(i*4)*7,y=224-(t*10+i*4)%18;
   oval(x+sin(i+t)*2,y,2,3,y<214?'#ff8931':'#f04c21')
  }
  oval(280,221,4,6+2*sin(t*11),honey);oval(279,224,3,3,cream);
  glow(280,218,26+3*sin(t*7),'#ff8c1ddf');
  for(let i=0;i<9;i++)dot(280+sin(t+i*4)*7,217-(t*18+i*9)%28,1,2,honey)
 }
 function pet(i,x,y,t){
  let col=pals[i][3],flap=round(3*sin(t*12));
  oval(x,y,6,2,'#0a282a78');y-=6+(i===2?0:7)+round(2*sin(t*4));
  if(i===3){glow(x,y,18,'#feffa999');oval(x,y,3,3,honey);dot(x-1,y-1,3,3,cream);return}
  if(i===2){line(x-2,y+1,x-10,y+1,dark,2);line(x-10,y+1,x-10,y-4,shade,2)}
  for(let z of [-1,1]){
   if(i!==2){line(x+z*3,y,x+z*8,y+flap,i?'#22669c':shade,3);dot(x+z*8,y+flap,2,1,col)}
   if(i!==1)oval(x+z*4,y-4,2,2,dark)
  }
  oval(x,y,5,4,base);oval(x,y,4,3,i===1?'#478ed3':i===0?'#ba987a':'#bd7862');oval(x,y+1,3,2,cream);
  dot(x-3,y-1,2,2,base);dot(x+2,y-1,2,2,base);dot(x,y+1,1,1,shade)
 }
 terrain();
 const lots=homes.concat([market]).map(([x,y],id)=>shop(id,x,y));
 const blocks=lots.map(({x,y,r,id})=>[x-r-4,y-(id===5?18:12),x+r+4,y+5]).concat([[263,217,297,237],[193,309,229,343]]);
 if(terrace){
  blocks.push([0,376,265,440],[295,376,555,440],[0,440,198,490],[362,440,555,490]);
  if(shown(2))blocks.push([201,441,247,462]);
  if(shown(3))blocks.push([324,441,361,461])
 }
 const blocked=(x,y)=>blocks.some(([a,b,d,e])=>x>=a&&x<=d&&y>=b&&y<=e);
 if(player.y>extent[3]||blocked(player.x,player.y)){player.x=280;player.y=265}
 // Cardinal routes around the building foundations. Remove redundant bends on open ground.
 function clear(x,y,u,v){
  const n=Math.ceil(Math.hypot(u-x,v-y)/2);
  for(let i=1;i<=n;i++)if(blocked(x+(u-x)*i/n,y+(v-y)*i/n))return false;
  return true
 }
 function route(x,y){
  if(clear(player.x,player.y,x,y))return [{x,y}];
  const width=81,size=width*(terrace?78:56),prev=new Int32Array(size),q=new Int32Array(size);
  let start=round((player.x-80)/5)+round((player.y-100)/5)*width,dist=Infinity,end=start;
  const X=i=>80+i%width*5,Y=i=>100+Math.floor(i/width)*5;
  for(let i=0;i<size;i++){
   let d=(X(i)-player.x)**2+(Y(i)-player.y)**2;
   if(d<dist&&clear(player.x,player.y,X(i),Y(i))){start=i;dist=d}
  }
  q[0]=start;prev.fill(-2);prev[start]=-1;dist=Infinity;
  for(let k=0,n=1;k<n;k++){
   let i=q[k],d=(X(i)-x)**2+(Y(i)-y)**2;
   if(d<dist){end=i;dist=d}
   if(d<10)break;
   for(let j of [i+1,i-1,i+width,i-width]){
    if(j<0||j>=size||prev[j]!==-2||Math.abs(X(j)-X(i))>5||blocked(X(j),Y(j)))continue;
    q[n++]=j;prev[j]=i
   }
  }
  let path=[];
  for(let j=end;j>=0;j=prev[j])path.push({x:X(j),y:Y(j)});
  path.reverse();if(clear(X(end),Y(end),x,y))path.push({x,y});
  let anchor=player,route=[];
  for(let j=0;j<path.length;j++){
   let i=path.length-1;while(i>j&&!clear(anchor.x,anchor.y,path[i].x,path[i].y))i--;
   anchor=path[i];route.push(anchor);j=i
  }
  return route
 }
 const actors=[],playerSprite={x:player.x,y:player.y,draw:()=>drawHero(v.lead,player.x,player.y,walk,player.dir)};
 const otherPositions=[[334,199],[236,202],[328,244],[220,263],[178,250],[408,196],[128,276],[399,305],[333,173],[307,323]];
 for(let id of profile.unlocked)if(id!==v.lead){
  let [x,y]=otherPositions[id];actors.push({id,x,y,ox:x,oy:y})
 }
 for(let id of profile.saved){let x=197+54*id;actors.push({id,x,y:298,ox:x,oy:298,pet:true})}
 function drawHero(id,x,y,moving,d){
  let size=[26,31,25,24,25,23,24,25,32,26][id];
  oval(x,y,13,4,'#17323377');
  if(id===v.lead){oval(x,y,17,5,'#fffb7275');oval(x,y,13,4,'#57362699')}
  if(typeof formSprite==='function')formSprite(c,id,-1,round(x),round(y),size,time+id,moving,d,{swing:0,dash:0,rage:0,dead:0,low:false,skin:costumes[id]});
  else sprite(c,heroes[id].id,x,y,size,time+id,moving,d);
  if(id===v.lead&&rank){legacyCrown(c,x,y-size-5,rank);return}
  if(id===v.lead){let yy=y-size-11+sin(time*4)*2;
   for(let j=0;j<6;j++)dot(x-5+j,yy+j,11-2*j,1,dark);
   for(let j=0;j<4;j++)dot(x-3+j,yy+j,7-2*j,1,j?cream:honey)
  }
 }
 function sign(x,y,txt){
  c.save();c.font='bold 11px Nunito, sans-serif';c.textAlign='center';let hw=Math.ceil(c.measureText(txt).width/2)+4;
  dot(x-hw,y-11,hw*2,15,base);dot(x-hw+1,y-10,hw*2-2,13,'#422c42');
  c.fillStyle='#ffe49a';c.fillText(txt,round(x),round(y));c.restore()
 }
 function plum(x,y,t){
  for(let j=0;j<3;j++){
   let a=x+(j-1)*5,b=y-13-(j%2)*6;
   oval(a,b,3,4,dark);oval(a,b,2,3,'#d53366');dot(a-1,b-2,2,2,'#ffc7b6')
  }
  let b=y-30+round(sin(t*3)*2);
  glow(x,b,14,'#fdf1598a');dot(x-1,b-5,3,11,honey);dot(x-5,b-1,11,3,honey);
  dot(x,b-4,1,9,cream);dot(x-4,b,9,1,cream)
 }
 function fit(){
  const rect=canvas.getBoundingClientRect();
  const scale=Math.max(rect.width/780,rect.height/624,Math.min(rect.width/286,rect.height/438,3.42));
  w=canvas.width=round(rect.width/scale);h=canvas.height=round(rect.height/scale);
  screen.imageSmoothingEnabled=false;
 }
 function render(){
  c=screen;
  camX=round(clamp(player.x-w*.5,Math.min(17,280-w*.5),Math.max(543-w,280-w*.5)));
  camY=round(clamp(player.y-h*.54,Math.min(1,216-h*.5),Math.max((terrace?Math.max(549,485+h*.38):431)-h,216-h*.5)));
  c.save();c.translate(-camX,-camY);
  c.drawImage(land,-left,-top);
  for(let j=0;j<7;j++){let a=20+77*j+6*sin(j+time*.47);glow(a,81+sin(j*4)*65,90,'#ffed9236')}
  glow(280,220,115,'#ffc96427');
  for(let i=0;i<14;i++)dot(491+sin(i*8+time*.6)*8,178+i*7,5+sin(i+time)*3,1,'#ceffec9d');
  if(profile.works?.includes(1)){
   for(let i of [-1,1]){
    const x=373+38*i;post(x,310,38);
    for(let k=0;k<11;k++){
     const a=x-18+k*3;
     dot(a,303,4,7,k%2?'#fc4e4a':'#ffe5a3')
    }
    glowLamp(x,321);glow(x,321,26,'#ffae4194')
   }
  }
  if(profile.works?.includes(2))for(let i=0;i<18;i++){
   const t=i*2.4+time*.45,x=280+52*cos(t),y=206+27*sin(t)+6*cos(time*2+i);
   if(profile.settings.quality)glow(x,y,10,'#83ff96be');
   dot(x-2,y,5,1,'#81ffd9');dot(x,y-2,1,5,'#fbff84');dot(x,y,1,1,'#ffffff')
  }
  if(profile.settings.quality){
   daylight.pool(c,camp[0],camp[1],63+3*sin(time*4),'#ffab4b53');
   for(let j=0;j<3;j++){
    const a=.63*time+j*3.8,x=466+12*cos(a),y=262+7*j-6*Math.max(0,sin(a*6));
    oval(x,y,4,3,'#1e3146');oval(x-2,y-3,3,3,'#388ec2');
    dot(x-3,y-4,1,1,cream);line(x+2,y,x+8,y-6+sin(a*3),'#14233e',2)
   }
  }
  flame(time);
  if(terrace){
   for(let j=0;j<9;j++){
    const x=201+j*19+sin(time+j)*5,y=515+cos(time*.55+4*j)*9;
    dot(x,y,5,1,'#bcfff6b2')
   }
   for(const id of history.friends){
    const x=219+id*59+sin(time+id)*7,y=474+cos(time+id)*2;
    oval(x,y,9,3,'#15313870');
    legacyAnimal(c,id,x,y,20,time,cos(time+id))
   }
  }
  if(player.y>306)sign(280,terrace?373:384,terrace?player.y>415?'Campfire':'Creek terrace':'Build terrace')
  for(let [i,p] of berrySites.entries())if(!v.plums.includes(i))plum(p[0],p[1],time);
  sign(market[0],market[1]-56,'Market');
  if(target){
   oval(target.x,target.y,7,3,'#fff1a170');oval(target.x,target.y,3,1,cream)
  }
  const layers=[playerSprite];playerSprite.y=player.y;
  for(let b of lots)layers.push({y:b.y,draw:()=>{
   c.save();
   if(Math.abs(player.x-b.x)<b.r+10&&player.y<b.y&&player.y>b.y-b.h-40)c.globalAlpha=.48;
   drawShop(b,time);c.restore()
  }});
  for(let a of actors){
   const phase=time*.79+a.id*2;
   a.x=a.ox+Math.sin(phase)*(a.pet?6:15);a.y=a.oy+cos(phase*2)*5;
   layers.push({y:a.y,draw:()=>a.pet?pet(a.id,a.x,a.y,time):drawHero(a.id,a.x,a.y,Math.abs(cos(phase))>.34,cos(phase)>0?1:-1)})
  }
  layers.sort((a,b)=>a.y-b.y);for(let obj of layers)obj.draw();
  const near=lots.find(b=>b.id<6&&Math.hypot(player.x-b.x,player.y-b.y)<54);
  if(near)sign(near.x,near.y-near.h-15,buildings[near.id][0]);
  for(let j=0;j<37;j++){
   let x=29+(j*141)%496+sin(time*.55+j)*16,y=70+(j*183)%307+sin(time*.86+j*7)*13;
   if(sin(j+time*2)>.1){dot(x,y,2,1,'#fdf978');if(j%3===0)glow(x,y,7,'#fff77c83')}
  }
  c.restore();
 }
 function update(){
  $v('Funds').innerHTML=relic('seed')+profile.seeds;
  const ready=v.plums.length===3;
  $v('Trail').innerHTML=relic(ready?'seed':'star')+(ready?'Market':'Plums '+v.plums.length+'/3');
  $v('Tip').textContent=player.y>415?'Tap the tent to decorate your terrace.':ready?(v.regrow?'Earn '+Math.max(0,v.regrow-profile.kills)+' more defeats to grow plums.':'Take your plums to the market.'):'Tap to walk. Visit friends or find glowing plums.';
  $v('Trail').setAttribute('aria-label',ready?'Visit the market':'Walk to a ripe plum bush, '+v.plums.length+' of 3 picked')
 }
 function store(){
  v.x=round(player.x);v.y=round(player.y);save()
 }
 function cancelTalk(){talk.hidden=true;talk.innerHTML='';dock.hidden=false;keys={};update()}
 function say(who,line,choices=[]){
  keys={};target=null;walk=false;dock.hidden=true;talk.hidden=false;
  talk.innerHTML='<strong></strong><p></p><div></div>';
  talk.querySelector('strong').textContent=who;talk.querySelector('p').textContent=line;
  for(let [title,action,disabled] of [...choices,['Close',cancelTalk]]){
   const btn=document.createElement('button');btn.className='minor';btn.disabled=!!disabled;btn.textContent=title;btn.onclick=()=>{cue('tap');action()};talk.lastChild.appendChild(btn)
  }
  talk.scrollTop=0;
 }
 function leave(tab){
  if(shut)return;
  shut=true;store();cancelAnimationFrame(frame);window.removeEventListener('resize',fit);window.removeEventListener('blur',blur);window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);
  section.remove();back=null;
  if(tab==='terrace')showLegacy(openVillage,2);else if(tab==='friends')showLegacy(openVillage,1);else if(tab==='return')openVillage();else if(typeof tab==='number')sanctuary(tab,openVillage);else home()
 }
 function escapeVillage(){if(!talk.hidden)cancelTalk();else leave()}
 function pickPlum(i){
  if(v.plums.includes(i))return;
  v.plums.push(i);store();cue('seed');update();
  notify(v.plums.length===3?'Three plums! Visit the market.':'Kakadu plum picked · '+v.plums.length+'/3')
 }
 function trade(){
  const available=buildings.map((b,i)=>({i,cost:b[3][profile.levels[i]]})).filter(b=>b.cost).sort((a,b)=>a.cost-b.cost);
  const deal=available[0],price=deal?Math.floor(deal.cost*.6):0;
  function exchange(upgrade){
   if(v.regrow||v.plums.length!==3||upgrade&&(!deal||profile.seeds<price))return;
   v.trades=(v.trades||0)+1;v.regrow=profile.kills+20;
   if(upgrade){profile.levels[deal.i]++;profile.seeds-=price}
   else profile.seeds+=10;
   cue('clear');store();leave('return');notify(upgrade?buildings[deal.i][0]+' upgraded!':'Gained 10 seeds!')
  }
  if(v.regrow)return say('Pip’s market','Your plum trees need a rest. Defeat '+(v.regrow-profile.kills)+' more enemies and bank your run to grow a new crop.');
  if(v.plums.length<3)return say('Pip’s market','Bring me three Kakadu plums. I’ll give you ten seeds or a deal on your next upgrade.',[['Find plums',()=>{cancelTalk();trail()}]]);
  const choices=[['Take 10 seeds',()=>exchange(false)]];
  if(deal)choices.push([buildings[deal.i][0]+' · '+price+' seeds',()=>exchange(true),profile.seeds<price]);
  say('Pip’s market','Trade your three plums for seeds'+(deal?' or upgrade '+buildings[deal.i][0]+' for '+price+' seeds instead of '+deal.cost:'')+'.',choices)
 }
 function visit(a){
  let {type,id}=a;
  if(type==='shop'){
   if(id===6)return trade();
   const [name,icon,desc,prices]=buildings[id],lv=profile.levels[id];
   say(name+' · '+lv+'/'+prices.length,desc+' '+(lv===prices.length?'Fully restored!':'Next upgrade costs '+prices[lv]+' seeds.'),[['Upgrades',()=>leave(0)]])
  }
  if(type==='friend'){
   if(a.pet)return say(pals[id][0],['Can you see me gliding through the branches? I’ll send a spark after your foes.','A cold gust can slow a whole crowd. I’ll watch your back.','I found some nectar. Stay close and I’ll patch you up next time.','I followed your light all the way home.'][id],[['Rescues',()=>leave(2)]]);
   const words=['I’ve tucked some seeds away. Visit Heartwood to build up your strength.','Want to race down the track? My boomerang hits on the way back too.','See that windmill? A better one helps recharge your special faster.','My favourite spot is the little spring. The water is finally clear.','Look at our garden grow. The more guardians we recruit, the more sprouts you’ll see.','I’ve reinforced the forge with a few spare quills.','The watchtower lets us spot better gifts on the trail.','The market loves ripe Kakadu plums. Watch for sparkling bushes.','I’ve been running drills by the creek. Try dodging across a charge.','Some paths hide beneath the grass. Move as the wind does, and blink through the shadows.'];
   return say(heroes[id].name,words[id],[['Walk as '+heroes[id].name,()=>{v.lead=id;leave('return')}],['Recruit',()=>leave(1)]])
  }
  if(type==='camp')say('Campfire',profile.unlocked.length+' guardians and '+profile.saved.length+' rescued friends call this place home. Find a golden cage in wave two of each region.',[['Recruit',()=>leave(1)],['Rescues',()=>leave(2)],['Projects',()=>leave(3)]]);
  if(type==='market')trade()
 }
 function go(x,y,task){
  const path=route(clamp(x,extent[0],extent[1]),clamp(y,extent[2],extent[3]));
  target={...path.shift(),path,task}
 }
 function terraceTrail(){
  if(!terrace||player.y>415)return leave('terrace');
  go(280,467)
 }
 function trail(){
  if(v.plums.length===3)go(market[0],market[1]+16,{type:'market'});
  else{let list=berrySites.filter((_,i)=>!v.plums.includes(i));list.sort((a,b)=>Math.hypot(player.x-a[0],player.y-a[1])-Math.hypot(player.x-b[0],player.y-b[1]));go(...list[0])}
 }
 function click(x,y){
  if(!talk.hidden)return cancelTalk();
  if(player.y>306&&Math.abs(x-280)<45&&Math.abs(y-(terrace?373:384)+3)<12)return player.y>415?go(280,260):terraceTrail();
  if(terrace&&y>455&&y<481&&history.friends.some(id=>Math.abs(x-(219+id*59))<20))return leave('friends')
  for(let [i,[u,z]] of berrySites.entries())if(!v.plums.includes(i)&&Math.hypot(x-u,y-z+15)<24)return go(u,z);
  if(Math.hypot(x-280,y-219)<19)return go(280,251,{type:'camp'});
  for(let a of actors)if(Math.hypot(a.x-x,a.y-y-11)<17)return go(a.x,a.y+15,{type:'friend',id:a.id,pet:a.pet});
  for(let b of lots)if(Math.abs(b.x-x)<b.r+6&&y>=b.y-b.h-26-(b.id===6?16:0)&&y<=b.y+7)return go(b.x,b.y+18,{type:'shop',id:b.id});
  go(x,y)
 }
 canvas.onpointerdown=e=>{
  e.preventDefault();unlockAudio();
  let r=canvas.getBoundingClientRect();click(camX+(e.clientX-r.left)*w/r.width,camY+(e.clientY-r.top)*h/r.height)
 };
 function blur(){keys={};target=null;walk=false}
 function keydown(e){
  if(page!=='village'||!talk.hidden||e.altKey||e.ctrlKey||e.metaKey)return;
  if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyW','KeyA','KeyS','KeyD'].includes(e.code)){
   e.preventDefault();keys[e.code]=1;target=null
  }
  if(e.code==='KeyE'&&!e.repeat){
   const nearest=[...actors,...lots,{x:280,y:229}].sort((a,b)=>dist(player,a)-dist(player,b))[0];
   if(nearest&&dist(nearest,player)<50)click(nearest.x,nearest.y-11);else notify('Move closer to a building or friend.')
  }
 }
 function keyup(e){delete keys[e.code]}
 function loop(now){
  if(page!=='village'||shut)return;
  frame=requestAnimationFrame(loop);if(last&&now-last<30)return;
  let dt=last?Math.min(.08,(now-last)/1000):0;last=now;time+=dt;
  let dx=(keys.KeyD||keys.ArrowRight||0)-(keys.KeyA||keys.ArrowLeft||0),dy=(keys.KeyS||keys.ArrowDown||0)-(keys.KeyW||keys.ArrowUp||0);
  if(target){dx=target.x-player.x;dy=target.y-player.y}
  let d=Math.hypot(dx,dy),step=target?Math.min(d,speed*dt):speed*dt;
  walk=d>.1;if(walk){
   if(Math.abs(dx)>.06)player.dir=Math.sign(dx);
   let xx=clamp(player.x+dx*step/d,extent[0],extent[1]),yy=clamp(player.y+dy*step/d,extent[2],extent[3]);
   if(target||!blocked(xx,yy)){player.x=xx;player.y=yy}
   else if(!blocked(xx,player.y))player.x=xx;
   else if(!blocked(player.x,yy))player.y=yy;
   berrySites.forEach(([x,y],i)=>{if(Math.hypot(player.x-x,player.y-y)<13)pickPlum(i)})
  }
  if(target&&d<step+.5){
   player.x=target.x;player.y=target.y;
   if(target.path.length)Object.assign(target,target.path.shift());
   else{let task=target.task;target=null;walk=false;if(task)visit(task)}
  }
  if((player.y>415)!==atCreek){atCreek=player.y>415;update()}
  render()
 }
 let atCreek=player.y>415;
 $v('Terrace').onclick=terraceTrail;$v('Back').onclick=()=>leave();$v('Buildings').onclick=()=>leave(0);$v('Trail').onclick=trail;
 window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);window.addEventListener('resize',fit);
 update();fit();render();frame=requestAnimationFrame(loop)
}
