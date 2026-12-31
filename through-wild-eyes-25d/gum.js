// Eucalyptus studies. Paint the high detail once and move the stems as units.
// Local coordinates are 400 units to the perch, 160 per spray and 100 per fruit.
const plates = new Map();
function stamp(c, name, bounds, paint) {
  const [x,y,w,h] = bounds;
  let img = plates.get(name);
  if (!img) {
    img = document.createElement('canvas');
    img.width=w*2;
    img.height=h*2;
    const b = img.getContext('2d');
    b.scale(2,2);
    b.translate(-x,-y);
    b.lineCap=b.lineJoin='round';
    paint(b);
    plates.set(name,img);
  }
  c.drawImage(img,x,y,w,h);
}
function brush(seed) {
  return () => ((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}
function line(c,d,col,width=1) {
  c.strokeStyle=col;
  c.lineWidth=width;
  c.stroke(new Path2D(d));
}
function path(c,d,col,edge,width=1) {
  c.fillStyle=col;
  const p=new Path2D(d);
  c.fill(p);
  if(edge){ c.strokeStyle=edge;c.lineWidth=width;c.stroke(p); }
}
function dot(c,x,y,r,color,ry=r,angle=0) {
  c.fillStyle=color;
  c.beginPath();c.ellipse(x,y,r,ry,angle,0,Math.PI*2);c.fill();
}
function wash(c,x,y,w,h,...colors) {
  const g=c.createLinearGradient(x,y,w,h);
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
  return g;
}
const dayLeaves=[
  ['#203f3e','#435e46','#94a554','#eddc81'],
  ['#263e38','#516e54','#94a87b','#f5dfa3'],
  ['#234445','#3d665f','#85a181','#d2d99d'],
  ['#36493b','#7c853b','#c2b64f','#fff39a'],
  ['#183939','#385857','#688469','#d6c57b']
];
const nightLeaves=[
  ['#19283b','#24505e','#528184','#94bfae'],
  ['#1b2945','#394966','#698b9a','#f4b989'],
  ['#132639','#273e5c','#416f80','#9ec6c4'],
  ['#282c49','#5d515e','#9d775d','#ffc679'],
  ['#17263c','#283950','#476877','#a6b5ba']
];
function leaf(c,x,y,length,angle,flip,palette,rand) {
  c.save();
  c.translate(x,y);c.rotate(angle);
  c.scale((flip?-1:1)*length*(.008+rand()*.005),length*.01);
  const [dark,base,light,sun]=palette;
  const tip=4+rand()*12;
  // Hook at the tip and turn the blade over on its paler, sunlit side.
  const blade='M0 0 C-10 17 -13 34 -4 55 Q14 87 '+tip+' 100 C'+(tip+8)+' 66 8 52 12 33 Q13 11 0 0Z';
  path(c,blade,wash(c,0,0,9,97,light,base,dark,base),dark,1.3);
  path(c,'M0 0 Q-6 19 5 56 L'+tip+' 100 C'+(tip+8)+' 66 8 52 12 33 Q13 11 0 0Z',
    wash(c,6,7,14,94,sun,light,base,light));
  line(c,'M0 -5 Q-6 19 5 56 L'+tip+' 98',sun,1.05);
  line(c,'M1 1 Q12 10 11 34',sun,1.25);
  for(let i=0;i<8;i++){
    const yy=10+rand()*48;
    line(c,'M'+(-5+rand()*13)+' '+yy+' l3 -6',rand()<.5?'#fff6b632':'#233e3d24',1+rand()*1.8);
  }
  c.restore();
}
function twig(c,d,w,night) {
  line(c,d,night?'#151a2b':'#593a2b',w);
  line(c,d,night?'#956569':'#b07948',w*.57);
  line(c,d,night?'#db9480':'#f4ca80',w*.17);
}
function spray(c,night,shape) {
  const pal=night?nightLeaves:dayLeaves;
  const r=brush(951+shape*128);
  twig(c,'M-2 -6 Q-3 24 15 47 Q31 64 30 90',4.7,night);
  twig(c,'M-1 8 Q-8 30 -46 48 M9 37 Q24 36 51 52',3.2,night);
  twig(c,'M7 35 Q-18 47 -21 78 M20 56 Q34 63 62 64',2.4,night);
  const boughs=[[0,6,71,1.35,2],[-8,22,79,1.04,4],[31,82,68,-.15,1],[-21,73,78,.2,0],
    [46,50,69,-.83,4],[16,49,73,.25,2],[-41,45,67,.52,0],[61,64,48,-.44,1],
    [24,60,81,-.41,0],[-14,55,80,.5,1],[-4,20,62,-.04,2],[23,39,55,-.65,3],[8,33,55,-.2,0],
    [0,3,62,-.96,1]];
  for(const [x,y,s,a,k] of boughs) {
    if(shape && r()<.18)continue;
    leaf(c,x,y,s*(.83+r()*.24),a+(r()-.5)*.24,r()>.5,pal[k],r);
  }
}
function fan(c,x,y,size,angle,night,shape=0) {
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size/160,size/160);
  stamp(c,'spray'+shape+night,[-111,-10,222,174],b=>spray(b,night,shape));
  c.restore();
}
export function drawSpray(c,x,y,size,angle,night,time=0) {
  fan(c,x,y,size,angle+.038*Math.sin(time*1.8+angle*7),night,angle<0?1:0);
}

function wood(c,night) {
  const r=brush(42);
  const ink=night?'#151b2a':'#57392c';
  const [shade,rind,pink,warm,light,glint] = night ?
    ['#151f31','#35304a','#634357','#8e5d60','#cb8e7b','#ffd49a'] :
    ['#402e30','#7a4630','#9e6754','#cb9262','#f8c884','#fff1bf'];
  twig(c,'M-265 46 C-294 -18 -335 -101 -428 -107 M-289 -4 Q-286 -53 -250 -83',9,night);
  twig(c,'M-346 -75 Q-359 -121 -339 -144 M-341 -73 L-256 -93',4.5,night);
  twig(c,'M47 -6 Q78 -18 89 -64 M86 -52 Q107 -71 126 -71 M87 -53 L72 -75',5,night);
  twig(c,'M-198 32 Q-165 60 -133 59 M-167 49 Q-160 72 -146 80',4.5,night);
  const hull='M-426 14 C-376 -3 -327 18 -295 17 Q-274 17 -235 16 C-193 19 -144 5 -105 7 C-71 10 -38 -1 0 0 C47 0 100 -24 142 -30 L142 -24 Q113 -20 99 -11 C83 -6 55 7 38 8 Q9 12 1 19 Q-36 20 -50 25 L-116 36 C-167 44 -220 65 -268 65 S-367 78 -426 93Z';
  path(c,hull,wash(c,0,-17,19,75,glint,light,pink,rind,shade),ink,3);
  c.save();c.clip(new Path2D(hull));
  path(c,'M-430 43 Q-370 1 -218 25 L-107 12 Q-172 38 -257 35 Q-357 48 -430 80Z',warm);
  path(c,'M-430 74 Q-363 55 -346 57 L-312 33 L-320 49 Q-289 39 -232 44 Q-177 28 -118 30 L-19 5 Q0 8 -48 35 L-371 109Z',rind);
  path(c,'M-340 62 L-268 46 L-309 62 Q-215 44 -161 42 L-310 89Z',shade);
  path(c,'M-177 34 Q-135 29 -120 21 L-142 27 L-99 13 L-41 9 L-115 28Z',light);
  path(c,'M-430 37 Q-339 14 -296 29 L-260 30 L-278 28 L-218 24 L-233 5 L-435 5Z',light);
  // Torn flakes and the two colours of peeling gum bark.
  for(let i=0;i<460;i++) {
    const x=-420+r()*552, y=-32+r()*113;
    const w=3+r()*65, h=.5+r()*6;
    const slope=-.09-.13*Math.cos((x+107)*.016)+.1*(r()-.5);
    c.save();c.translate(x,y);c.rotate(slope);
    c.globalAlpha=.15+r()*.62;
    path(c,'M0 0 L'+w*.36+' '+(-h)+' Q'+w*.7+' '+(-h*.3)+' '+w+' 0 L'+w*.4+' '+h*.4+'Z',
      [ink,shade,rind,pink,warm,light,glint][Math.floor(r()*7)]);
    c.restore();
  }
  for(let i=0;i<320;i++) {
    const x=-420+r()*530,y=-22+r()*95;
    dot(c,x,y,r()*2.6,r()>.48?'#ffda9080':'#472d3966',.28+.76*r(),-.28);
  }
  c.restore();
  line(c,'M-394 11 Q-360 9 -298 20 L-237 19 M-216 19 Q-158 10 -117 9 M-106 9 C-56 10 -36 2 -1 2 Q54 -2 97 -17',glint,2.6);
  line(c,'M15 11 L44 2 L35 7 M60 -2 L113 -22 M-60 19 L-46 14 L-22 11 M-233 41 Q-201 40 -153 28',ink,1.6);
  path(c,'M-267 26 Q-288 -33 -345 -69 Q-324 -47 -292 15 Q-289 30 -305 37 C-290 32 -291 32 -282 33Z',
    wash(c,-308,0,-273,-13,rind,light,warm,rind),ink,1.4);
  for(const [x,y,s] of [[-331,34,12],[-95,18,6],[-201,30,9],[34,4,3]]){
    dot(c,x,y,s*1.5,pink,s*.62,-.19);dot(c,x,y,s,rind,s*.47,-.22);
    dot(c,x+1,y,s*.55,ink,s*.29,-.2);
    line(c,'M'+(x-s*1.3)+' '+y+' q'+s+' '+(-s)+' '+s*2.4+' '+(-s*.44),light,1.2);
  }
  const p=night?nightLeaves:dayLeaves;
  leaf(c,73,-74,42,-2.05,false,p[1],r);
  leaf(c,86,-59,51,-1.65,true,p[0],r);
  leaf(c,81,-57,34,-.58,true,p[3],r);
  leaf(c,-134,59,54,-1.21,false,p[4],r);
  leaf(c,-137,59,57,-.63,true,p[1],r);
  leaf(c,-146,79,57,-.36,false,p[2],r);
  dot(c,0,night?16:3,18,night?'#100e21aa':'#38202b55',3,-.09);
}

function nut(c,x,y,scale,angle) {
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
  const edge='#5c3522';
  path(c,'M-14 -9 C-14 3 -23 11 -4 24 C-1 28 5 27 7 23 C20 12 15 2 13 -10Z',
    wash(c,-15,0,17,6,'#844126','#f5b348','#ffe27f','#bd6524','#713324'),edge,2);
  line(c,'M-8 -3 Q-13 7 -3 18','#fff3a3',2);
  line(c,'M7 -4 Q13 12 3 22','#9d491f',1.5);
  dot(c,0,-10,16,edge,9);dot(c,0,-11,15,'#ffcd67',8);
  dot(c,0,-11,11,'#74311b',5.7);
  path(c,'M-12 -10 L-5 -17 L0 -11 L6 -18 L11 -10 L5 -7 L1 -12 L-3 -6Z','#ef9d38');
  line(c,'M-13 -12 Q-6 -22 7 -17 M-9 -6 L-4 -5','#ffefad',2.1);
  c.restore();
}
function bloom(c,x,y,scale,angle,r) {
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
  path(c,'M-10 -4 Q0 14 10 -4','#e98844','#7d332c',2);
  const colors=['#be3340','#e83b41','#ff6243','#ffaf65','#ffc78a'];
  for(let i=0;i<74;i++) {
    const a=(r()-.5)*2.9, len=11+r()*16, u=len*Math.sin(a),v=-len*Math.cos(a);
    const j=i<35?r()*2:i<64?1+r()*2:3+r()*2;
    line(c,'M'+u*.22+' 0 Q'+u*.6+' '+(v*.7)+' '+u+' '+v,colors[Math.floor(j)],i<37?2.2:1.1);
    dot(c,u,v,.5+r()*.95,i%4?'#ffd980':'#fff2c0');
  }
  c.restore();
}
function fruits(c,flower) {
  const r=brush(50);
  twig(c,'M-19 41 Q-10 9 11 -7 M-9 18 L-29 1 M-9 23 L22 11 M3 1 L10 -18',5,false);
  const leaves=[[-13,30,41,-1.9,1],[-6,22,46,-1.56,2],[-12,26,40,2.17,1],[0,5,43,-2.4,0],
    [-11,18,42,2.83,2],[0,0,42,2.42,3]];
  for(const [x,y,s,a,k] of leaves)leaf(c,x,y,s,a,r()<.5,dayLeaves[k],r);
  if(flower) {
    bloom(c,-15,5,.94,-.98,r);bloom(c,7,-12,1.25,.2,r);bloom(c,15,11,1.1,1.1,r);
  } else {
    nut(c,-18,-9,1.05,-.45);nut(c,8,-15,1.08,.25);nut(c,19,5,.97,.76);
  }
  leaf(c,-18,34,43,-1.53,false,dayLeaves[1],r);
}
function fruit(c,x,y,size,flower) {
  c.save();c.translate(x,y);c.scale(size/100,size/100);
  stamp(c,'fruit'+flower,[-52,-53,104,106],b=>fruits(b,flower));
  c.restore();
}
export function drawBranch(c,x,y,size,side,kind,night,time=0) {
  c.save();c.translate(x,y);c.scale(side*size/400,size/400);
  c.imageSmoothingQuality='medium';
  if(night)c.translate(0,-18);
  const sway=.036*Math.sin(time*1.63);
  fan(c,-343,-139,207,-.44+sway,night,1);
  fan(c,-213,28,132,.28-sway,night,1);
  stamp(c,'bark'+night,[-425,-151,572,302],b=>wood(b,night));
  fan(c,-344,-125,160,.47+sway,night);
  fan(c,-260,-90,120,-.28-sway,night);
  fan(c,-165,52,88,-.19+sway,night);
  fan(c,115,-66,65,-.6+sway,night,1);
  fan(c,122,-21,71,-.35-sway,night);
  if(kind==='flower'||kind==='seed')fruit(c,142,-89,66,kind==='flower');
  c.restore();
}
export function drawFood(c,x,y,size,kind,night,time=0) {
  const pulse=Math.sin(time*3);
  c.save();c.translate(x,y);c.scale(size/100,size/100);
  c.imageSmoothingQuality='medium';
  c.save();c.scale(1+pulse*.045,1+pulse*.045);
  stamp(c,'light'+night,[-84,-84,168,168],b=>{
    const g=b.createRadialGradient(0,0,10,0,0,84);
    g.addColorStop(0,'#fff9bd');
    g.addColorStop(.42,night?'#ffc362bd':'#ffe498cc');
    g.addColorStop(1,'#ffc55700');
    dot(b,0,0,84,g);
  });
  c.restore();
  fruit(c,0,0,100,kind==='flower');
  const p=1+pulse*.32;
  c.translate(-31,-34);c.scale(p,p);
  path(c,'M0 -13 Q1 -1 11 0 Q2 1 0 13 Q-1 1 -11 0 Q-1 -1 0 -13Z','#ffffed','#ffe089',1.2);
  c.restore();
}
