/* Ronin Lab • Bushland scenery
   Generated once per silhouette and light setting, at native pixel resolution.
   The anchor is the bottom centre of the trunk / roots, including the shadow. */
(function () {
  "use strict";
  const cache = Object.create(null);
  const counts = {gum:12, rock:8, bush:8, fern:6, grass:10, stump:6, flowers:10};
  const day = [
    '00000000',
    '123637', '15483f', '1c6049', '2b7950', '489650', '70b34c', '9dcd52', 'd6e879',
    '332833', '634338', '976147', 'bd8052', 'd99f69', 'ecc895', 'ffe6b1', 'fff3d5',
    '792e37', 'b43833', 'ef5431', 'ff8a3c', 'ffe693', 'de8828', 'ffc12c', 'ffec68',
    '3e3338', '7e4b3d', 'a96246', 'c98052', 'df9e62', 'f7bf76', 'ffdc8a',
    '12313528', '10303941', '0a242d67'
  ];
  const dusk = [
    '00000000',
    '101431', '152340', '173452', '175060', '216d71', '309486', '56bfa0', '69efbf',
    '17142c', '332547', '523960', '694a73', '826484', '8b8fa9', 'a1bfcb', 'c3f1ea',
    '4c2359', '8a2767', 'db4489', 'fc8385', 'ffd596', 'e36162', 'fe9c60', 'ffdc88',
    '171931', '352549', '4d3b62', '615177', '756b94', '8192a9', '98bbcc',
    '06091930', '08072452', '02042185'
  ];
  const altGreen = [
    ['123437','154546','186157','2c8062','439f66','65b769','99cf65','d1e47b'],
    ['0b1130','1a2143','1c3253','214968','24658a','338fa1','4db8b2','83eac4']
  ];
  function colours(values) {
    return values.map(s => [parseInt(s.slice(0,2),16), parseInt(s.slice(2,4),16),
      parseInt(s.slice(4,6),16), s.length > 6 ? parseInt(s.slice(6),16) : 255]);
  }
  const palettes = [day,dusk].map((p,i) => {
    const p2=p.slice(); p2.splice(1,8,...altGreen[i]);
    return [colours(p),colours(p2)];
  });
  function create(kind,seed,night) {
    let state= (seed+71)*1883 + kind.charCodeAt(0)*137;
    function random(){state=(Math.imul(state,1664525)+1013904223)>>>0; return state/4294967296;}
    function range(lo,hi){return lo+Math.floor(random()*(hi-lo+1));}
    const full=kind==='gum', w=full ? 176 : 80, h=full ? 144 : 56;
    const rows = new Uint8Array(w*h), {round,abs,min,max,sqrt} = Math;
    const half=w>>1;
    let left=0,right=0,top=0;
    function dot(x,y,c) {
      x=round(x); y=round(y);
      if(y>0||y<=-h||x<=-half||x>=half) return;
      rows[(h-1+y)*w+(half+x)]=c;
      left=min(left,x); right=max(right,x); top=min(top,y);
    }
    function run(x1,x2,y,c) {
      for(let i=round(x1); i<=round(x2); ++i) dot(i,y,c);
    }
    function line(x1,y1,x2,y2,c) {
      const n=max(1,Math.ceil(max(abs(x1-x2),abs(y1-y2))));
      for(let i=0;i<=n;++i) dot(x1+(x2-x1)*i/n,y1+(y2-y1)*i/n,c);
    }
    function path(data,c) {
      for(let i=2;i<data.length;i+=2)line(data[i-2],data[i-1],data[i],data[i+1],c);
    }
    function oval(x,y,rx,ry,c) {
      for(let j=-ry;j<=ry;++j) {
        let v=round(rx*sqrt(max(0,1-j*j/((ry+.4)*(ry+.4)))));
        run(x-v,x+v,y+j,c);
      }
    }
    function polygon(p,c) {
      let a=Infinity,b=-Infinity;
      for(let i=1;i<p.length;i+=2){a=min(a,p[i]);b=max(b,p[i]);}
      for(let y=a;y<=b;y++){
        const cuts=[];
        for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
          if((p[i+1]>y)!==(p[j+1]>y)){
            cuts.push(p[i]+(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1]));
          }
        }
        cuts.sort((x,y)=>x-y);
        for(let i=0;i<cuts.length-1;i+=2)run(cuts[i],cuts[i+1],y,c);
      }
      path(p,c);line(p[0],p[1],p[p.length-2],p[p.length-1],c);
    }
    function shadow(r) {
      const k=round(r*.21);
      oval(round(r*.16),-k,r,k,32);
      oval(round(r*.1),-k,round(r*.75),max(0,k-1),33);
      oval(0,-k,round(r*.46),max(0,k-2),34);
    }
    function grass(x,y,length=5,m=5) {
      for(let i=0;i<m;i++){
        const k=range(-length,length), y2=y-range(2,length)-1;
        const a=x+round(k*.51), b=x+k+range(-1,1);
        line(a,y,b,y2,2);
        line(a,y-1,b,y2-1,range(4,6));
        if(i%2===0)dot(b,y2-1,7);
      }
    }
    // Flecks are clustered (not uniform grain) to make the mass legible at 1x.
    function leaf(x,y,shade) {
      run(x-1,x+1,y,shade);
      run(x,x+1,y-1,shade);
      if(random()<.5)dot(x-1,y+1,shade);
    }
    function drape(x,y,n,shade) {
      const dx=range(-3,2);
      for(let i=0;i<n;i++) {
        let s=x+round(dx*i/n);
        dot(s,y+i,shade);
        if(i<n*.66) dot(s-1,y+i,min(7,shade+1));
        if(i===1 && n>=5)line(s+2,y+i-1,s+2+range(0,1),y+i+2,shade);
      }
    }
    // Offset upper and lower layers pick out the rim touched by the sun.
    function spray(x,y,r,tone,hanging) {
      const ry=max(2,round(r*.61)), dx=round(r/5);
      oval(x,y+1,r,ry, max(1,tone-2));
      oval(x-1,y-1,r-1,ry,tone);
      for(let i=0;i<r+2;i++){
        const a=random()*Math.PI*2, u=Math.cos(a), v=Math.sin(a);
        const k=x+round(u*r*.93), j=y+round(v*ry);
        let shade=max(1,min(8,tone+round(-1.3*v-u)+range(-1,0)));
        leaf(k,j,shade);
        if(v>.05 && hanging && random()<.67) drape(k,j,range(2,round(r*.83)+2),shade);
      }
      oval(x-dx,y-round(ry*.55),round(r*.61),round(ry*.58),min(8,tone+1));
      for(let i=0;i<r*1.65;i++){
        let u=range(-r+1,r-1)/r, v=range(-ry,ry)/ry;
        if(u*u+v*v>1) continue;
        const k=x+round(u*r),j=y+round(v*ry)-1;
        let c= min(8,max(1, tone+round(-u-v)+range(-1,1)));
        if(i%3===0)leaf(k,j,c);
        else{dot(k,j,c);dot(k-1,j+1,c);}
      }
      if(tone>=5) {
        leaf(x-dx-1,y-ry,min(8,tone+2));
        dot(x-dx+2,y-ry-2,min(8,tone+2));
      }
    }
    function crown(x,y,r,tone) {
      const puffs=[];
      for(let i=0;i<=6;i++){
        const a=i*Math.PI/3+random()*.42;
        puffs.push([x+round(Math.cos(a)*r*.71), y+round(Math.sin(a)*r*.4),range(round(.35*r),round(.56*r))]);
      }
      oval(x,y,r,round(r*.46),2);
      for(const p of puffs)spray(p[0],p[1],p[2],max(2,tone-2),true);
      for(let i=0;i<4;i++) {
        let u=range(-round(r*.72),round(r*.72));
        spray(x+u,y+range(-round(r*.33),2),range(round(.36*r),round(.54*r)),
          min(6,tone+range(-1,0)),false);
      }
      spray(x-round(r*.34),y-round(r*.39),round(.52*r),tone,true);
      if(tone>4)spray(x+round(r*.21),y-round(r*.55),round(.42*r),tone,false);
    }
    // Variable-width branch runs. Each knot specifies x, y and the radius.
    function limb(knots,light) {
      const dots=[];
      for (let i=3;i<knots.length;i+=3) {
        const x=knots[i-3], y=knots[i-2], r=knots[i-1];
        const dx=knots[i]-x,dy=knots[i+1]-y,dr=knots[i+2]-r;
        const n=max(1,abs(dx),abs(dy));
        for(let j=0;j<=n;j++)dots.push([round(x+dx*j/n),round(y+dy*j/n),r+dr*j/n]);
      }
      for(const [x,y,r] of dots)oval(x,y,round(r),round(r),9);
      for(const [x,y,r] of dots) {
        const a=round(r);
        if(a>0)oval(x,y,a-1,a-1,light ? 11:10);
      }
      for(const [x,y,r] of dots) {
        if(r<.9)continue;
        const a=max(0,round(r*.65)-1);
        oval(x-round(r*.29),y-round(r*.25),a,a,light ? 14 : 12);
      }
      for(const [x,y,r] of dots){
        if(r>1.6 && random()<.77)dot(x-round(r*.61),y-round(r*.6),light?16:13);
      }
    }
    function gum(){
      shadow(24);
      const l=range(-6,7), b=range(-5,5), k=l+b, cr=k+range(-7,7);
      const le=k-range(28,37), re=k+range(27,39);
      const ly=range(-76,-58), ry=range(-77,-56), ty=range(-88,-83);
      const flip=seed%2 ? -1 : 1;
      // Rear crown visible in the spaces between the boughs.
      crown(cr+flip*16,ty+7,range(15,19),4);
      crown(k-flip*10,range(-64,-59),15,3);
      const m=range(-49,-40);
      limb([l,-29,5,k,m,4, k+10,m-9,3, k+9,-62,2, cr,ty+5,1],false);
      limb([l,-33,3,k-9,m-4,2,k-7,-61,1,k-14,-68,0],false);
      limb([l,-31,4,k-8,-43,3,k-19,-47,2,le+7,ly+13,2,le,ly+3,1],true);
      limb([k-19,-47,2,le-2,ly+14,1,le-8,ly+5,0],true);
      limb([l,-26,5,k+7,-38,4,k+22,-47,3,re-6,ry+10,2,re+2,ry+1,1],true);
      limb([k+22,-47,2,re+4,ry+13,1,re+11,ry+4,0],true);
      limb([k+9,m-9,2,cr+19,-68,1,cr+21,-77,1],true);
      limb([l,-31,4,k,-45,3,cr-7,-55,2,cr-8,-71,2,cr-13,ty+6,0],true);
      // Broad pale trunk and strips of old, reddish bark.
      polygon([-12,-4,-8,-8,-6,-16,l-5,-29,l-3,-38,l+4,-39,l+5,-30,
        7,-15,9,-9,14,-5,7,-5,3,-3,-3,-2,-7,-4],9);
      polygon([-10,-5,-6,-10,-5,-16,l-4,-29,l-2,-39,l+3,-39,l+4,-30,6,-16,
        8,-9,12,-6,5,-7,3,-4,-3,-3,-6,-6],11);
      polygon([-9,-5,-6,-10,-5,-16,l-4,-29,l-3,-36,l,-40,l+3,-31,4,-16,
        4,-10,2,-5,-3,-4,-5,-8],13);
      polygon([-5,-10,-5,-15,l-4,-29,l-3,-35,l-2,-39,l+1,-32,l+1,-27,2,-14,0,-8,-2,-6],15);
      path([-9,-6,-6,-10,-5,-16,l-4,-28,l-3,-34],16);
      path([-5,-6,-2,-15,l-2,-26,l,-29],14);
      path([7,-7,4,-13,3,-18,l+2,-26],12);
      path([-1,-3,2,-9,2,-14],11);
      path([-1,-4,0,-9,-1,-11],14);
      path([8,-10,11,-7,15,-5],12);
      path([7,-9,10,-7,12,-6],14);
      path([-3,-8,-6,-5,-13,-4],12);
      for(let i=0;i<6;i++) {
        const y=range(-29,-11), x=round(l*(-y-11)/18)+range(-4,1);
        const len=range(2,4);
        line(x,y,x+range(-1,1),y+len,range(11,13));
        dot(x-1,y,16);
      }
      if(seed%3===1){
        const x=round(l*.55);
        oval(x,-20,2,4,13); oval(x,-20,2,3,11);
        oval(x,-20,1,2,9); run(x-2,x,-16,16);
      }
      grass(-10,-3,4,6);grass(9,-3,5,6);
      crown(le,ly,range(16,22),seed%2===1 ? 5:6);
      crown(re,ry,range(15,21),range(4,5));
      if(seed%3) crown(cr-20,ty+9,16,5);
      crown(cr,ty,range(18,24),6);
      if(seed%2===0)crown(k+8,ty+17,16,5);
      if(seed%4===1)crown(k-16,ly+8,13,5);
      if(seed%4===2)crown(k+23,ry+7,12,4);
    }
    function stone(x,y,r,b) {
      const a=range(-2,2), f=max(1,round(r*.44)), v=round(b*.62);
      polygon([x-r,y-1,x-r+1,y-v,x-f,y-b,x+f+a,y-b+1,x+r-1,y-v+1,
        x+r,y-3,x+r-2,y,x-f,y],25);
      polygon([x-r+1,y-2,x-r+2,y-v,x-f,y-b+1,x+f+a,y-b+2,x+r-2,y-v+1,
        x+r-1,y-3,x+r-3,y-1,x-f,y-1],26);
      polygon([x-r+2,y-2,x-r+2,y-v,x-f,y-b+1,x+f+a,y-b+2,x+r-2,y-v+1,
        x+f-1,y-v+2,x+f-3,y-3,x-1,y-2],27);
      polygon([x-r+2,y-v,x-f,y-b+1,x+f+a,y-b+2,x+f+1,y-v-1,
        x+f-2,y-v+1,x-f,y-v+1],29);
      path([x-r+2,y-v,x-f,y-b+1,x+f+a,y-b+2],31);
      path([x-r+1,y-3,x-r+2,y-v,x-f,y-v+1,x+f-2,y-v+1],30);
      path([x-r+3,y-v+2,x-2,y-v+2,x-4,y-4,x-r+2,y-3],28);
      if (r>7) {
        path([x+f+1,y-v-1,x+f-2,y-v+2,x+f-3,y-4],25);
        path([x+f-3,y-v+2,x+f-4,y-v+5],28);
        path([x-r+2,y-4,x-4,y-4,x-1,y-5],26);
        run(x+f+1,x+r-2,y-v+3,27);
        run(x-f,x-f+2,y-b+3,30);
        run(x-1,x+1,y-v-1,30);
      }
    }
    function rock(){
      shadow(16);
      const s=seed%2?1:-1;
      stone(-s*5,-6,range(8,11),range(13,19));
      stone(s*4,-3,range(8,12),range(11,15));
      stone(-s*9,-2,6,7);
      grass(12,-2,5);grass(-13,-2,4);
      if(seed%3===1) {
        leaf(-s*7,-10,3); leaf(-s*6,-11,4); leaf(-s*9,-12,5);
        dot(-s*9,-13,7); dot(-s*7,-12,6); dot(-s*4,-10,5);
      }
    }
    function flower(x,y,gold) {
      if(gold){
        oval(x,y,2,2,22);
        run(x-2,x+1,y,23);run(x-1,x+1,y-1,24);
        dot(x-1,y-2,21);dot(x-2,y+1,24);dot(x+1,y+1,23);dot(x,y,21);
      } else {
        line(x,y+1,x+1,y-3,17);
        run(x-2,x+1,y,18);run(x-1,x+2,y-1,19);run(x,x+2,y-2,19);
        dot(x-1,y-2,20);dot(x,y-3,20);dot(x+2,y-3,20);
        dot(x,y-1,21);dot(x-2,y-1,19);
      }
    }
    function flowers(){
      shadow(9);grass(0,-1,6,9);
      const n=range(2,3), gold=seed%2===0;
      for(let i=0;i<n;i++){
        const x=i===0?-4:i===1?4:0, y=i===2?-11:range(-9,-6);
        line(round(x*.5),-1,x,y,2);line(round(x*.5)-1,-2,x-1,y,5);
        line(x,-4,x-3,-6,6);line(x,-3,x+3,-5,4);
        flower(x,y,gold);
      }
      grass(0,-1,4,4);
    }
    function bush() {
      shadow(15);
      spray(0,-10,9,3,false);
      spray(-8,-7,6,4,false);spray(8,-7,6,3,false);
      spray(range(-3,4),-13,8,5,false);spray(-1,-8,7,4,false);
      if(seed%3===1){
        flower(-6,-11,false);flower(5,-14,false);flower(3,-8,false);
      }
      grass(-10,-3,4);grass(7,-3,4);
    }
    function fern() {
      shadow(13);
      function frond(side,width,rise,tip,tone) {
        const pts=[];
        for(let i=0;i<=16;i++){
          const t=i/16, u=1-t;
          pts.push([round(side*(t*t*width+u*t*width*.6)),-2-round(t*t*tip+u*t*rise*2)]);
        }
        for(let i=1;i<pts.length;i++){
          let [x,y]=pts[i], [a,b]=pts[i-1];
          const q=tone+(i<7?-1:0);
          line(a,b+1,x,y+1,max(1,q-2));
          line(a,b,x,y,q);
          if(i%3===0 && i>=6) {
            let k=i>=12?2:3;
            if(width<=5){
              line(x,y+1,x-2,y-k+1,q-1);
              line(x,y,x+2,y-k,q);
              line(x,y,x-2,y-k,q+1);
            }else{
              line(x,y,x+k*side,y+2,q-2);
              line(x,y,x+k*side,y+1,q-1);
              line(x,y,x+(k-1)*side,y-2,q+1);
              dot(x+side,y-1,q+1);
            }
          }
        }
        for(let i=4;i<=16;i++){
          let [x,y]=pts[i],[a,b]=pts[i-1];
          line(a,b,x,y,i>7&&i<14 ? tone+1:tone);
        }
      }
      frond(seed%2===0?-1:1,range(2,5),range(14,16),range(14,17),5);
      frond(-1,range(8,10),range(16,19),range(10,13),4);
      frond(1,range(8,10),range(16,19),range(10,13),4);
      frond(-1,range(12,15),range(16,18),range(2,6),5);
      frond(1,range(12,15),range(14,18),range(3,6),4);
      frond(1,range(6,9),range(8,10),range(0,2),5);
      frond(-1,range(6,8),range(8,10),range(0,2),6);
    }
    function stump(){
      shadow(14);
      const b=range(-16,-13);
      polygon([-13,-3,-9,-7,-9,b,8,b,9,-8,13,-4,6,-4,4,-2,-4,-2,-6,-4],9);
      polygon([-11,-4,-8,-7,-8,b,7,b,8,-8,11,-5,5,-6,3,-3,-4,-3,-5,-5],11);
      polygon([-10,-4,-8,-8,-8,b,-4,b,-4,-8,-6,-6],12);
      path([-10,-4,-7,-8,-7,b],14);path([-4,-4,-2,-8,-2,b],10);
      path([-3,-4,0,-8,0,b],13);path([4,-4,4,-9,5,b],10);
      path([8,-6,7,-9,7,b],9);
      oval(0,b,9,4,9);oval(0,b,8,3,14);oval(0,b,6,2,12);
      oval(0,b,5,1,14);run(-2,1,b,12);run(-5,-1,b-3,16);
      path([7,b-2,5,b-1,3,b-1],10);
      if(seed%2===0){
        oval(7,-8,3,1,13);run(5,8,-9,15);
        oval(9,-11,2,1,12);run(7,10,-12,14);
      }
      grass(-10,-3,5);grass(8,-2,4);
    }
    switch(kind){
      case 'gum': gum();break;
      case 'rock': rock();break;
      case 'bush': bush();break;
      case 'flowers': flowers();break;
      case 'grass': grass(0,0,range(5,7),range(4,8));break;
      case 'fern': fern();break;
      case 'stump': stump();break;
    }
    const img=document.createElement('canvas');
    img.width=right-left+1;img.height=1-top;
    const ctx=img.getContext('2d'), data=ctx.createImageData(img.width,img.height);
    const palette=palettes[night?1:0][seed%3===0?1:0];
    for(let y=top,idx=0;y<=0;y++) {
      let off=(h-1+y)*w+half+left;
      for(let x=left;x<=right;x++,off++,idx+=4)data.data.set(palette[rows[off]],idx);
    }
    ctx.putImageData(data,0,0);
    return {img,left};
  }
  window.flora=function(ctx,kind,x,y,size,seed=1,night=false) {
    if(!(size>0) || !counts[kind])return;
    seed=Math.abs(seed|0)%counts[kind];
    const key=kind+(night?'n':'d')+seed;
    const item = cache[key] || (cache[key]=create(kind,seed,night));
    const ratio=size/item.img.height;
    const smooth=ctx.imageSmoothingEnabled;
    if(smooth)ctx.imageSmoothingEnabled=false;
    ctx.drawImage(item.img,Math.round(x+item.left*ratio),Math.round(y-size),Math.round(item.img.width*ratio),size);
    if(smooth)ctx.imageSmoothingEnabled=true;
  };
}());
