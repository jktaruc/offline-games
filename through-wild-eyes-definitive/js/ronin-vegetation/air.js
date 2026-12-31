// Local forward scattering in canopy gaps. Shafts and suspended specks
// share the same world anchors and directional light. No depth copy or
// fullscreen pass is required. Low and Medium skip these batches.
import { random, SPECIES } from './field.js?v=9bcd90c681';
const common = `
uniform vec4 rvSky;
uniform vec3 rvSun;
uniform float rvTime;
attribute vec4 gap;
varying float power;
vec3 centre(){
  float d=distance(gap.xz,cameraPosition.xz);
  // Offset across the sunlight direction to clear the trunk.
  vec3 tangent=vec3(rvSun.z,0.,-rvSun.x);
  vec3 eye=gap.xyz+gap.w*tangent/max(.15,length(tangent))-cameraPosition;
  float forward=max(0.,dot(normalize(eye),rvSun));
  power=rvSky.w*(1.-smoothstep(12.,21.,d))*smoothstep(.6,3.,d)
    *(.13+.87*forward*forward)*smoothstep(.08,.35,rvSun.y);
  return eye+cameraPosition;
}
`;
export function canopyAir(T, profile, light) {
  if (profile.mobile) return null;
  const capacity = profile.radius > 20 ? 32 : 18;
  const group = new T.Group();
  group.name = 'Canopy openings';
  const uniforms = { rvSky: light.sky, rvSun: light.sun, rvTime: light.time };
  const settings = {
    uniforms,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    toneMapped: false,
  };
  const geometry = new T.InstancedBufferGeometry();
  const quad = new T.PlaneGeometry(2, 1);
  geometry.setIndex(quad.index);
  for (const attr of ['position', 'uv']) geometry.setAttribute(attr, quad.attributes[attr]);
  const gaps = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  geometry.setAttribute('gap', gaps);
  geometry.instanceCount = 0;
  const shafts = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      ...settings,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader:
        common +
        `
    varying vec2 coord;
    void main(){
      vec3 pivot=centre();
      vec3 side=cross(rvSun,pivot-cameraPosition);
      side/=max(.04,length(side));
      float along=position.y*8.8/max(.35,rvSun.y);
      float radius=(.33+.14*abs(gap.w))*(1.-.55*position.y);
      vec3 point=pivot+along*rvSun+side*(position.x*radius+rvSky.z*.04);
      coord=vec2(position.x,uv.y);
      gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
    }`,
      fragmentShader: `
    varying float power;
    varying vec2 coord;
    void main(){
      float width=abs(coord.x);
      float core=1.-smoothstep(0.,1.,width);
      float split=1.-smoothstep(.0,.19,abs(coord.x-.32));
      float fine=1.-smoothstep(.0,.062,abs(coord.x+.36));
      float ends=smoothstep(.0,.38,coord.y)*(1.-smoothstep(.62,1.,coord.y));
      gl_FragColor=vec4(vec3(1.,.839,.55),smoothstep(1.,4.,1./gl_FragCoord.w)*power*ends*(core*core*.162+split*.078+fine*.056));
    }`,
    }),
  );
  // The host overrides opaque normals for GTAO. Exclude shaft quads.
  shafts.onBeforeRender = (_, scene) => geometry.setDrawRange(0, scene.overrideMaterial ? 0 : 6);
  const dustGeo = new T.BufferGeometry();
  const dustCount = capacity * 7;
  const particles = new T.BufferAttribute(new Float32Array(dustCount * 4), 4);
  const offsets = new T.BufferAttribute(new Float32Array(dustCount * 3), 3);
  dustGeo.setAttribute('gap', particles);
  dustGeo.setAttribute('position', offsets);
  // Reserve one point per gap for an occasional falling gum leaf.
  // It tumbles around its midrib and fades before it reaches the ground.
  // Keep the original pollen budget and the same single additive draw.
  const dust = new T.Points(
    dustGeo,
    new T.ShaderMaterial({
      ...settings,
      vertexShader:
        common +
        `
    varying vec3 tumble;
    void main(){
      vec3 pivot=centre();
      float phase=position.z+rvTime*.37;
      vec3 drift=vec3(.34*sin(phase),.27*cos(phase*1.7),.25*cos(phase));
      vec3 p=pivot+rvSun*position.y+vec3(position.x,-.75,0.)+drift;
      bool leaf=position.z<0.;
      tumble=vec3(0.);
      if(leaf){
        float age=fract(-position.z+rvTime*.071);
        float roll=phase*4.7;
        p=pivot+vec3(sin(phase*2.5)*.48+age*1.25+rvSky.z*.34,2.4-6.*age+.11*cos(roll),cos(phase*3.)*.53);
        tumble=vec3(cos(roll),sin(roll),.11+.19*abs(cos(phase*6.)));
        power=rvSky.w*smoothstep(.0,.11,age)*(1.-smoothstep(.78,1.,age))*(1.-smoothstep(10.,18.,distance(cameraPosition,p)));
      }
      vec4 eye=viewMatrix*vec4(p,1.);
      power*=smoothstep(1.,3.,-eye.z)*(.61+.39*sin(phase*2.3));
      gl_PointSize=clamp((leaf?86.:22.)/max(1.,-eye.z),1.,leaf?19.:4.);
      gl_Position=projectionMatrix*eye;
    }`,
      fragmentShader: `varying float power;
    varying vec3 tumble;
    void main(){
      if(tumble.z>0.){
        vec2 uv=mat2(tumble.x,tumble.y,-tumble.y,tumble.x)*(gl_PointCoord-.5)*2.;
        float width=tumble.z*(1.-uv.x*uv.x);
        float coverage=1.-smoothstep(width-.035,width+.045,abs(uv.y-.33*uv.x*uv.x));
        gl_FragColor=vec4(.63,.42,.13,coverage*power);
        return;
      }
      float glow=1.-smoothstep(.05,.5,distance(gl_PointCoord,vec2(.5)));
      gl_FragColor=vec4(1.,.91,.71,glow*power*.9);
    }`,
    }),
  );
  shafts.frustumCulled = dust.frustumCulled = false;
  group.add(shafts, dust);
  let count = 0;
  const candidates = [];
  function fill(tree, sign, r) {
    const radius = SPECIES[tree.t].crown * tree.s;
    const side = sign * (1.52 + Math.min(2.8, radius * (0.15 + 0.28 * r())));
    const x = tree.x,
      y = tree.y + 4.1,
      z = tree.z;
    gaps.setXYZW(count, x, y, z, side);
    for (let k = count * 7; k < (count + 1) * 7; k++) {
      particles.setXYZW(k, x, y, z, side);
      offsets.setXYZ(k, (r() - 0.5) * 1.8, r() * 7 - 4.5, (k % 7 === 0 ? -1 : 1) * (0.01 + r() * 6.27));
    }
    count++;
  }
  return {
    group,
    begin() {
      candidates.length = 0;
      count = 0;
    },
    add(tree, d2) {
      candidates.push({ tree, d2 });
    },
    end() {
      candidates.sort((a, b) => a.d2 - b.d2);
      for (const { tree } of candidates) {
        if (count >= capacity) break;
        const r = random(Math.floor(tree.x * 411 + tree.z * 107) ^ 7132);
        const sign = r() > 0.5 ? 1 : -1;
        fill(tree, sign, r);
        if (count < capacity && SPECIES[tree.t].crown * tree.s > 4.4) fill(tree, -sign, r);
      }
      geometry.instanceCount = count;
      dustGeo.setDrawRange(0, count * 7);
      gaps.needsUpdate = particles.needsUpdate = offsets.needsUpdate = true;
    },
    update() {
      group.visible = !!count && light.sky.value.w > 0.01 && light.sun.value.y > 0.08;
      return group.visible ? count : 0;
    },
    dispose() {
      group.removeFromParent();
      for (const m of [dust, shafts]) {
        m.geometry.dispose();
        m.material.dispose();
      }
    },
  };
}
