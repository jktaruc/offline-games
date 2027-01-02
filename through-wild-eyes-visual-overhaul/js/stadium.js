// CommBank Stadium. Local metres fitted to the outer roof and pitch of
// OpenStreetMap relation 9487753 (ways 683932191/190), © OpenStreetMap
// contributors, ODbL. The roof profile, tiers and lights are approximations.
// References: Populous AD_4.01.002 and WSS External Lighting, SSD-8175.
// Triangulated roof trusses sit ABOVE the fabric. No external floodlight towers.
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {solidBeam} from './riverfront.js?v=7f26312366';

const { abs, max, min, sin, cos, PI } = Math;
const X = 466.6, Z = -156.5, C = 4 / Math.sqrt(17), S = C / 4;
const world = (x, z) => [X + C * x - S * z, Z + S * x + C * z];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const shift = (a, y) => [a[0], a[1] + y, a[2]];
const inside = (x, z) => max(0, abs(x) - 42) ** 2 + max(0, abs(z) - 68) ** 2 <= 46 ** 2;

// Concentric rounded rectangles. The same stations run up the two tiers,
// through the aperture and out to the tips of the long radial trusses.
function stations() {
  const points = [];
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2, u = i < 2 ? 1 : -1, v = i === 1 || i === 2 ? 1 : -1;
    const count = i % 2 ? 8 : 14;
    for (let n = 0; n < count; n++) {
      const t = 1 - 2 * n / count;
      points.push([i % 2 ? t * u : u, i % 2 ? v : t * v, cos(a), sin(a)]);
    }
    for (let k = 0; k < 5; k++) {
      const theta = a + PI * k / 10;
      points.push([i % 2 ? -u : u, i % 2 ? v : -v, cos(theta), sin(theta)]);
    }
  }
  return points;
}

// One indexed batch. Linear irradiance is stored alongside the daylight
// albedo. The sun, fog and the game's exposure still apply to the result.
function structure(light) {
  const position = [], color = [], lit = [], seats = [], index = [];
  const palette = new Map();
  function quad(a, b, c, d, hex, intensity = 0, rows = 0) {
    const i = position.length / 3;
    const tint = palette.get(hex) || new T.Color(hex);
    palette.set(hex, tint);
    let k = 0;
    for (const p of [a, b, c, d]) {
      const strength = typeof intensity === 'number' ? intensity : intensity[k++];
      position.push(...p);
      color.push(tint.r, tint.g, tint.b);
      lit.push(strength);
    }
    seats.push(0, 0, rows ? 1 : 0, 0, rows ? 1 : 0, rows, 0, rows);
    index.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  // Three-sided steel tubes. The geometry always has an uninterrupted silhouette.
  function strut(a, b, radius, hex, power = .04) {
    const axis = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const up = new T.Vector3(0, 1, 0);
    if (abs(axis.y) > .98) up.set(1, 0, 0);
    const r = up.cross(axis).normalize().multiplyScalar(radius);
    const side = (p, v) => [p[0] + v.x, p[1] + v.y, p[2] + v.z];
    for (let k = 0; k < 3; k++) {
      const s = r.clone().applyAxisAngle(axis, 2 * PI / 3);
      quad(side(a, r), side(b, r), side(b, s), side(a, s), hex, power);
      r.copy(s);
    }
  }
  function mesh() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
    g.setAttribute('power', new T.Float32BufferAttribute(lit, 1));
    g.setAttribute('section', new T.Float32BufferAttribute(seats, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    const material = new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide});
    material.onBeforeCompile = shader => {
      shader.uniforms.stadiumNight = light;
      shader.vertexShader = 'attribute float power; attribute vec2 section; varying vec3 sectionLight;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nsectionLight=vec3(section,power);');
      shader.fragmentShader = 'uniform float stadiumNight; varying vec3 sectionLight;\n' +
        shader.fragmentShader.replace('#include <color_fragment>', `
          #include <color_fragment>
          // Seat backs, concrete stairways and entrances. Fade sub-pixel rows
          // to their mean colour instead of aliasing on long approaches.
          vec2 row = sectionLight.xy * vec2(17.,1.);
          vec2 footprint = fwidth(row);
          if (sectionLight.y > 0.) {
            float edge = min(row.x,17.-row.x);
            float noise = fract(sin(dot(floor(row),vec2(47.7,8.1)))*132.18);
            float seat = (.38 + .75*step(.15,fract(row.y))*step(.09,fract(row.x))) * (.6 + noise*.8);
            float farRow = smoothstep(.45,1.35,max(footprint.x,footprint.y));
            vec3 detail = diffuseColor.rgb * seat;
            if(edge < .95) detail = vec3(.28,.29,.29) * (.8+.2*fract(row.y*2.));
            if(edge < 2. && row.y < 4.) detail = vec3(.008);
            diffuseColor.rgb = mix(detail, diffuseColor.rgb, farRow);
          }`).replace('#include <emissivemap_fragment>', `
          #include <emissivemap_fragment>
          // Negative power selects amber entrance uplights.
          vec3 tint = sectionLight.z < 0. ? vec3(1.,.66,.29) : vec3(.93,.98,1.);
          totalEmissiveRadiance += diffuseColor.rgb * tint * stadiumNight * abs(sectionLight.z);`);
    };
    const m = new T.Mesh(g, material);
    m.name = 'stadium-bowl';
    return m;
  }
  return {quad, strut, mesh};
}

// Depth-tested soft glare, under the leading edge only. Each LED array is
// aimed inwards. Looking at its shielded back produces no billboard glow.
function glare(lamps, light) {
  const pos = [], aim = [], uv = [], idx = [];
  for (const [p, dir] of lamps) {
    const i = pos.length / 3;
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      pos.push(...p); aim.push(...dir); uv.push(s, t);
    }
    idx.push(i, i+1, i+2, i+2, i+1, i+3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('aim', new T.Float32BufferAttribute(aim, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    side: T.DoubleSide, forceSinglePass: true, uniforms: {night: light},
    vertexShader: `
      attribute vec3 aim;
      varying vec2 q;
      varying float facing;
      void main(){
        vec4 p = modelViewMatrix * vec4(position,1.);
        float angle = dot(normalize(mat3(modelViewMatrix)*aim),normalize(-p.xyz));
        facing = smoothstep(-.29,.77,angle) * (1.-smoothstep(250.,700.,length(p.xyz)));
        q = uv;
        p.xy += uv * vec2(10.,7.) * clamp(-p.z*.1,.05,1.);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      uniform float night;
      varying vec2 q;
      varying float facing;
      void main(){
        float d = dot(q,q);
        float falloff = .18*exp(-5.*d) + .46*exp(-30.*d) + .25*exp(-9.*q.x*q.x-240.*q.y*q.y);
        gl_FragColor = vec4(.8,.92,1.,night*facing*falloff);
      }`,
  });
  const mesh = new T.Mesh(g,m);
  mesh.name = 'stadium-floodlights';
  return mesh;
}

export function createStadium({H, low = false, extra}) {
  const group = new T.Group();
  group.name = 'commbank-stadium';
  // The real bowl is sunk into its site. Place our pitch above the highest
  // sampled point under the plinth so the unmodified park DEM cannot pierce it.
  let deck = H(X,Z);
  for (let x = -88; x <= 88; x += 4) for (let z = -114; z <= 114; z += 4)
    if (inside(x,z)) deck = max(deck, H(...world(x,z)));
  deck += .55;
  group.position.set(X, deck, Z);
  group.rotation.y = -Math.atan(.25);
  function ground(x,z) {
    const dx = x-X, dz = z-Z;
    if (abs(dx)>118 || abs(dz)>138) return;
    const u = abs(C*dx+S*dz), v = abs(C*dz-S*dx);
    const r = Math.hypot(max(0, u-42), max(0, v-68));
    if (r<=46) return deck;
    // Follow the four concrete steps and the apron drawn around the
    // bowl. Sampling bare terrain here left feet buried in the plinth.
    if (r>=58) return;
    const land = H(x,z);
    if (r<51.9) return max(land,deck-.09-.22*Math.floor((r-45.7)/1.55));
    return max(land,T.MathUtils.lerp(deck-.96,land-.22,(r-51.9)/6.1));
  }
  const light = {value: 0}, lamps = [], colliders = [];
  const {quad,strut,mesh} = structure(light);
  const point=([u,y,v])=>{
    const [x,z]=world(u,v);
    return [x,deck+y,z];
  };
  // The exterior supports sit outside the seating bowl. Use the same
  // endpoints as the steel tubes, leaving openings between the diagonals.
  function support(a,b,r,colour,power) {
    strut(a,b,r,colour,power);
    if(extra)solidBeam(extra,point(a),point(b),r*2,r*2,r,2.6,6);
  }
  const steel = 0x58616a, rail = 0xc5cfd1, dark = 0x28303c, stone = 0x7b8388;
  const collider = (corners, top, bottom) => {
    const poly = corners.map(([x,,z]) => world(x,z));
    colliders.push(bottom == null ? {poly,top: deck+top} : {poly,top: deck+top,bottom: deck+bottom});
  };
  const ring = stations();
  const at = ([u,v,a,b], r, y, span=35.5) => [u*span+a*r,y,v*(span+26)+b*r];
  for (let i=0; i<ring.length; i++) {
    const one = ring[i], two = ring[(i+1)%ring.length];
    const A = (r,y,span) => at(one,r,y,span), B = (r,y,span) => at(two,r,y,span);
    const band = (a,b,y,z,color,power,rows=0) => quad(A(a,y),B(a,y),B(b,z),A(b,z),color,power,rows);
    const west = one[2]<-.99 && two[2]<-.99;
    const straight = abs(one[2]-two[2])<.01 && abs(one[3]-two[3])<.01;
    const baseA = A(46,0,42), baseB = B(46,0,42);
    quad(baseA,baseB,shift(baseB,-10),shift(baseA,-10),stone,.065);
    quad(baseA,baseB,B(4,0),A(4,0),0x898889,.16);
    // Splayed terraces, a recessed circulation ring and west-side boxes.
    band(4,4,0,1.1,0x193b49,.37);
    band(4,16,1.1,7.2,i%5===1 ? 0x94989c : 0x595e65,[.84,.84,.5,.5],15);
    band(16,18,7.2,7.2,stone,.32);
    band(18,18,7.2,10.2,0x232b35,.14);
    band(17,17,9.4,10.25,i%6===1 ? 0xe4b644 : 0x547e97,.58);
    if (west) {
      for(let k=0;k<3;k++) {
        const y=10.2+4.45*k;
        band(17,17,y,y+3.55,0x374550,.23);
        band(16.82,16.82,y+1,y+2.65,i%3===k ? 0xd8b47c : 0x7196a4,.45);
        band(16.6,16.6,y+3.5,y+4.45,rail,.29);
        strut(A(16.85,y),A(16.85,y+4.45),.17,steel);
      }
      band(17,36,23.55,23.55,dark,.05);
    } else {
      band(17,36,10.2,23.55,i%6===2 ? 0x9ca1a7 : 0x484f5b,[.47,.47,.14,.14],24);
      band(36,36,23.55,24.7,steel,.12);
    }
    band(36,36,0,23.55,dark,.07);
    for(let k=0;k<3;k++) {
      const y=2+k*6;
      // Recessed glazing, lit concourses and the horizontal louvres.
      const entry = k === 0 && i % 3 === 0;
      const warm = entry || i % 4 === k;
      const pane = warm ? 0xc6c4ac : 0x5c7785;
      band(36.3,36.3,y,y+2.9,pane,warm ? -.58 : .33);
      if (entry) band(36.4,36.4,.02,y,0x455361,-.64);
      if (!low) for (const t of [.02,.5]) {
        strut(mix(A(36.5,y),B(36.5,y),t),mix(A(36.5,y+2.9),B(36.5,y+2.9),t),.105,dark);
      }
      if (!low) for (let j=0; j<3; j++)
        band(40,40,y+j*.9,y+j*.9+.24,steel,.14);
      band(36,40,y+2.9,y+2.9,stone,.12);
      band(40,40,y+2.9,y+3.75,steel,.13);
      band(40,40,y+2.7,y+2.9,rail,-.74);
    }
    // Cantilevered curved canopy, folded radial panels, upper Warren
    // trusses, and the two arms of each exterior diagonal support.
    const lip = A(4,29.4), lipB = B(4,29.4);
    const knee = A(34,27.8), kneeB = B(34,27.8);
    const tip = A(45.5,28.9,41.8), tipB = B(45.5,28.9,41.8);
    const ridge = shift(knee,5.5);
    const wash = one[2]>.6 || one[3]<-.6 ? -.64 : -.23;
    const roof = i%2===0 ? 0xd7dce1 : 0xeceeea;
    quad(lip,lipB,kneeB,knee,roof,[.41,.41,.055,.055]);
    quad(knee,kneeB,tipB,tip,roof,[.055,.055,.13,.13]);
    // Amber light on the underside, cool light on the inner edge.
    quad(shift(knee,-.12),shift(kneeB,-.12),shift(tipB,-.12),shift(tip,-.12),roof,[-.12,-.12,wash*1.6,wash*1.6]);
    quad(tip,tipB,shift(tipB,-.75),shift(tip,-.75),steel,.18);
    quad(lip,lipB,shift(lipB,-1.1),shift(lip,-1.1),rail,.55);
    strut(lip,ridge,.28,steel);
    strut(ridge,tip,.27,steel);
    strut(ridge,shift(kneeB,5.5),.22,steel);
    support(A(45,0),knee,.65,steel,.13);
    support(A(45,0),tipB,.48,steel,.17);
    support(A(45,0),tip,.4,steel,.17);
    if (!low) {
      for (let j=0; j<6; j++) band(36.25,36.25,18.5+j*.88,18.9+j*.88,steel,-.4);
      // Entrances and broad stair flights, under the overhanging canopy.
      if (straight && i%3 === 0) {
        for (let j=0; j<18; j++) {
          const r=49-j*.43, y=(j+1)*.17;
          band(r,r-.43,y,y,stone,-.27);
          band(r,r,y-.17,y,rail,-.22);
        }
        support(A(49,1),A(41,4.04),.13,rail,.38);
        support(B(49,1),B(41,4.04),.13,rail,.38);
        if(extra)extra.push({poly:[A(49,0),B(49,0),B(41,0),A(41,0)].map(([x,,z])=>world(x,z)),
          bottom:deck-1,top:deck+3.1});
      }
      strut(lip,knee,.19,steel);
      strut(lip,shift(kneeB,5.5),.11,steel);
      for (let j=0; j<4; j++) {
        const lower = mix(lip,knee,(j+.5)/4);
        strut(mix(lip,ridge,j/4),lower,.125,steel);
        strut(lower,mix(lip,ridge,(j+1)/4),.125,steel);
      }
    }
    // A separate roof shell allows flight over the stands and below the canopy.
    collider([A(4,0),B(4,0),B(17,0),A(17,0)],7.25);
    collider([A(17,0),B(17,0),B(27,0),A(27,0)],west ? 23.6 : 17.4);
    collider([A(27,0),B(27,0),B(40,0),A(40,0)],24.7);
    collider([lip,lipB,tipB,tip],33.35,26.9);
    if(straight) {
      const [,,nx,nz]=one;
      const anchor = mix(lip,lipB,.5);
      // Lamps tilt toward the other half of the pitch, with the baffle
      // above them. The LED plates remain visible when glare is off axis.
      const lamp = (t,dy,offset=.22) => {
        const [x,y,z] = mix(lip,lipB,t);
        return [x-nx*(offset+dy*.55),y-1.77+dy,z-nz*(offset+dy*.55)];
      };
      quad(lamp(.05,-.65,0),lamp(.95,-.65,0),lamp(.95,.65,0),lamp(.05,.65,0),dark,.13);
      if(extra)solidBeam(extra,point(lamp(.05,0)),point(lamp(.95,0)),1.25,1.35);
      for(let l=0;l<6;l++){
        const t=.075+l*.143;
        quad(lamp(t,-.42),lamp(t+.12,-.42),lamp(t+.12,.41),lamp(t,.41),0xe3f5ff,5.6);
      }
      lamps.push([[anchor[0]-nx*.64,anchor[1]-1.72,anchor[2]-nz*.64],[-nx,-.58,-nz]]);
    }
  }

  // A coarse illuminance grid, computed once. Integrate the angle to the
  // emitter, incidence on the grass, and inverse-square falloff from every
  // inward-facing bank. Opposite banks overlap over the touchlines.
  const turfLight = (x,z) => {
    let sum = 0;
    for (const [[lx,h,lz],[nx,ny,nz]] of lamps) {
      const dx = x-lx, dz = z-lz, d = Math.sqrt(dx*dx + dz*dz + h*h);
      const beam = max(0,(dx*nx - h*ny + dz*nz)/(d*1.156));
      sum += beam**4 * h/(d*d*d);
    }
    return sum;
  };
  const scale = .82 / turfLight(0,0);
  const stride = low ? 10 : 16, lanes = low ? 16 : 32;
  const grid = [];
  for (let i=0; i<=lanes; i++) {
    const row = [];
    for (let j=0; j<=stride; j++) {
      const x = (j/stride-.5)*79, z = (i/lanes-.5)*131;
      const falloff = 1-.24*(abs(x/39.5)**6 + abs(z/65.5)**6);
      row.push({p:[x,.02,z], power:min(1.35,scale*turfLight(x,z))*falloff});
      if(j && i) {
        const nodes = [row[j-1],row[j],grid[i-1][j],grid[i-1][j-1]];
        const darkStrip = Math.floor((i-1)*16/lanes)%2;
        quad(...nodes.map(n=>n.p), darkStrip ? 0x619239 : 0x719f43, nodes.map(n=>n.power));
      }
    }
    grid.push(row);
  }
  // Touchlines, dead-ball lines, halfway and broken ten-metre marks.
  function stripe(x,z,w,d) {
    const l=x-w/2, r=x+w/2, a=z-d/2, b=z+d/2;
    quad([l,.075,a],[l,.075,b],[r,.075,b],[r,.075,a],0xf5f4df,.81);
  }
  for (const x of [-34,34]) stripe(x,0,.2,116);
  for (const z of [-58,-50,-30,-10,0,10,30,50,58]) stripe(0,z,68,z===0 ? .32 : .18);
  for (const z of [-40,-20,20,40]) for (let x=-32;x<=32;x+=4) stripe(x,z,2.45,.16);
  for (const z of [-50,50]) {
    for (const x of [-2.75,2.75]) {
      strut([x,.02,z],[x,15.5,z],.16,0xffffff,.78);
      strut([x,0,z],[x,1.9,z],.35,0x22739a,.66);
      collider([[x-.28,0,z-.28],[x+.28,0,z-.28],[x+.28,0,z+.28],[x-.28,0,z+.28]],15.5);
    }
    collider([[-2.75,0,z-.14],[2.75,0,z-.14],[2.75,0,z+.14],[-2.75,0,z+.14]],3.12,2.88);
    strut([-2.75,3,z],[2.75,3,z],.12,0xffffff,.78);
  }
  const bloom = glare(lamps,light);
  group.add(mesh(),bloom);
  function update(night) {
    light.value = T.MathUtils.smoothstep(night, .015, .56);
    bloom.visible = light.value > .002;
  }
  update(0);
  return {group,colliders,ground,update};
}
