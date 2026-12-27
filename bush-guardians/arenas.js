/* Bush Guardians · Four hand-themed battlegrounds.
   Each map has a 148 px bleed. Render the baked canvas at (-pad,-pad), followed
   by decor in world coordinates, then the actors. No props affect collisions. */
function makeArena(index,W,H,route,plate) {
  "use strict"; W=W||820;H=H||630;
  const pad=148,ww=W+pad*2,hh=H+pad*2,cx=W/2,cy=H/2,TAU=Math.PI*2;
  const {round,floor,ceil,abs,min,max,sin,cos,sqrt}=Math;
  const canvas=document.createElement('canvas'); canvas.width=ww; canvas.height=hh;
  const c=canvas.getContext('2d',{alpha:false});c.imageSmoothingEnabled=false;c.translate(pad,pad);
  let seed=(index+31)*299505753;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const R=(a,b)=>a+floor(random()*(b-a+1)), pick=list=>list[floor(random()*list.length)];
  const grove=index===0,sand=index===1,marsh=index===2,voidwood=index===3;
  const pal=[
    {ground:'132e37 163c3a 1b4842 22594b 286750 307355 417e55 528756 6c9458 88a85e',
     stone:'183f39 264f48 356354 477561 5f876b 749d78 99b77c',flower:'edac46 ffd679 fff9aa',spark:'#ffed82'},
    {ground:'512d40 68323a 7d3c3c 8e433b a34e3b b1593c bf6a44 c7784e d18a5c e6a166',
     stone:'5d3036 7f3e39 904837 a85b3c bd6a46 cf7b4a e9a75f',flower:'dc6747 f79d4a f3d58b',spark:'#ffe5ac'},
    {ground:'10253e 10344f 15475c 1b5566 20626f 257178 307d7f 3e8983 58998c 7ea690',
     stone:'15374c 20455a 275665 336b74 477e7f 62958e 95b291',flower:'e6709c f49cb8 fce0b7',spark:'#80ffda'},
    {ground:'121533 1b1c3e 202449 272851 2e2f5b 343863 403f6c 4a4a7b 545381 5e6092',
     stone:'151737 1d2042 282851 363360 464070 58528d 8676b3',flower:'a868d3 ce99ee f5d5f8',spark:'#baa4fb'}
  ][index];
  function palette(s){return s.split(' ').map(v=>'#'+v)}
  const G=palette(pal.ground),S=palette(pal.stone),F=palette(pal.flower);
  // Route sets use the region's terrain and collision rules. Bake scenery
  // once, behind actors and danger telegraphs, so low graphics keeps it too.
  const variants={
    cave:['13152e 171b37 1f2242 272948 303455 3a3e60 474a6e 505678 616587 787e9f','18182e 23263a 2a3651 34496b 435d77 608499 78bdc9'],
    rescue:['142633 183437 1b403c 204c41 225442 29644e 387957 448859 5c965b 6ea86f','142c39 193941 204a4c 306153 4f7969 71987a 9cb389'],
    hunt:['220f21 2d1629 331d30 402337 512839 62303f 713744 844149 97494c b45f55','2d1524 401b2d 542032 742f3a 97433c c05c40 f99f50']
  };
  const variant=variants[route];
  if(variant){G.splice(0,G.length,...palette(variant[0]));S.splice(0,S.length,...palette(variant[1]))}
  const water=palette(marsh?'0b2037 10304a 123c5e 164e70 195d79 257391 3298a5 50bec2 80e2cd a1ffff':'100d21 16122c 1a173a 251d4a 392365 542f88 7445aa 9658d1 bf98f1 f4d5ff');
  const props=[], lamps=[],ripples=[];
  const edge=(x,y)=>min(x-60,W-60-x,y-80,H-y-60);
  function rect(x,y,w,h,k){c.fillStyle=k;c.fillRect(round(x),round(y),round(w),round(h))}
  function stroke(x,y,X,Y,k,w=1){
    const n=max(1,ceil(max(abs(x-X),abs(y-Y))));c.fillStyle=k;
    for(let j=0;j<=n;j++)c.fillRect(round(x+(X-x)*j/n),round(y+(Y-y)*j/n),w,w)
  }
  function oval(x,y,rx,ry,k){
    c.fillStyle=k;rx=round(rx);ry=round(ry);
    for(let j=-ry;j<=ry;j++){
      let w=round(rx*sqrt(max(0,1-j*j/((ry+.35)*(ry+.35)))));
      c.fillRect(round(x)-w,round(y)+j,w*2+1,1)
    }
  }
  function poly(pts,k){
    let top=Infinity,bot=-Infinity;
    for(let j=1;j<pts.length;j+=2){top=min(top,pts[j]);bot=max(bot,pts[j])}
    c.fillStyle=k;
    for(let y=ceil(top);y<bot;y++){
      const xs=[];
      for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2){
        if((pts[j+1]>y)!==(pts[i+1]>y))xs.push(pts[i]+(y-pts[i+1])*(pts[j]-pts[i])/(pts[j+1]-pts[i+1]))
      }
      xs.sort((a,b)=>a-b);
      for(let i=0;i<xs.length-1;i+=2)c.fillRect(round(xs[i]),y,round(xs[i+1])-round(xs[i])+1,1)
    }
  }
  function glow(x,y,r,col,alpha=1){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
    c.save();c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
  }
  function floraAt(kind,x,y,h,id=R(0,89),night=marsh||voidwood){window.flora(c,kind,round(x),round(y),round(h),id,night)}
  // Quantised light and soil bands, sampled on a two-pixel grid. At the edge the
  // field gives way to a broken sandy bank, glowing pools or a darker forest.
  const cells=new Uint8Array(ceil(ww/2)*ceil(hh/2));
  function field(step){
    const n=ceil(ww/step)+2,m=ceil(hh/step)+2,b=new Float32Array(n*m);
    for(let i=0;i<b.length;i++)b[i]=random()-.5;
    return (x,y)=>{
      const i=floor(x/step),j=floor(y/step),p=i+j*n,u=x/step-i,v=y/step-j;
      return (b[p]*(1-u)+b[p+1]*u)*(1-v)+(b[p+n]*(1-u)+b[p+n+1]*u)*v
    }
  }
  function paintGround(){
    const a=field(87),b=field(24),d=field(8);
    const im=c.createImageData(ww,hh),raw=new Uint32Array(im.data.buffer);
    const packs=ar=>ar.map(s=>parseInt('ff'+s.slice(5,7)+s.slice(3,5)+s.slice(1,3),16));
    const stone=packs(G),lake=packs(water);
    for(let py=0;py<hh;py+=2){
      let y=py-pad,v=(y-cy)/(H*.45),sandY=sin(y*.042)*4;
      for(let px=0;px<ww;px+=2){
        const x=px-pad,u=(x-cx)/(W*.47),n=a(px,py),m=b(px,py),t=d(px,py),j=random()-.5;
        const e=edge(x,y),bank=e+49*n+19*m+8*t+3*j;
        let bright=5.55+3.35*n+2.25*m+1.35*t+.68*j-1.1*(u*u+v*v);
        if(sand)bright+=sin(y*.18+u*5+sandY+n*5)*.54;
        if(grove)bright+=.48*cos((x+y*.6)*.043);
        if(e<0)bright-=min(1.8,-bank*.034);
        let isWater=(marsh&&bank<-2)||(voidwood&&bank<-18&&n+.23*m<.17);
        if(isWater){
          const deep=marsh?0:16;
          bright=3.8+max(-2.3,(bank+deep)*.051)+1.67*m+.87*t+1.1*j;
          if(bank>-10-deep)bright+=2.9;
          if(bank>-5-deep)bright+=1
        }
        const tone=min(9,max(0,floor(bright))),col=(isWater?lake:stone)[tone],addr=py*ww+px;
        cells[(py>>1)*ceil(ww/2)+(px>>1)]=tone+(isWater?16:0);
        raw[addr]=raw[addr+1]=raw[addr+ww]=raw[addr+ww+1]=col
      }
    }
    c.putImageData(im,0,0);
  }
  function cell(x,y){return cells[((y+pad)>>1)*ceil(ww/2)+((x+pad)>>1)]||0}
  if(!plate){
  paintGround();
  // Local soil grit follows the light level of its underlying tile.
  for(let i=0;i<ww*hh/46;i++){
    let x=R(-pad,W+pad-1),y=R(-pad,H+pad-1),base=cell(x,y),wet=base>=16;
    let lum=base&15,inks=wet?water:G,light=inks[min(9,lum+R(1,2))],dark=inks[max(0,lum-1)];
    const w=wet?R(2,15):sand?R(1,8):R(1,4);
    rect(x,y,w,1,random()>.56?light:dark);
    if(wet){if(i%15===1)ripples.push([x,y]);continue}
    if(i%4===0){
      rect(x+3,y-2,2,1,light);
      if(!sand)rect(x+1,y-1,1,1,light)
    }
    if(i%10===0){
      rect(x-1,y+2,6,1,dark);rect(x,y,3,2,light);
      rect(x-3,y+1,1,1,light)
    }
  }
  if(sand){
    for(let i=0;i<158;i++){
      let x=R(-100,W+80),y=R(-100,H+80),w=R(20,90),t=random()*TAU;
      for(let j=0;j<w;j+=3){
        let q=y+sin(t+j*.056)*4;
        if(random()<.81)rect(x+j,q,3,1,'#fdb07343');
        if(j>w*.18&&j<w*.78)rect(x+j,q+3,3,1,'#712c363e')
      }
    }
  }
  }
  // Individual stones have a low sunlit ledge above a darker bevel.
  function slab(x,y,rx,ry,shade=3){
    x=round(x);y=round(y);rx=round(rx);ry=round(ry);
    let cut=R(2,4),l=x-rx,r=x+rx,t=y-ry,b=y+ry;
    const shape=[l+cut,t,r-3,t,r,t+2,r,b-1,r-cut,b,l+3,b,l,b-3,l,t+2];
    poly(shape.map((v,j)=>j%2?v+2:v),S[0]+'af');
    poly(shape,S[shade]);stroke(l+cut,t,r-3,t,S[shade+1]);
    stroke(l,t+2,l,b-3,S[shade+1]);rect(l+3,b-1,rx,1,S[shade-1]);
    rect(l+cut+2,t+2,R(1,rx),1,S[shade+1]);rect(r-4,y-1,2,1,S[shade-1])
  }
  if(!plate){
  for(let i=0;i<106;i++){
    const x=R(32,W-32),y=R(59,H-41);
    if((x-cx)**2+(y-cy)**2<168**2||cell(x,y)>=16)continue;
    if(random()>.5)slab(x,y,R(4,9),R(3,5),R(2,4));
    else{
      let dx=R(-8,8),dy=R(4,9);stroke(x,y,x+dx,y+dy,S[1]+'99');
      stroke(x+dx,y+dy,x+dx-7,y+dy+R(1,6),S[1]+'99');
    }
  }
  // The old seal consists of concentric rings of broken tesserae. Wear exposes
  }
  // the local earth beneath the stone, keeping its contrast below that of actors.
  function arcStone(ri,ro,a,b,yOffset,k){
    let pts=[];
    for(let j=0;j<=6;j++){let t=a+(b-a)*j/6;pts.push(cx+ro*cos(t),cy+yOffset+ro*.85*sin(t))}
    for(let j=6;j>=0;j--){let t=a+(b-a)*j/6;pts.push(cx+ri*cos(t),cy+yOffset+ri*.85*sin(t))}
    poly(pts,k)
  }
  function band(r,width,count,opacity,broken,rot=0){
    c.save();c.globalAlpha=opacity;
    for(let n=0;n<count;n++){
      const a=rot+n*TAU/count+.005,b=a+TAU/count-.016;
      if(broken&&random()<.23)continue;
      let hi=R(3,4),w=r+width+(broken?R(-2,1):0),l=r+(broken?R(-1,2):0);
      arcStone(l,w,a,b,2,S[0]);arcStone(l,w,a,b,0,S[hi+1]);
      arcStone(l+.8,w,a,b,1,S[hi]);
      for(let j=0;j<width*.5;j++){
        let q=a+random()*(b-a),d=R(ceil(l),floor(w));
        rect(cx+cos(q)*d,cy+sin(q)*d*.85,R(1,4),1,S[hi+R(-1,1)])
      }
    }
    c.restore()
  }
  if(!plate){
  band(177,9,52,.48,true,.15);
  band(147,4,32,.52,true);band(132,12,32,.71,true);
  band(72,4,20,.68,false);band(53,15,24,.74,false,TAU/48);
  for(let i=0;i<8;i++){
    let a=i*TAU/8,x=cx+cos(a)*139,y=cy+sin(a)*118;
    slab(x,y,11,9,3);
    const mark=voidwood?'#af8df0':sand?'#ffc37b':marsh?'#84dec2':'#b0c991';
    for(let [r,k] of [[7,S[1]],[5,S[5]],[4,S[2]],[2,mark]])
      poly([x-r,y,x,y-r*.85,x+r,y,x,y+r*.85],k);
    if(i%2===0)lamps.push([x,y,mark,1])
  }
  // Weathered centre mosaic. Each land carries a different emblem.
  }
  function emblem(){
    const light=S[5],med=S[4],shadow=S[1];
    for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
      if(Math.hypot(i*10,j*9)>46)continue;
      rect(cx+i*10-5,cy+j*8-4,9,7,pick([S[2],S[2],S[3]]))
    }
    const xy=pts=>pts.map((p,i)=>p+(i%2?cy:cx));
    const shape=(p,k)=>poly(xy(p),k);
    if(grove){
      shape([-26,17,-24,-3,-11,-15,8,-18,26,-24,24,-5,14,11,-2,17,-12,14],med);
      shape([-25,11,-21,-4,-12,-12,17,-19,1,-7,-14,0],light);
      stroke(cx-28,cy+23,cx+17,cy-15,shadow,3);
      for(let j=0;j<3;j++){
        let x=cx-12+j*9,y=cy+10-j*8;
        stroke(x,y,x+11,y-1,shadow,2);stroke(x,y,x-1,y-10,shadow,2)
      }
    }else if(sand){
      for(let i=0;i<12;i++){
        let a=TAU*i/12,k=i%2===0?38:31;
        shape([22*cos(a-.16),19*sin(a-.16),k*cos(a),k*.85*sin(a),22*cos(a+.16),19*sin(a+.16)],light)
      }
      oval(cx,cy,18,15,light);oval(cx,cy,14,12,med);oval(cx,cy,7,6,shadow);oval(cx,cy,5,4,light)
    }else if(marsh){
      for(let j=0;j<3;j++)for(let i=-15;i<15;i++){
        const x=cx+i*2,y=cy+j*11-11+sin(i*.3)*5;
        rect(x,y,2,5,med);rect(x,y,2,2,light)
      }
    }else{
      oval(cx-3,cy,29,24,light);oval(cx+8,cy-8,24,21,S[2]);
      shape([12,-19,16,-9,26,-5,16,-2,12,9,9,-2,-1,-5,9,-9],light)
    }
  }
  if(!plate){
  c.save();c.globalAlpha=.66;emblem();c.restore();
  // Weathered sun rays, tidal channels, and a constellation identify the seal
  // even on a near camera, where the outer forest is no longer visible.
  if(sand){
    for(let i=0;i<16;i++){
      const a=i*TAU/16,r=i%2?100:120;
      const ray=(b,d)=>[cx+cos(b)*d,cy+sin(b)*d*.85];
      poly([...ray(a-.094,79),...ray(a,r),...ray(a+.094,79)],'#6d282b5e');
      poly([...ray(a-.074,79),...ray(a,r-7),...ray(a,79)],'#f9aa5e79');
    }
  }else if(marsh){
    for(let n=0;n<3;n++)for(let j=0;j<520;j++){
      const t=j*TAU/520,r=87+n*10+5*cos(t*14);
      rect(cx+r*cos(t),cy+r*.85*sin(t),2,1,'#9bcfbe55')
    }
  }else if(voidwood){
    for(let i=0;i<12;i++){
      const t=TAU*i/12+.21,point=(u,r)=>[cx+cos(u)*r,cy+sin(u)*r*.85];
      const a=point(t,117),b=point(t+TAU/24,91),z=point(t+TAU/12,117);
      stroke(...a,...b,'#8675c75b');stroke(...b,...z,'#8675c75b');
      for(let [x,y] of [a,b]){
        const r=i%2?3:4;
        poly([x-r,y,x,y-r,x+r,y,x,y+r],S[1]);
        rect(x-1,y-1,2,2,'#bca6eaaf')
      }
    }
  }
  }
  // Eroded edges, grasses and fallen petals.
  function tuft(x,y,high=false){
    let colors=grove?['#214b3b','#427a46','#6c9c44','#abbd57']:marsh?['#103442','#1c645e','#459470','#77cc86']:sand?['#773e32','#a35730','#d38738','#f0b752']:['#222047','#3e386e','#61538a','#9679be'];
    let h=high?R(6,10):R(2,5);
    rect(x-4,y,8,1,colors[0]);
    for(let j=-2;j<=2;j++){
      let v=x+2*j+R(-1,1),w=y-R(2,h);
      stroke(x+j,y,v,w,colors[1]);stroke(x+j,y-1,v,w-1,colors[2]);
      if(j%2)rect(v,w-1,1,1,colors[3])
    }
  }
  function petals(x,y,blossom){
    if(blossom)tuft(x,y,true);
    let count=blossom?R(3,5):R(2,4);
    for(let i=0;i<count;i++){
      let X=x+R(-7,7),Y=y-R(0,blossom?8:3);
      rect(X,Y,3,2,F[0]);rect(X-1,Y,3,1,F[1]);rect(X,Y-1,1,1,F[2])
    }
  }
  if(!plate){
  for(let i=0;i<650;i++){
    let x=R(30,W-30),y=R(40,H-30),distance=Math.hypot(x-cx,(y-cy)/.85);
    if(cell(x,y)>=16||distance<52)continue;
    if(i%24===0)petals(x,y,false);
    else if(i%13===0)petals(x,y,true);
    else if(!sand||random()<.29)tuft(x,y)
  }
  for(let j=0;j<36;j++){
    let u=random()*TAU,r=pick([69,132,147,180]),x=cx+cos(u)*r,y=cy+sin(u)*r*.85;
    for(let i=0;i<R(3,7);i++)rect(x+R(-10,10),y+R(-5,4),R(2,8),R(1,3),pick(G.slice(3,7)));
    tuft(round(x),round(y),random()<.28);
  }
  }
  // Border architecture.
  function mesa(x,y,h) {
    const r=round(h*.52),z=y-h;
    oval(x+6,y-2,r+8,8,'#501c2d7b');
    poly([x-r-4,y-5,x-r,z+11,x-r+10,z,x+r-10,z,x+r-2,z+9,x+r+6,y-4,x+r-4,y,x-r+4,y],'#502438');
    const sandrock=['#6e2833','#813336','#963535','#b84b33','#d26435','#ed853e','#ffad52'];
    for(let u=x-r+1;u<=x+r-4;){
      let w=R(3,8),shade=R(1,3)+(u<x?1:0),base=y-R(3,8);
      rect(u,z+11,w,base-z-11,sandrock[shade]);
      rect(u,z+7,w,R(5,11),sandrock[shade+1]);
      rect(u,z+18,1,R(3,round(h*.5)),sandrock[shade-1]);
      rect(u,base-5,w,4,sandrock[shade-1]);
      if(w>=6)rect(u+2,z+13,1,R(4,14),sandrock[shade+2]);
      u+=w
    }
    for(let i=0;i<3;i++){
      let v=z+round(h*(.37+i*.21));
      rect(x-r,v,r*2,2,sandrock[i%2===0?1:2]);rect(x-r,v-1,r,1,'#cf583c')
    }
    poly([x-r+1,z+8,x-r+10,z,x+r-10,z,x+r-1,z+6,x+r-7,z+13,x-r+9,z+13],sandrock[5]);
    rect(x-r+9,z+11,2*r-16,2,sandrock[6]);stroke(x-r+1,z+8,x-r+10,z,sandrock[6],2);
    rect(x-r+9,z,2*r-18,2,sandrock[6]);
    for(let j=0;j<7;j++)rect(x+R(8-r,r-11),z+R(3,9),R(2,6),1,pick([sandrock[4],sandrock[6]]))
  }
  function cactus(x,y,h) {
    const pipe=(X,Y,w,r)=>{
      rect(X-w,Y-r,w*2+1,r,'#432934');rect(X-w+2,Y-r-2,w*2-3,r,'#3b5642');
      rect(X-w+1,Y-r+1,w*2-1,r-2,'#497748');rect(X-w+2,Y-r,2,r-3,'#a4ba50');
      rect(X+1,Y-r+3,1,r-4,'#305942');rect(X-1,Y-r-1,4,1,'#c7cf67');
      for(let i=0;i<r-4;i+=5)rect(X-w+R(1,4),Y-r+3+i,1,1,'#decb70')
    };
    oval(x+3,y,13,3,'#4b1f2e94');
    for(let dir of [-1,1]){
      let k=x+dir*10,t=y-round(h*random()*.26)-8;
      rect(min(x,k),t-6,11,7,'#432934');rect(min(x,k),t-5,11,5,'#508143');
      rect(min(x,k),t-4,11,1,'#acbb53');pipe(k,t,3,R(10,19))
    }
    pipe(x,y,5,h);rect(x-2,y-h-4,5,3,'#cb3d50');rect(x-1,y-h-6,3,3,'#ff8566');tuft(x+6,y,true)
  }
  function crystal(x,y,h){
    const violet=voidwood;
    const colors=violet?['#21193f','#6638a2','#ac5ae7','#fb97ff','#fee3ff']:['#102442','#117886','#3dbebb','#82eed1','#d2faff'];
    oval(x,y,round(h*.67),6,'#170f38a6');
    for(let [dx,hh,lean] of [[-h*.25,h*.6,-9],[h*.24,h*.72,7],[0,h,1]]){
      const l=x+dx,r=l+lean,a=y-hh,b=y-hh*.7,w=round(hh*.2);
      poly([l-4,y,l-w,b,r,a,l+w,b,l+5,y],colors[0]);
      poly([l-2,y-2,l-w+2,b,r,a+1,l+w-2,b,l+4,y-2],colors[1]);
      poly([l-w+2,b,r,a+1,l+1,b,l,y-4],colors[2]);
      poly([l-w+2,b,r,a+1,l+w-2,b,l-1,b+3],colors[3]);
      stroke(l-w+2,b,r,a+1,colors[4]);stroke(l-1,b+3,l,y-8,colors[3])
    }
    glow(x,y-h*.65,round(h*1.1),colors[2],.38);lamps.push([x,y-h+3,colors[4],1])
  }
  function pillar(x,y,h){
    let z=y-h;
    oval(x+5,y,21,6,'#0a092688');
    for(let j=0;j<h-10;j+=12){
      const w=j===0?14:10,X=x+R(-1,1),Y=y-j;
      rect(X-w,Y-12,w*2,13,S[0]);rect(X-w+1,Y-11,w*2-2,10,S[3]);
      rect(X-w+2,Y-10,3,7,S[4]);rect(X+w-6,Y-11,5,10,S[2]);
      rect(X-w+1,Y-11,w*2-6,2,S[5]);
      rect(X-w+4,Y-R(2,8),R(2,7),1,S[2]);
    }
    slab(x,z+4,14,5,4);
    if(voidwood)crystal(x,z+3,22);
    else{
      rect(x-5,z-14,11,19,'#342030');rect(x-4,z-12,9,14,'#b4401d');
      rect(x-3,z-11,7,11,'#ffaa32');rect(x-2,z-10,4,9,'#fff9bd');
      rect(x-7,z-14,15,3,'#562334');rect(x-5,z-16,11,2,'#6e4231');rect(x-1,z-18,3,2,'#e89845');
      glow(x,y-15,66,'#ff8a30',.24);glow(x,z-6,35,'#ffc63b',.46);
      lamps.push([x,z-6,'#fffbb0',2])
    }
    tuft(x-10,y+1,true);tuft(x+7,y+1,true)
  }
  function lily(x,y){
    let h=R(3,6);
    oval(x,y+1,h+3,h,'#0c3543');oval(x,y,h+3,h,'#267458');oval(x-1,y-1,h+2,h-1,'#459a6c');
    rect(x-3,y-h,5,1,'#87c576');
    poly([x,y,x+h+3,y-3,x+h+3,y],water[4]);
    if(random()<.4){
      oval(x,y-2,4,2,'#db547d');oval(x-1,y-4,2,2,'#ff90b9');
      rect(x+2,y-6,2,4,'#ffc8cd');rect(x,y-4,2,2,'#fff586')
    }
  }
  function palm(x,y,h){
    const z=y-h,X=x+R(-14,14);
    oval(x+4,y,17,4,'#08163480');
    stroke(x-3,y-8,X-3,z,'#152337',8);stroke(x-2,y-7,X-2,z,'#51504b',5);
    stroke(x-2,y-7,X-2,z,'#818564',2);
    for(let i=7;i<h;i+=6)rect(x-2+(X-x)*i/h,y-i,5,2,'#2b3641');
    for(let j=0;j<8;j++){
      const s=j%2?1:-1,w=R(18,37),k=R(3,17),rise=R(9,26);
      for(let i=0;i<w;i++){
        let t=i/w,u=X+s*i,v=z+t*(k-(1-t)*rise*3),n=round((1-t)*5+sin(t*3)*4);
        rect(u,v,1,n+3,'#103243');rect(u,v,1,n,'#18685c');
        rect(u,v,1,2,'#45b97c');
        if(i%5<3)stroke(u,v+2,u+s*2,v+n,'#398e61')
      }
    }
    oval(X,z+3,4,3,'#544435');rect(X-2,z+1,3,2,'#c78d52');floraAt('fern',x,y,24)
  }
  function add(type,x,y,h){props.push({type,x:round(x),y:round(y),h:round(h)})}
  // Winding broken causeways run from the clear playfield into the shallows.
  if(!plate){
  if(marsh){
    for(let i=0;i<550;i++){
      const x=R(-pad,W+pad),y=R(-pad,H+pad);
      if(cell(x,y)>=16&&edge(x,y)<-9)lily(x,y)
    }
    for(let i=0;i<7;i++){
      let dy=60-i*19;
      for(let d of [-1,1]){
        const x=round(cx+d*98+cos(i*.8)*19);
        slab(x,dy,16,8,4);slab(W-x,H-dy,15,8,3)
      }
      for(let d of [-1,1]){
        const y=round(cy+d*93+sin(i*.7)*18);
        slab(dy,y,12,8,4);slab(W-dy,H-y,11,8,3)
      }
    }
    const remembered=seed;
    for(let i=0;i<16;i++){
      const t=TAU*i/16+.15,r=R(225,257),x=cx+cos(t)*r,y=cy+sin(t)*r*.85;
      for(let j=0;j<5;j++) {
        const X=x+R(-25,25),Y=y+R(-6,6),w=R(11,21);
        oval(X,Y,w,6,'#11446991');rect(X-w/2,Y+5,w,1,'#5399a1');
        ripples.push([X,Y]);rect(X-8,Y-3,7,1,'#6db6bc');
      }
      lily(x,y);lily(x-11,y+4)
    }
    seed=remembered
  }
  for(let y=-pad+28;y<H+pad+80;y+=41)for(let x=-pad;x<W+pad+57;x+=56){
    const X=x+R(-20,20),Y=y+R(-14,14),h=R(72,132);
    if(edge(X,Y)>-7)continue;
    if(Y>=H-60&&Y-h<H-49&&X>11&&X<W-11)continue;
    if(X>0&&X<W&&Y>68&&Y<H-60)continue;
    if(marsh&&random()<.55)continue;
    if(sand){
      if(random()<.84)add('mesa',X,Y,round(h*.78))
    }else add(marsh&&random()<.66?'palm':'gum',X,Y,h)
  }
  for(let i=0;i<1650;i++){
    let x=R(-pad,W+pad),y=R(-pad,H+pad),e=edge(x,y); if(e>-2)continue;
    if(marsh&&cell(x,y)>=16&&random()<.82)continue;
    let kind=pick(sand?['rock','tuft','tuft','cactus','rock','rock','tuft']:marsh?['bush','bush','rock','fern','fern','flowers']:voidwood?['bush','fern','rock','crystal','fern','rock','bush']:['fern','rock','bush','flowers','stump','bush','flowers']);
    let h=kind==='crystal'?R(14,45):kind==='cactus'?R(26,45):kind==='flowers'?R(10,17):R(16,32);
    if(y>=H-60&&y-h<H-61&&x>38&&x<W-38)continue;
    add(kind,x,y,h)
  }
  for(let dir of [-1,1]){
    for(let pos of [cx-131,cx+131]){
      const y=dir===-1?65:H+5;
      if(marsh)add('crystal',pos,y,31);else add('pillar',pos,y,35)
    }
    for(let pos of [cy-145,cy+145]){
      const x=dir===-1?35:W-35;
      if(marsh)add('palm',x,pos,73);else add('pillar',x,pos,43)
    }
  }
  props.sort((a,b)=>a.y-b.y);
  for(let p of props){
    const {x,y,h,type}=p;
    if(type==='mesa')mesa(x,y,h);
    else if(type==='palm')palm(x,y,h);
    else if(type==='pillar')pillar(x,y,h);
    else if(type==='cactus')grassTree(c,x,y,h);
    else if(type==='crystal')crystal(x,y,h);
    else if(type==='tuft')tuft(x,y,true);
    else if(type==='flowers'&&grove)floraAt('flowers',x,y,h,2*R(0,4));
    else floraAt(type,x,y,h)
  }
  if(grove){
    // Shafts of warm light fall through narrow gaps in the canopy.
    for(let j=0;j<12;j++){
      let x=R(50,W+10),w=pick([6,9,24,36,48]),h=R(170,500);
      const g=c.createLinearGradient(x,0,x-h*.53,h);
      g.addColorStop(0,'#fff6aa18');g.addColorStop(1,'#fff4a100');
      poly([x+66,-110,x+w+66,-110,x+w-h*.55,h,x-h*.55,h],g)
    }
    glow(cx-70,cy-140,253,'#f3ed78',.14);glow(cx+207,cy+92,136,'#9eff87',.07)
  }else if(marsh){
    glow(cx-180,cy-169,185,'#57ffcc',.12);glow(cx+176,cy+176,202,'#50b5ff',.14)
  }else if(voidwood){
    glow(cx,cy,254,'#8360fb',.12);glow(cx-112,cy-182,174,'#cc70ff',.09)
  }
  // Cool atmospheric shadows keep the centre almost a stop brighter than the rim.
  }
  if(plate)plate(c);
  const tint=grove?'#071c3096':sand?'#3214249f':marsh?'#080f2e8e':'#0f0924a0';
  const mask=c.createRadialGradient(cx,cy,25,cx,cy,W*.71);
  mask.addColorStop(0,tint.slice(0,7)+'05');mask.addColorStop(.49,tint.slice(0,7)+'15');mask.addColorStop(.75,tint.slice(0,7)+'42');mask.addColorStop(1,tint);
  rect(-pad,-pad,ww,hh,mask);
  if(variant){
    let tone=route==='cave'?'#55d7ff':route==='hunt'?'#ff6429':'#a0ff81';
    for(let d of [-1,1]){
      for(let i=0;i<16;i++){
        const x=cx+d*(126+R(0,31)),y=cy-260+34*i;
        if(route==='cave'){
          if(i===5||i===9||i===11||i===12)continue;
          for(let j=0;j<6;j++)slab(x+R(-19,16),y+R(-6,7),R(5,11),R(3,6),R(2,4));
          if(i%3===0)crystal(x,y,R(16,31))
        }else if(route==='rescue'){
          if(i%3===0)floraAt('fern',x,y,19);
          floraAt('flowers',x-8,y+7,R(9,19));glow(x,y-4,32,tone,.15);
          if(i%2)lamps.push([x,y-23,tone,2])
        }else{
          let a=x,b=y;
          for(let j=0;j<6;j++){
            let u=a+R(-11,11),v=b+6;
            stroke(a,b,u,v,'#381026',5);stroke(a+1,b+1,u+1,v+1,'#b13c2f',3);
            stroke(a+2,b+2,u+2,v+2,j%3?'#ff8142':'#ffbc57');a=u;b=v
          }
          glow(x,y+13,34,tone,.17);lamps.push([x,y-7,tone,2])
        }
      }
      for(let y of [cy-180,cy+180]){
        const x=cx+d*89;
        if(route==='cave'){crystal(x,y,27);crystal(x+d*33,y+14,24)}
        else if(route==='rescue'){floraAt('bush',x,y,29);floraAt('flowers',x+5,y+4,19)}
        else pillar(x,y,30);
        glow(x,y-12,62,tone,.22)
      }
    }
    c.save();c.globalAlpha=.78;
    for(let a=0;a<12;a++){
      const k=a*TAU/12,x=cx+cos(k)*76,y=cy+sin(k)*64;
      poly([x-3,y,x,y-6,x+3,y,x,y+6],tone);rect(x,y-2,1,5,'#fff9ca')
    }
    c.restore()
  }
  const dust=Array.from({length:110},()=>[R(-40,W+40),R(-20,H+20),random()*TAU,.4+random()]);
  function decor(ctx,time,cam,vw,vh){
    time=time||0;const X=cam?cam.x:-pad,Y=cam?cam.y:-pad;
    const xmax=X+(vw||ww)+8,ymax=Y+(vh||hh)+8;
    const visible=(x,y)=>x>X-8&&x<xmax&&y>Y-8&&y<ymax;
    ctx.save();
    for(let j=0;j<lamps.length;j++){
      const lamp=lamps[j],x=round(lamp[0]),y=round(lamp[1]);
      if(!visible(x,y))continue;
      const t=.5+.5*sin(time*2.6+j*1.7);
      ctx.globalAlpha=.2+.65*t;ctx.fillStyle=lamp[2];
      ctx.fillRect(x-1,y-1,2,2);
      if(t>.77){let r=lamp[3]+1;ctx.fillRect(x-r,y,r*2+1,1);ctx.fillRect(x,y-r,1,r*2+1)}
    }
    if(marsh||voidwood){
      ctx.fillStyle=marsh?'#b0fff0':'#e0a9ff';
      for(let j=0;j<ripples.length;j++){
        const p=ripples[j];if(!visible(p[0],p[1]))continue;
        const f=cos(time*2+j*.53);if(f<.1)continue;
        ctx.globalAlpha=f*.58;ctx.fillRect(round(p[0]+3*sin(time+j)),p[1],round(5*f),1)
      }
    }
    ctx.fillStyle=pal.spark;
    for(let j=0;j<dust.length;j++){
      const d=dust[j],t=time*d[3]+d[2];
      let x=round(d[0]+sin(t*.7)*(sand?50:10)),y=round(d[1]+cos(t)*7);
      if(!visible(x,y))continue;
      const a=.44+.43*sin(t*2.3);ctx.globalAlpha=a;
      ctx.fillRect(x,y,sand?3:2,1);
      if(a>.77&&!sand)ctx.fillRect(x,y-1,1,3)
    }
    ctx.restore()
  }
  return {canvas,pad,decor,route}
}
