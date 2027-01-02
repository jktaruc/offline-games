// St Patrick's and Prince Alfred Square. Site, paths and avenue alignments
// © OpenStreetMap contributors, ODbL (955227002, 914277256, 562339073/4,
// 314333220 and 562339075). Architecture and planting are interpretations.
// Local metres, east +x and south +z. All detail is baked into two batches.
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

export function createCathedralSquare({ H, low, extra }) {
  const group = new T.Group(), colliders = [];
  group.name = 'Cathedral and square';
  const { sin, cos, PI, hypot } = Math, tau = 2 * PI;
  const stone = 0xd0ad7d, trim = 0xf3d49d, ochre = 0xb58a55, slate = 0x534955;
  const shadow = 0x382f34, copper = 0x96513b, brass = 0xc9a56a, iron = 0x24433b;
  const light = 0xffcf85, glass = 0x91c7ed, ruby = 0xfa6c3e;
  const masonry = { p: [], c: [] }, lanterns = { p: [], c: [] }, colours = new Map();
  let seed = 7321;
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  const at = (x, z, raise = 0) => [x, H(x,z) + raise, z];
  function vertex(batch, point, colour) {
    if (!colours.has(colour)) colours.set(colour,new T.Color(colour));
    const c = colours.get(colour);
    batch.p.push(point[0],point[1],point[2]); batch.c.push(c.r,c.g,c.b);
  }
  function face(colour,a,b,c,d,lit = false) {
    const batch = lit ? lanterns : masonry;
    vertex(batch,a,colour); vertex(batch,b,colour); vertex(batch,c,colour);
    if (d) { vertex(batch,a,colour); vertex(batch,c,colour); vertex(batch,d,colour); }
  }
  // A local frame keeps tower windows, facade reveals, paving and hit shapes aligned.
  function frame([ox,oy,oz], angle = 0) {
    const ca = cos(angle), sa = sin(angle);
    const p = (x,y,z) => [ox + x*ca - z*sa,oy + y,oz + x*sa + z*ca];
    function rect(x,z,w,d) {
      return [[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
    }
    function solid(x,z,w,d,h) {
      colliders.push({poly:rect(x,z,w,d).map(([a,b]) => {
        const [px,,pz] = p(a,0,b); return [px,pz];
      }),top:oy+h});
    }
    function box(col,x,y,z,w,h,d,lit = false) {
      const q = rect(x,z,w,d);
      const bottom = q.map(([a,b])=>p(a,y,b)), top = q.map(([a,b])=>p(a,y+h,b));
      // Projecting stonework, crosses, railings and benches extend beyond
      // the simplified roofs. Keep the walkable air below elevated parts.
      extra?.push({poly:bottom.map(([x,,z])=>[x,z]),bottom:oy+y,top:oy+y+h});
      for (let i=0;i<4;i++) {
        const j=(i+1)%4;
        face(col,bottom[i],top[i],top[j],bottom[j],lit);
      }
      face(col,top[3],top[2],top[1],top[0],lit);
      if (y>0) face(col,...bottom,lit);
    }
    function taper(col,x,y,z,r,rt,h,n=8,lit=false,cap=true,physical=true) {
      const ring = (radius,level) => Array.from({length:n},(_,i)=>{
        const t=(i+.5)*tau/n;
        return p(x+radius*cos(t),level,z+radius*sin(t));
      });
      const a=ring(r,y), b=ring(rt,y+h);
      if(extra && physical) {
        // Bound each tier separately so the spire narrows towards the top.
        const steps=Math.max(1,Math.ceil(Math.abs(r-rt)/.5));
        for(let j=0;j<steps;j++) {
          const radius=r+(rt-r)*(r>rt?j:j+1)/steps;
          extra.push({poly:ring(radius,0).map(([x,,z])=>[x,z]),
            bottom:oy+y+j*h/steps,top:oy+y+(j+1)*h/steps});
        }
      }
      for (let i=0;i<n;i++) {
        const j=(i+1)%n;
        face(col,a[i],b[i],rt ? b[j]:a[j],rt ? a[j]:null,lit);
        if (cap && rt && i>0 && i<n-1) face(col,b[0],b[j],b[i],null,lit);
      }
    }
    return {p,box,solid,taper,move:(x,y,z,t=0)=>frame(p(x,y,z),angle+t)};
  }

  // Pointed lights set into a recessed surround, with stone mullions.
  function lancet(f,x,y,w,h,col,lit=true) {
    const { p,box } = f;
    const panel = (width,base,height,z,colour,glow) => {
      const l=x-width*.5,r=x+width*.5, spring=base+height-width*.86;
      face(colour,p(l,base,z),p(r,base,z),p(r,spring,z),p(l,spring,z),glow);
      for(const sign of [-1,1]){
        face(colour,p(x,spring,z),p(x+sign*width*.5,spring,z),
          p(x+sign*width*.36,spring+width*.48,z),p(x,base+height,z),glow);
      }
    };
    panel(w+.42,y-.18,h+.46,.035,trim,false);
    panel(w+.15,y-.06,h+.16,.065,shadow,false);
    panel(w,y,h,.095,col,lit);
    if (w>.73 && (!low || h>3)) {
      box(stone,x,y,.135,.11,h-.3,.13);
      box(ochre,x,y+h*.4,.135,w,.1,.1);
      if (lit && !low) panel(w*.28,y+h*.55,h*.25,.119,ruby,true);
    }
    box(trim,x,y-.15,.11,w+.43,.17,.32);
  }
  function gable(f,w,d,y,h,col) {
    const {p}=f, r=w*.5, t=d*.5;
    for (const sign of [-1,1]) {
      face(col,p(0,y+h,-t),p(sign*r,y,-t),p(sign*r,y,t),p(0,y+h,t));
      face(stone,p(-r,y,sign*t),p(r,y,sign*t),p(0,y+h,sign*t));
    }
  }
  function cross(f,h,s) {
    f.box(brass,0,h,0,.16*s,1.72*s,.16*s);
    f.box(brass,0,h+.98*s,0,1.05*s,.14*s,.18*s);
  }
  const chapel = frame([785,H(785,-144)+.66,-144],.265);
  {
    const {box,p,solid,move}=chapel;
    // Stone chapel with steep slate ridge above two lean-to aisles.
    box(ochre,0,-2,0,17.3,3,29.3);
    box(stone,0,1,0,16.9,5.4,29);
    box(stone,0,6,0,11,3.5,29);
    gable(chapel,11.65,29.8,9.5,6.35,slate);
    box(ochre,0,15.8,0,.19,.19,30);
    solid(0,0,11.2,29.5,15.85);
    for (const s of [-1,1]) {
      solid(s*7,0,3.25,29,7.4);
      face(slate,p(s*5.4,7.6,-14.9),p(s*8.95,6.37,-14.9),p(s*8.95,6.37,14.9),p(s*5.4,7.6,14.9));
      box(trim,s*8.43,5.96,0,.61,.4,29.8);
      box(ochre,s*5.55,9.25,0,.41,.25,29);
      for(let i=0;i<8;i++) {
        const z=i*3.65-12.78, a=-s*PI/2;
        lancet(move(s*8.45,0,z,a),0,1.75,1.18,3.48,i%3?light:glass);
        lancet(move(s*5.5,0,z,a),0,7.73,.65,1.43,light);
        box(stone,s*8.63,-1,z-1.7,.95,6.65,.63);
        box(trim,s*8.63,3.3,z-1.7,1.09,.21,.76);
        box(ochre,s*8.73,5.57,z-1.7,.84,.18,.65);
      }
    }
    // Entry porch and steps face the court south of the old building.
    const porch=move(0,0,16.6);
    porch.box(stone,0,-2,0,9.55,10.9,5.3);
    porch.solid(0,0,9.55,5.3,12.9);
    gable(porch,10.1,5.9,8.9,4.58,slate);
    cross(porch.move(0,0,2.62),13.33,.81);
    const south=move(0,0,19.25);
    for (const i of [-1,0,1]) {
      south.box(shadow,i*2.3,0,.055,1.97,3.4,.14);
      lancet(south,i*.99,4.78,.77,4.12-Math.abs(i)*.5,i?light:glass);
      south.box(trim,i*2.3-1.1,0,.14,.22,3.55,.29);
    }
    for (let k=0;k<9;k++) south.box(k%2?stone:trim,0,-2,.41*k+.27,10.1,2.05-.165*k,.45);
    // Marist Place transept projects in front of the buttresses.
    const east=move(8,0,-8.9,-PI/2);
    east.box(stone,0,-1,0,6.6,8.8,4.8);
    gable(east,7,5.3,7.8,4.3,slate);
    for (const i of [-1,1]) lancet(east.move(0,0,2.4),i*.76,3.25,1.18,5.3,light);
    cross(east.move(0,0,2.3),12,.67);
    east.solid(0,0,6.6,4.8,12);
  }
  // Bell tower at Victoria Road. Paired belfry lights on all four faces,
  // broach roof, tall octagonal fleche and four gabled spire vents.
  {
    const tower=chapel.move(0,0,-15.9), {box,taper,solid}=tower;
    box(stone,0,-1,0,6.3,21.8,6.3);
    solid(0,0,6.4,6.4,22.2); solid(0,0,4.35,4.35,33); solid(0,0,1.7,1.7,43);
    for(const h of [1,6,12.9,19.95,20.62]) box(trim,0,h,0,6.88,.26,6.88);
    for(let i=0;i<4;i++){
      const side=tower.move(0,0,0,i*PI/2).move(0,0,3.15);
      for(const s of [-1,1]) {
        lancet(side,s*.98,13.7,1.21,5.14,shadow,false);
        side.box(ochre,s*2.84,-.6,.16,.62,13.5,.63);
        if(!low) for(let k=0;k<8;k++) side.box(0x644e46,s*.98,13.9+k*.41,.14,1.17,.084,.15);
      }
      lancet(side,0,7.69,1.01,3.7,light);
      lancet(side,0,.28,2.04,4.55,i===2?shadow:iron,false);
      for(let k=-3;k<=3;k++) side.box(ochre,k*.88,19.42,.19,.27,.55,.35);
      const vent=side.move(0,21.1,-1.35);
      vent.box(slate,0,0,0,1.24,4.3,2.65);
      gable(vent,1.41,2.83,4.3,2.1,slate);
      lancet(vent.move(0,0,1.33),0,.45,.56,3.48,shadow,false);
    }
    taper(0x635158,0,20.84,0,4.84,3.1,1.95,4);
    taper(slate,0,21.58,0,3.63,2.31,5.28);
    taper(0x584653,0,26.86,0,2.31,.15,13.97);
    taper(ochre,0,39.25,0,.54,.43,.41);
    taper(brass,0,40.41,0,.3,.28,.71);
    cross(tower,40.94,1.28);
  }
  // Giurgola's modern sanctuary with curved copper screens, pale concrete
  // panels and a ribbon clerestory adjoining the older stone walls.
  {
    const hall=chapel.move(-31,0,3), {box,solid,taper,move}=hall;
    const cement=0xc6c2b7;
    box(cement,0,-2,0,29.2,13.85,24.9);
    solid(0,0,29.2,24.9,13.3);
    box(0x587471,0,11.85,0,28.1,1.32,23.9);
    box(0x839691,0,13.17,0,29.65,.29,25.15);
    box(0xcad2cd,0,13.46,0,18.5,.21,11.2);
    box(cement,18.2,-2,0,7.2,10.45,18);
    solid(18.2,0,7.2,18,8.45);
    box(0xb9cecd,18.2,8.43,0,7.45,.14,18.5);
    for(let i=-4;i<=4;i++) {
      box(0x557576,i*3,8.5,-12.5,1.28,2,.22);
      box(light,i*3,11.93,12,2.75,.94,.1,true);
      box(i%2?0xbab6ae:0xbdbab4,i*3,.15,12.54,2.95,11.68,.23);
    }
    // South-facing entry cut in the metal screen.
    for (const s of [-1,1]) {
      const a=7.44*s;
      taper(copper,a,0,9.2,6.21,6.21,10.81,22);
      solid(a,13.91,11.1,3,10.81);
      for(let k=1;k<=3;k++) taper(0x73382c,a,k*2.65,9.2,6.26,6.26,.09,22);
    }
    box(0x3e302d,0,0,12.76,2.94,6.2,.39);
    for (const x of [-.71,.71]) box(0x3a544d,x,.12,12.96,1.36,3,.11);
    // The low link to the cloister is glazed towards the forecourt.
    for (let k=0;k<5;k++) {
      box(0x42585e,15.05+k*1.48,.41,9.02,1.29,6.82,.09);
      box(light,15.05+k*1.48,5.78,9.09,1.24,1.45,.09,true);
    }
    box(light,0,6.28,12.91,2.78,1.12,.15,true);
    box(cement,0,-1.9,15.5,30,1.98,5.7);
    const court=move(0,0,19.1);
    for (let k=0;k<10;k++) court.box(0xc9b99f,0,-2,.42*k-1,13.55,2.02-.163*k,.45);
    // Presbytery verandah on the cloister side.
    const house=chapel.move(-9,-1.14,37.5);
    house.box(0xe5c693,0,-1,0,12.7,7.78,9);
    house.solid(0,0,12.7,9,9.8);
    gable(house,13.92,10.25,6.78,3.02,0x734e3c);
    for(const s of [-1,1]) {
      house.box(iron,0,3.13,s*5.4,13,.25,2);
      house.box(iron,0,6.46,s*5.4,13,.25,2);
      for(let k=-3;k<=3;k++) {
        house.box(iron,k*2,-.75,s*6.13,.14,7.36,.14);
        for(const y of [.65,3.8]) house.box(light,k*1.73,y,s*4.5,.76,1.81,.13,true);
      }
    }
  }
  // Shadowed lawn and brick paths drape over the same DEM as the adjacent roads.
  const lawn = [[823,-157],[940,-139],[919,-16],[793,-34]];
  const mix=(a,b,t)=>a+(b-a)*t;
  function position(u,v) {
    return [0,1].map(i=>mix(mix(lawn[0][i],lawn[1][i],u),mix(lawn[3][i],lawn[2][i],u),v));
  }
  const figs=[[802,-46,8],[819,-39,9],[838,-33,6],[865,-28,8],[890,-26,6],[905,-32,9],
    [816,-72,6],[825,-119,6],[892,-130,7],[906,-136,6],[930,-126,8],[922,-96,6],
    [832,-144,5],[850,-144,6],[881,-134,7],[915,-49,6],[859,-122,4],[821,-92,5]];
  const palms=[[841,-137.4],[845.1,-130.6],[849,-124],[853.2,-117.5],[857.3,-111.3],
    [861.6,-104.4],[864.7,-98.4],[854.5,-93.1],[850.8,-98.6],[846.4,-105.2],[842.7,-112],
    [838.9,-118.3],[834.9,-124.6],[831,-131.6],[906,-68],[895,-80],[916,-89],[904,-93],
    [901,-57],[892,-62],[880,-75],[889,-47],[875,-62],[863,-74],[828,-53],[844,-64]];
  const trees=[...figs,...palms.map(([x,z])=>[x,z,3.9])];
  const tiles = low ? 22 : 32;
  function turf(u,v) {
    const [x,z]=position(u/tiles,v/tiles);
    return at(x,z,.15);
  }
  function grass([x,,z]) {
    let s=.93+.04*sin(.32*x)*cos(.23*z)+.04*cos(.18*x+z*.25);
    for(const [tx,tz,r] of trees) {
      const d=((x-tx)**2+(z-tz)**2)/(r*r);
      if(d<2) s*=.52+.24*d;
    }
    return new T.Color(0x8dad5b).multiplyScalar(s).getHex();
  }
  const turfRows=Array.from({length:tiles+1},(_,i)=>Array.from({length:tiles+1},(_,j)=>{
    const p=turf(i,j);return [p,grass(p)];
  }));
  for(let i=0;i<tiles;i++) for(let j=0;j<tiles;j++) {
    const a=turfRows[i],b=turfRows[i+1];
    for(const [p,c] of [a[j],a[j+1],b[j+1],a[j],b[j+1],b[j]]) vertex(masonry,p,c);
  }
  function path([x,z],[u,v],width,col,lift) {
    const dx=u-x,dz=v-z,len=hypot(dx,dz),steps=Math.ceil(len/3);
    const q=(t,r)=>at(x+t*dx-dz*r/len,z+t*dz+dx*r/len,lift);
    const strip=(l,r,c)=>{
      for (let i=0;i<steps;i++) {
        const a=i/steps,b=(i+1)/steps;
        face(c,q(a,l),q(a,r),q(b,r),q(b,l));
      }
    };
    strip(-width/2,width/2,col);
    for(const s of [-1,1]) strip(s*width/2,s*(width/2+.19),0xe2c9a5);
  }
  const middle=[864.9,-85];
  for (const end of [[822.9,-157.9],[914.5,-16.4],[944.8,-135.5],[791,-34.3]])
    path(middle,end,4.3,0xc99872,.285);
  path([877,-69],[925.5,-60.2],2.3,0xd7c4a3,.274);
  // Connect each broad stair landing to the Marist Place pavement. The
  // second path turns beside the verandah instead of cutting through it.
  const court = (u,v) => {
    const [x,,z]=chapel.p(u,0,v);
    return [x,z];
  };
  path(court(-31,20.5),court(-31,27),8,0xc3b6a0,.21);
  path(court(-35,27),court(16,27),5,0xcabfa6,.24);
  path(court(0,22),court(0,25),10,0xd5c19f,.26);
  path(court(-9,29),court(-9,31.5),4,0xb8a788,.23);
  for (let i=0;i<4;i++) {
    const [x,z]=court(-20+i*4,23);
    const hedge=base(x,z,.265);
    hedge.box(0x596f3a,0,-.3,0,3.6,1.25,1.4);
  }
  function base(x,z,t=0) { return frame(at(x,z,.15),t); }
  base(...middle).taper(0xe4c6a0,0,-.55,0,5.1,5.1,.89,12);
  // Bandstand. A double-tiered roof, iron columns and an octagonal balustrade.
  {
    const band=base(910.2,-84.2,.26);
    band.solid(0,0,7.34,7.34,6.75);
    for(let i=0;i<4;i++)band.taper(i%2?trim:stone,0,-.59,0,4.18-.17*i,4.18-.17*i,.76+i*.17);
    for(let i=0;i<8;i++){
      const bay=band.move(0,0,0,i*PI/4).move(0,0,3.02);
      bay.box(iron,1.245,.64,0,.18,3.28,.18);
      bay.box(ochre,1.245,.65,0,.32,.43,.32);
      bay.box(brass,1.245,3.34,0,.39,.39,.39);
      bay.box(iron,0,3.7,0,2.65,.35,.29);
      bay.box(light,0,3.77,.163,2.26,.085,.02,true);
      if (i%4!==0) {
        bay.box(iron,0,1.53,0,2.48,.108,.11);
        if(!low)for(let j=-3;j<=3;j++)bay.box(iron,.32*j,.58,0,.066,.98,.065);
      }
    }
    band.taper(0x354c49,0,3.94,0,4.38,1.55,1.08);
    band.taper(iron,0,5.02,0,1.48,1.48,.49);
    band.taper(0x49625d,0,5.51,0,1.86,.1,1.22);
    band.taper(brass,0,6.73,0,.11,.045,.56);
    band.taper(light,0,3.18,0,.39,.21,.58,8,true);
  }
  // The stepped granite obelisk faces Church Street.
  {
    const m=base(926,-61.7,.16);
    m.solid(0,0,2,2,6.17);
    for(let k=0;k<3;k++) m.box(k%2?0x847163:0xa5998c,0,-.4,0,7-k,.62+k*.16,6-k);
    m.box(0x655949,0,.54,0,1.82,1.65,1.82);
    m.box(0x433d32,0,1.99,0,2,.21,2);
    m.taper(0x8c8070,0,2.2,0,1.06,.58,3.81,4);
    m.taper(0x776c60,0,6.01,0,.58,0,.52,4);
    for(let i=0;i<4;i++) m.move(0,0,0,i*PI/2).box(brass,0,.85,.935,.77,.83,.08);
    // Gollan memorial clock in its low hedge.
    const cl=base(887.5,-141.1,.142);
    cl.solid(0,0,1.3,1.3,5.78);
    cl.box(0xd9c9af,0,-.33,0,5.7,.57,5.7);
    cl.box(stone,0,.24,0,1.32,5.53,1.32);
    for(let i=0;i<4;i++) {
      const side=cl.move(0,0,0,i*PI/2);
      side.box(0x4d663a,0,.23,2.37,5,.5,.49);
      side.box(0x67483c,0,1.45,.68,.87,1.02,.065);
      side.box(light,0,4.51,.672,1.06,1.05,.05,true);
      side.box(shadow,0,4.79,.72,.08,.27,.045);
      side.box(shadow,.18,5,.72,.4,.07,.045);
    }
  }
  function palm(x,z,k) {
    const f=base(x,z),h=k<14 ? 10.4+random()*2.5 : 12+random()*5, spread=k<14?3.9:3.07;
    f.taper(0x715338,0,-.4,0,.58,.31,h+.4,7);
    f.taper(0x594934,0,h-1.78,0,.35,.81,1.78,7);
    const count=low?11:19;
    for(let j=0;j<count;j++) {
      const frond=f.move(0,h,0,j*2.39996+random()*.34);
      const length=spread*(.82+random()*.35), droop=(j/count)**1.4;
      const c=[0x5c772d,0x769747,0x495f2b,0x7e9838,0x365d2d][j%5];
      const n=low?2:4;
      const vein=(u,s)=>{
        const w=(u===0||u===1) ? .015 : sin(u*PI)*.58;
        const height=2.5*sin(u*1.84)-droop*5.7*u*u;
        return frond.p(s*w,height-Math.abs(s)*w*.86,length*u*(.52+.62*droop));
      };
      for(let j=0;j<n;j++) {
        const a=j/n,b=(j+1)/n;
        if(low)face(c,vein(a,-1),vein(b,-1),vein(b,1),vein(a,1));
        else for(const s of [-1,1])face(c,vein(a,0),vein(b,0),vein(b,s),vein(a,s));
      }
    }
  }
  palms.forEach(([x,z],i)=>palm(x,z,i));
  function fig(x,z,r) {
    const f=base(x,z);
    f.taper(0x655342,0,-.35,0,r*.16,r*.08,r*1.5,6);
    for(let k=0;k<(low?4:7);k++){
      const radius=r*(k ? .43+random()*.32 : .82), y=(k?1.16+random()*.49:1.76)*r;
      const a=k*2.399, m=f.move(k?cos(a)*r*.61:0,y,k?sin(a)*r*.61:0,a);
      const col=[0x36552c,0x5c773d,0x456433,0x4f713d][k%4];
      // The trunk is solid. The canopy brushes past the animal.
      m.taper(0x2a492c,0,-radius*.79,0,radius*.22,radius,radius*.8,6,false,false,false);
      m.taper(col,0,radius*.01,0,radius,radius*.73,radius*.48,6,false,false,false);
      m.taper(col,0,radius*.49,0,radius*.73,.1,radius*.35,6,false,true,false);
    }
  }
  figs.forEach(row=>fig(...row));
  for(const row of [[746,-117,3.6],[755,-98,4.7],[769,-91,3.2],[784,-102,3.3],[792,-124,3.5],[796,-137,2.9]])fig(...row);
  function lamp(x,z) {
    const f=base(x,z);
    f.taper(iron,0,-.25,0,.16,.067,4.9,5);
    f.taper(iron,0,4.49,0,.16,.31,.22,6);
    f.taper(0xffe3ae,0,4.71,0,.25,.34,.57,6,true);
    f.taper(iron,0,5.28,0,.43,.042,.31,6);
  }
  for(const [x,z] of [[822,-148],[843,-115],[858,-88],[873,-85],[885,-101],[912,-119],[930,-122],
    [840,-72],[821,-59],[802,-45],[880,-70],[898,-45],[915,-27],[915,-78],[785,-119],[755,-126]]) lamp(x,z);
  if(!low) for (const [x,z] of [[913,-118],[900,-110],[842,-73],[817,-56],[881,-69]]) {
    const f=base(x,z,-.59);
    f.box(iron,0,.46,0,2.3,.14,.62);
    f.box(copper,0,.55,-.29,2.3,.44,.12);
    for (const s of [-1,1])f.box(iron,s*.94,-.13,0,.105,.61,.5);
  }
  function batch(data,material,name) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(data.p,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(data.c,3));
    data.p = data.c = null;
    if (!material.isMeshBasicMaterial) geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,material);
    mesh.name=name; group.add(mesh);
  }
  const props={vertexColors:true,side:T.DoubleSide};
  const lit=new T.MeshBasicMaterial(props);
  batch(masonry,new T.MeshLambertMaterial(props),'Stone, copper and the palm avenue');
  batch(lanterns,lit,'Lancets, clerestory, clock and lanterns');
  const update=night=>lit.color.setScalar(.21+night*1.81);
  update(0);
  function ground(x,z) {
    if(x<791 || x>941 || z<-158 || z>-15) return;
    for(let i=0;i<4;i++) {
      const [a,b]=lawn[i],[c,d]=lawn[(i+1)%4];
      if((c-a)*(z-b)-(d-b)*(x-a)<0)return;
    }
    return H(x,z)+.18;
  }
  return {group,colliders,update,ground};
}
