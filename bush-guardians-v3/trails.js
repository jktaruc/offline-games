'use strict';
// A trail belongs to a rendered run. It never consumes a game roll or enters a save.
const {drawTrail,trailSample}=(()=>{
 const history=new WeakMap();
 const styles={
  leaf:{ink:['#914330','#e77023','#ffb529','#ffea70','#fffac8'],art:[
   ['......1221','....123431','...1245421','..1234321.','.12343221.','.2343211..','.32211....','21........'],
   ['.....12.','....1341','...13431','..124321','.123421.','.23421..','.3211...','11......']
  ]},
  tide:{ink:['#115581','#0e98bd','#32dbe7','#8bfff5','#f5ffff'],art:[
   ['..34443..','.452..33.','35.....32','44......2','4.......2','3......23','23....24.','.2333442.','..12221..'],
   ['..343..','.45..3.','35....2','4.....3','3....23','.23344.','..122..']
  ]},
  star:{ink:['#b05435','#ff8e29','#ffcf41','#fffa89','#ffffff'],art:[
   ['....3....','....4....','...353...','..34543..','345555543','..34543..','...252...','....4....','....2....'],
   ['...3...','...4...','..353..','3455543','..353..','...4...','...2...']
  ]},
  wing:{ink:['#501f88','#863be0','#b471ff','#e6b3ff','#fff3ff'],art:[
   ['23..1.1..32','243..1..342','35531413553','23432423232','.232242232.','..1344431..','.342212243.','.232.1.232.','..1.....1..'],
   ['..3...3..','..43.34..','..54.45..','..32123..','...242...','..23432..','..42124..','..31.13..','....1....']
  ]}
 };
 function mark(c,s,frame,x,y,scale,flip){
  const rows=s.art[frame],w=rows[0].length,h=rows.length;
  // Cache the few tiny sprite variations, including mirrored leaves.
  const key='sprite'+frame+(flip?'L':'R');
  if(!s[key]){
   const img=document.createElement('canvas');
   img.width=w;img.height=h;
   const g=img.getContext('2d');
   rows.forEach((row,j)=>{
    for(let i=0;i<w;i++)if(row[i]!=='.'){
     g.fillStyle=s.ink[row[i]-1];g.fillRect(flip?w-1-i:i,j,1,1)
    }
   });
   s[key]=img
  }
  c.drawImage(s[key],Math.round(x-w*scale/2),Math.round(y-h*scale/2),w*scale,h*scale)
 }
 function speck(c,x,y,col,size=1){
  c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),size,size)
 }
 function particle(c,s,x,y,ux,uy,age,phase,q,size){
  let frame=0;
  if(s===styles.leaf){
   x+=Math.sin(age*6+phase)*4;y-=Math.sin(age*3)*4;
   frame=Math.sin(phase+age*8)>0?1:0
  }else if(s===styles.tide){
   x+=Math.sin(phase+age*5)*3;y-=age*14;
   frame=phase%3<1.5?1:0
  }else if(s===styles.star){
   frame=Math.sin(phase+age*8)>.3?1:0;
   for(let i=1;i<=(q?4:2);i++){
    const d=(i*2.3+2)*size;
    speck(c,x-ux*d,y-uy*d,s.ink[4-i],i===4?1:size)
   }
  }else{
   x+=Math.cos(phase+age*4)*4;y-=age*10+Math.sin(age*5+phase)*3;
   frame=Math.sin(phase+age*17)>0?1:0
  }
  mark(c,s,frame,x,y,size,s===styles.leaf&&Math.cos(phase)<0);
  if(q){
   speck(c,x+Math.sin(phase)*7*size,y+Math.cos(phase)*6*size,s.ink[3],size);
   if(q===2)speck(c,x+Math.cos(phase)*8*size,y+Math.sin(phase)*8*size,s.ink[2])
  }
 }
 function drawTrail(c,r,style,quality){
  const s=Object.prototype.hasOwnProperty.call(styles,style)&&styles[style];
  if(!s||r.phase!=='fight'){history.delete(r);return}
  const {x,y}=r.p,t=r.total,q=quality,spacing=q===0?21:q===1?15:12;
  let a=history.get(r);
  if(!a||a.wave!==r.wave||a.s!==s||a.q!==q||t<a.t||t-a.t>.25||Math.hypot(x-a.x,y-a.y)>120){
   history.set(r,{x,y,t,wave:r.wave,s,q,points:[],n:0,left:spacing/2});return
  }
  const dx=x-a.x,dy=y-a.y,d=Math.hypot(dx,dy),dt=t-a.t;
  // Distance sampling keeps the spacing consistent through dashes and frame drops.
  if(dt>0&&d>0){
   for(;a.left<=d;a.left+=spacing){
    const k=a.left/d;
    a.points.push({x:a.x+dx*k,y:a.y+dy*k,ux:dx/d,uy:dy/d,t:a.t+dt*k,phase:(++a.n*2.4)%6.28})
   }
   a.left-=d
  }
  a.x=x;a.y=y;a.t=t;
  const life=q===0?.53:.66,limit=q===0?4:q===1?7:10;
  while(a.points.length&&(a.points.length>limit||t-a.points[0].t>=life))a.points.shift();
  if(!a.points.length)return;
  c.save();c.imageSmoothingEnabled=false;
  const alpha=c.globalAlpha;
  for(const p of a.points){
   const age=(t-p.t)/life;
   c.globalAlpha=alpha*.84*Math.min(1,(1-age)*2.2);
   particle(c,s,p.x,p.y-1,p.ux,p.uy,age,p.phase,q,1)
  }
  c.restore()
 }
 function trailSample(canvas,style){
  const c=canvas.getContext('2d');
  c.save();c.imageSmoothingEnabled=false;c.scale(canvas.width/108,canvas.height/50);
  c.fillStyle='#08172e';c.fillRect(0,0,108,50);
  const s=Object.prototype.hasOwnProperty.call(styles,style)&&styles[style];
  if(s){
   // A compact swatch drawn with the same sprites as the live trail.
   const arc=x=>26+8*Math.sin(x*.065+2);
   for(let i=0;i<48;i++){
    const x=6+(i*37)%96;
    c.globalAlpha=.18+.10*(i%4);
    speck(c,x,arc(x)+(i*17%23)-11,s.ink[i%4])
   }
   for(let i=0;i<6;i++){
    const x=[11,23,36,52,71,93][i],y=arc(x);
    const angle=Math.atan(.52*Math.cos(x*.065+2));
    c.globalAlpha=.45+.11*i;
    particle(c,s,x,y,Math.cos(angle),Math.sin(angle),.12*(5-i),i*2.4,1,i>=3?2:1)
   }
  }
  c.restore()
 }
 return {drawTrail,trailSample}
})();
