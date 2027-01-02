import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

// All coordinates are in the miniature scene's units. The local origin is at
// the centre of the footprint, the surface of the blanket is y=0, front is +Z.
// Batched vertex-coloured surfaces keep a whole picnic down to a few draws.
const {sin,cos,PI,abs} = Math, TAU = 2*PI;
const color = v => new T.Color(v);
const tint = (v,k) => color(v).multiplyScalar(k);
const mix = (a,b,k) => color(a).lerp(color(b),k);
const polar = (t,y,r) => [r*sin(t),y,r*cos(t)];

function sculpt(name) {
  const group = new T.Group();
  group.name = name;
  const batches = new Map();
  function surface(n,m,sample,closed=true,finish='matte') {
    if(!batches.has(finish)) batches.set(finish,{pos:[], rgb:[], ix:[]});
    const {pos,rgb,ix} = batches.get(finish), width = closed ? n : n+1;
    const offset = pos.length/3;
    for(let j=0;j<=m;j++) for(let i=0;i<width;i++){
      const [x,y,z,c] = sample(i/n,j/m,i,j);
      pos.push(x,y,z);
      const col = c.isColor ? c : color(c);
      rgb.push(col.r,col.g,col.b);
      if(j===m || i===n) continue;
      const a = offset + j*width+i, b = offset+j*width+(i+1)%width;
      ix.push(a,b,a+width,b,b+width,a+width);
    }
  }
  // List the visible profile from base to top. When a cap is needed, wind
  // the final row back towards the axis to give the face upward normals.
  function turn(rows,n=28,finish='matte',bend=null) {
    surface(n,rows.length-1,(u,v,i,j)=>{
      const [y,r,c] = rows[j], t = u*TAU;
      return bend ? bend(t,y,r,c,i,j) : [...polar(t,y,r),c];
    },true,finish);
  }
  function ell(x,y,z,a,b,d,c,rot=0,n=10,m=6,finish='matte') {
    surface(n,m,(u,v)=>{
      const t=u*TAU,l=(v-.5)*PI,X=a*sin(t)*cos(l),Y=b*sin(l);
      return [x+X*cos(rot)-Y*sin(rot),y+Y*cos(rot)+X*sin(rot),z+d*cos(t)*cos(l),c];
    },true,finish);
  }
  function finish() {
    for(const [key,{pos,rgb,ix}] of batches){
      const g = new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      g.setIndex(ix);
      g.computeVertexNormals();
      const steel = key==='steel';
      const mat = new T.MeshStandardMaterial({
        vertexColors:true,side:T.DoubleSide,
        roughness:steel ? .32 : key==='gloss' ? .26 : .76,
        metalness:steel ? .58 : 0
      });
      const mesh = new T.Mesh(g,mat);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
  return {surface,turn,ell,finish};
}

function apple(){
  const {surface,turn,finish}=sculpt('Orchard apple');
  turn([
    [.08,0,0x651e1e],[.01,.49,0x981323],[.06,.69,0xae1124],[.24,.92,0xc91327],
    [.6,1.13,0xdf132a],[1.05,1.29,0xea1625],[1.44,1.34,0xed1920],[1.8,1.32,0xf72b1c],
    [2.08,1.22,0xfd3722],[2.26,1.07,0xff4925],[2.39,.83,0xff5526],[2.42,.62,0xff5928],
    [2.38,.44,0xff7030],[2.24,.27,0xf7852c],[2.12,.11,0xca571c],[2.11,0,0x713212]
  ],40,'gloss',(t,y,r,c)=>{
    const f=cos(5*t+.4*y);
    return [...polar(t,y+f*r*(y>2?.049:.012), r*(1+.013*f)),tint(c,.96+.05*sin(t*8+y)+.045*cos(t*13))];
  });
  turn([[2.07,.085,0x5c2b14],[2.45,.069,0x754024],[2.73,.074,0x73401c],[2.92,.09,0x835125],[2.93,.077,0xc49456],[2.93,0,0xe4a757]],9,'matte',
    (t,y,r,c)=>[sin(t)*r-.22*(y-2.08)**2,y,r*cos(t),c]);
  // Folded central rib, broad blade and asymmetric curved tip
  surface(12,6,(u,v,i,j)=>{
    const h=sin(u*PI), w=(v-.5)*h;
    return [-.1+u*1.38,2.59+.28*u+.23*h+.19*abs(w)+.37*w,
      .16*h-.81*w, j===3?0xcbe04c : tint(j<3?0x4ea42d:0x7fbe29,.65+.42*u)];
  },false);
  return finish();
}

function orange(){
  const {surface,turn,finish}=sculpt('Valencia orange');
  // Centre the hemisphere on the cut plane then tip it forward.
  const pos=(t,y,r,c)=>{
    const x=sin(t)*r,z=cos(t)*r,a=.38;
    return [x,1.50+y*cos(a)-z*sin(a),z*cos(a)+y*sin(a),c];
  };
  turn([
    [-1.50,0,0xd65809],[-1.47,.3,0xe96702],[-1.343,.668,0xec6900],[-1.09,1.03,0xf27900],
    [-.8,1.27,0xfc8900],[-.4,1.44,0xff9700],[-.16,1.49,0xffa112],[-.02,1.5,0xffa619],
    [0,1.49,0xffad18],[.001,1.43,0xffb726],[.006,1.418,0xffecb0],[.01,1.30,0xfff5bc],[.016,0,0xffdf85]
  ],40,'matte',pos);
  for(let k=0;k<10;k++){
    surface(8,5,(u,v,i,j)=>{
      const edge=j===0||j===5||i===0||i===8;
      const r=[1.32,1.29,1.07,.72,.24,.13][j], slice=TAU/10;
      const t=(k+u)*slice+(.5-u)*.04/r;
      return pos(t,edge?.019:.053,r-(j===0?.05*abs(2*u-1):0),
        edge?0xffbe38:tint(i%2?0xff7b04:0xff9510,.94+.06*cos(k*17+i+j)));
    },false,'gloss');
    // Slender pips and juice highlights
    for(let l=0;l<3;l++){
      const t=TAU*(k+.21+.25*l)/10, r=.7+.4*cos(14*k+3*l);
      surface(2,2,(u,v)=>{
        const w=sin(v*PI)*(.03+.007*l);
        return pos(t+(u-.5)*w/r,.058+sin(PI*u)*sin(PI*v)*.015,r+.14-.22*v,l===0?0xffea88:0xffc942);
      },false,'gloss');
    }
  }
  return finish();
}

function thermos(){
  const {surface,turn,finish}=sculpt('Mountain flask');
  const silver=0xd5e6ed, shadow=0x778b92, navy=0x164955, jade=0x1eafa5, cream=0xffefc2;
  turn([[.23,.94,navy],[.38,.965,navy],[.4,.98,0x18787d],[.5,.98,0x189188],
    [.55,.98,cream],[.61,.98,cream],[.63,.98,jade],[3.88,.98,jade],[3.93,.98,cream],
    [4,.98,cream],[4.04,.98,0x188c8a],[4.14,.97,0x1c8e8b],[4.32,.85,navy],[4.5,.68,navy]],36,'gloss');
  turn([[0,0,shadow],[0,.91,shadow],[.05,.985,silver],[.11,1,silver],[.3,1,silver],[.33,.996,shadow],[.37,.95,silver]],36,'steel');
  turn([[4.16,.961,silver],[4.21,.97,silver],[4.29,.925,silver],[4.42,.81,shadow],[4.54,.75,shadow],
    [4.6,.8,silver],[4.68,.96,silver],[4.73,.978,silver],[5.71,.958,silver],[5.87,.924,silver],
    [5.94,.84,silver],[5.99,.71,silver],[6,.64,shadow],[5.96,.56,silver],[5.96,0,silver]],36,'steel');
  turn([[4.31,.9,navy],[4.34,.925,navy],[4.46,.834,navy],[4.51,.834,0x112e3d],[4.54,.875,navy],[4.58,.875,navy],[4.63,.925,navy],[4.65,.913,navy]],36);
  turn([[4.84,.981,navy],[4.9,.996,navy],[5.2,.986,navy],[5.26,.97,navy]],64,'matte',
    (t,y,r,c,i)=>[...polar(t,y,r+(i%2)*.026),i%2?0x15626a:c]);
  // Inlaid evergreen, mountain and sun motif on a curved enamel roundel.
  function decal(x,y,r,c){return [...polar(x,2.33+y,r),c]}
  for(const side of [0,PI]){
    function disk(x,y,w,r,c){
      surface(32,4,(u,v)=>decal(side+x+sin(TAU*u)*(1-v)*w,y+cos(TAU*u)*(1-v)*w,r,c));
    }
    function peak(x,y,w,h,r,c){
      surface(6,1,(u,v)=>decal(side+x+(u-.5)*(1-v)*w,y+v*h,r,c),false);
    }
    disk(0,0,.738,.988,cream);
    disk(0,0,.7,.993,navy);
    disk(.18,.19,.27,1.001,0xffb321);
    peak(-.17,-.22,.83,.68,1.008,cream);
    peak(.21,-.22,.65,.48,1.012,0xa4deca);
    for(let i=-2;i<=2;i++){
      const y=-.48+i*i*.047;
      peak(i*.18,y,.245,.4-i*i*.042,1.019,0x249d83);
      peak(i*.18,y+.11,.22,.39-i*i*.055,1.025,0x249d83);
    }
  }
  return finish();
}

function cup(){
  const {surface,turn,ell,finish}=sculpt('Daisy lemonade');
  const cream=0xfff3d3, pink=0xf65547;
  turn([[0,0,0xe5c49c],[0,.72,0xe5c49c],[.035,.75,cream],[.09,.75,cream],[.115,.74,pink],[.20,.747,pink],
    [.22,.749,cream],[.28,.754,cream],[.30,.756,pink],[2.31,.939,pink],[2.33,.94,cream],
    [2.39,.946,cream],[2.41,.949,pink],[2.49,.955,pink],[2.52,.984,cream],[2.56,1,cream],
    [2.606,.992,cream],[2.63,.965,cream],[2.631,.94,cream],[2.596,.914,cream],[2.46,.91,0xf1d6ad],[1.96,.847,0xe1ac6c]],36);
  turn([[2.17,.89,0xff8a0a],[2.19,.85,0xffc422],[2.185,0,0xffbd12]],36,'gloss');
  for(let k=0;k<4;k++){
    const angle=k*PI/2;
    for(let l=0;l<=8;l++){
      const t=TAU*l/8;
      surface(l===8?16:9,2,(u,v)=>{
        const a=TAU*u, x=(l===8?0:.39)+cos(a)*(1-v)*(l===8?.204:.252),y=sin(a)*(1-v)*(l===8?.18:.115);
        const h=1.31+x*sin(t)+y*cos(t);
        return [...polar(angle+x*cos(t)-y*sin(t),h,.741+.091*h+(l===8?.017:.008)),l===8?0xffbc18:cream];
      });
    }
    const p=polar(angle+.2,2.19,.59);
    ell(...p,.12,.045,.1,0xffe483,0,8,4,'gloss');
  }
  return finish();
}

function sandwich(){
  const {surface,ell,finish}=sculpt('Picnic sandwich');
  // Rounded triangular contour with extra samples along the long cut edges.
  const vertices=[[-1.8,1.8],[1.8,1.8],[0,-1.8]];
  function corner(u){
    const k=Math.floor(u*3), f=u*3-k;
    const a=vertices[(k+2)%3], b=vertices[k], c=vertices[(k+1)%3];
    const t=Math.min(1,f*4), s=.045;
    const A=(1-t)**2*s, C=t*t*s+Math.max(0,(f-.25)/.75)*(1-2*s);
    return [0,1].map(i=>a[i]*A+b[i]*(1-A-C)+c[i]*C);
  }
  function layer(rows,wave=0,angle=0){
    surface(48,rows.length-1,(u,v,i,j)=>{
      const [x,z]=corner(u), [y,r,c]=rows[j], f=TAU*u;
      const w=wave*(.6*sin(9*f)+.5*cos(14*f)+.28*sin(17*f)), s=r*(1+w*.27);
      const h=y+.016*sin(f*4)*r*(r<.9?0:1)+w*r;
      return [(x*cos(angle)+z*sin(angle))*s,h,(z*cos(angle)-x*sin(angle))*s,tint(c,r<.91?1:.96+.045*sin(18*f+.1))];
    });
  }
  for(let k=0;k<2;k++){
    const h=.016+k*.988;
    layer([[h,0,0xe19c4c],[h,.92,0xd08034],[h+.028,.99,0xb86328],[h+.093,1,0xd78132],
      [h+.26,1,0xe49138],[h+.332,.986,0xf1a647],[h+.377,.94,0xda7d2f],
      [h+.379,.925,0xffd688],[h+.388,.894,0xffebbe],[h+.394,.82,0xffe5ae],[h+.394,0,0xffe7b5]],0,k?.024:-.014);
  }
  layer([[.335,0,0x478519],[.354,1.022,0x5ba21f],[.421,1.035,0xa8d538],[.5,.7,0x6b9b18],[.5,0,0x5a9319]],.092,-.028);
  layer([[.427,0,0x41812a],[.45,1.044,0x71bc26],[.501,1.044,0xb8db3e],[.57,.66,0x7cb51f],[.56,0,0x679421]],-.1,.048);
  layer([[.526,0,0x862a19],[.53,.92,0x921c17],[.582,.995,0xde2220],[.709,.997,0xfd391c],[.754,.96,0xff6650],[.754,0,0xf13922]],.036);
  layer([[.766,0,0xe47f16],[.753,1.008,0xff9f02],[.842,1.012,0xffbd11],[.852,.986,0xffde44],[.854,0,0xffce2f]],.064,-.092);
  layer([[.83,0,0x9f472f],[.835,.96,0x912e29],[.878,1,0xcd4733],[.909,.945,0xff9f81],[.918,.99,0xe76654],[1.027,.999,0xf5a08b],[1.036,.89,0xcc5b4a],[1.046,0,0xd3705e]],.044,.007);
  // Sesame seeds and baked crumbs scattered deterministically near the crust
  for(let i=0;i<40;i++){
    const s=.175+.58*abs(sin(i*12));
    const [x,z]=corner((i*.618)%1), r=i%3?.037:.067;
    ell(x*s,1.401,z*s,r,.009,r*.55,i%3?0xf1c784:0xfff1cd,0,6,3);
  }
  return finish();
}

function basket(){
  const {surface,ell,finish}=sculpt('Willow hamper');
  // Distance samples along a rounded rectangle. The side runs use the same
  // pitch as the rounded corners so each plait has roughly the same width.
  const pitch=48;
  function rim(u,y,delta,c){
    const half=(u*2)%1, sign=u<.5?1:-1;
    const d=half*24, radius=.51+delta;
    const scale=1-.023*Math.max(0,3.65-y);
    let x,z;
    if(d<14){ x=(d/7-1)*2.87; z=1.375+radius }
    else if(d<16){const a=(d-14)*PI/4; x=2.87+radius*sin(a); z=1.375+radius*cos(a)}
    else if(d<22){x=2.87+radius; z=(1-(d-16)/3)*1.375}
    else {const a=(d-22)*PI/4; x=2.87+radius*cos(a); z=-1.375-radius*sin(a)}
    return [x*scale*sign,y,z*scale*sign,c];
  }
  function binding(y,h,d,c=0xd99043){
    const rows=[[0,-.105,.46],[.11,-.014,.72],[.47,0,.95],[.86,-.021,1.12],[1,-.09,.77]];
    surface(48,4,(u,v,i,j)=>{
      const [a,b,k]=rows[j];
      return rim(u,y+a*h,d+b,tint(c,k*(.986+.05*cos(i*7))));
    });
  }
  surface(48,3,(u,v,i,j)=>{
    const [y,d]=[[.04,-.105],[.11,-.087],[4.025,-.087],[4.031,-.41]][j];
    return rim(u,y,d,0x7c3617);
  });
  // Golden vertical stakes pass alternately in front of and behind each reed.
  for(let k=0;k<pitch;k++) {
    surface(3,2,(u,v,i)=>rim((k+.56*(u-.5)+pitch)/pitch,.18+v*3.28,
      i===0||i===3?-.001:.042,tint(0xe89747,(i===0||i===3?.75:1)*(.92+.09*sin(k*2)))),false);
  }
  for(let row=0;row<13;row++){
    const base=tint(row%3?0xe3a052:0xecaa53,.9+.09*sin(14*row));
    surface(pitch*2,3,(u,v,i,j)=>{
      const hump=cos(PI*(u*pitch+row));
      const offset=[-.053,.016,.015,-.017][j]+.075*hump;
      return rim(u,.245+(row+v*.967)*.226,offset,tint(base,[.61,.85,1.1,.87][j]*(.9+.134*hump)));
    });
  }
  binding(0,.225,.105,0xcd8036);
  binding(.19,.131,.095);
  binding(3.085,.15,.098);
  binding(3.21,.204,.113);
  binding(3.415,.12,.036,0x713915);
  binding(3.5,.237,.104,0xad6126);
  binding(3.737,.18,.081);
  binding(3.893,.206,.107,0xefaa55);
  // Woven lid in parallel slats with a rounded perimeter.
  for(let i=0;i<18;i++){
    const x=-3.3+i*6.6/18;
    surface(3,4,(u,v,k)=>{
      const a=x+u*6.6/18, b=(v*2-1)*(1.87-.17*Math.max(0,abs(a)-2.87)/.43);
      const d=sin(PI*u);
      return [a,4.046+.04*d+.094*cos(a*.44)*cos(b*.8),-b,tint(i%2?0xc87a31:0xd38b39,.75+.22*d)];
    },false);
  }
  // Two russet leather straps, with a brass tongue and stitched edges.
  for(const sign of [-1,1]){
    const x=sign*1.63;
    const edge=[[2.282,1.978,.12],[2.342,1.98,.207],[3.16,2.018,.2],[3.32,2.053,.2],[3.7,2.025,.2],[4.049,2.025,.2],[4.17,1.904,.2],[4.242,0,.20],[4.17,-1.904,.2],[4.049,-2.025,.2],[3.75,-2.025,.2],[3.32,-2.05,.2],[2.62,-2.014,.2],[2.57,-2.014,.135]];
    surface(6,edge.length-1,(u,v,i,j)=>{
      const [y,z,w]=edge[j];
      return [x+(u*2-1)*w,y,z,i===0||i===6?0x612a19:i===1||i===5?0xbd5f31:0x8f3920];
    },false);
    const brass=0xffbf42;
    for(const a of [-1,1]){
      ell(x+a*.231,2.94,2.046,.048,.288,.052,brass,0,8,5,'steel');
      ell(x,2.94+.223*a,2.046,.266,.044,.048,brass,0,8,5,'steel');
    }
    ell(x,3.054,2.056,.029,.16,.038,brass,0,8,5,'steel');
    for(const h of [2.48,3.67])ell(x,h,h>3?2.015:1.991,.073,.072,.046,brass,0,8,5,'steel');
    ell(sign*3.425,3.73,0,.12,.31,.27,0x88311c);
    ell(sign*3.53,3.73,0,.09,.108,.11,brass,0,8,5,'steel');
  }
  // Curved bentwood handle with a leather hand grip.
  function arch(u,v,r,c){
    const a=PI*v, t=TAU*u;
    return [(3.444+r*cos(t))*cos(a),3.73+(2.886+r*cos(t))*sin(a),r*sin(t),c];
  }
  surface(10,30,(u,v,i)=>arch(u,v,.147,tint(0xe2a057,.82+.2*cos(i*7))));
  surface(12,28,(u,v,i,j)=>arch(u,.39+.22*v,.197+.006*(j%2),j===0||j===28?0xd98f30:j%2?0x7e321c:0x9f4526));
  // Cloth napkin folded into the front seam.
  surface(18,11,(u,v,i,j)=>{
    const a=TAU*u, f=sin(a*3+.5*v)+.6*sin(a*2), edge=.17*sin(a)+.22*u;
    const y=1.955+edge+Math.min(v*1.099,1)*(3.468-1.955-edge);
    const z=2.153+.115*f*(1-v*.66)-.054*v-(j===11?.183:0);
    return [(u-.5)*(2.166-.365*v)-.218+.215*v,y,z,
      tint(i===2||i===15||j===1||j===3?0x489db7:0xfffce3,.9+.094*f)];
  },false);
  return finish();
}

// Repeated props share their geometries and materials while retaining
// independent positions, rotations and overall scales.
export function makeProps(){
  function reusable(factory){
    let source;
    return ()=> (source ??= factory()).clone();
  }
  return {
    basket:reusable(basket), apple:reusable(apple), thermos:reusable(thermos),
    sandwich:reusable(sandwich), orange:reusable(orange), cup:reusable(cup)
  };
}
