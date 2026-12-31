import * as THREE from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';
// Wildlife UVs are authored in pixels on the original 1254 square atlas.
// Ship a 1024 square WebP for mipmapping on WebGL 1. A failed texture must
// never interrupt a flight. The vertex colours double as a fallback palette.
const wildlifeSkin = typeof Image === "undefined" ? null : new Image();
if (wildlifeSkin) wildlifeSkin.src = new URL("wildlife.webp", location.href).href;

function animalMaterial(scene) {
  if (scene.userData.coat) return scene.userData.coat;
  const T = THREE;
  const flat = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  flat.needsUpdate = true;
  const uniforms = {
    atlas: { value: flat },
    ready: { value: 0 },
    furDrift: { value: 0 },
    rainFilm: { value: 0 },
    colonyTime: { value: 0 },
    sunDirection: { value: new T.Vector3(63, 78, -40) },
    directLight: { value: 1 },
    skyPhase: { value: scene.userData.skyPhase || 0 },
  };
  function install() {
    if (!wildlifeSkin.naturalWidth) return;
    const tex = new T.Texture(wildlifeSkin);
    tex.anisotropy = 2;
    tex.needsUpdate = true;
    uniforms.atlas.value = tex;
    uniforms.ready.value = 1;
    flat.dispose();
  }
  if (wildlifeSkin) {
    if (wildlifeSkin.complete) install();
    else wildlifeSkin.addEventListener("load", install, { once: true });
  }
  // Coordinates on the texture follow each joint. Luminance variation is
  // retained in shadow. A thin backlit membrane transmits the sun differently
  // from feathers or guard hairs. The eye glint follows the camera.
  const m = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms,
    vertexColors: true,
    vertexShader: `
    #include <morphtarget_pars_vertex>
    attribute vec3 surface;
    uniform float furDrift, colonyTime;
    varying vec3 n,v,paint,info,crown;
    varying vec2 coord;
    void main(){
      vec3 transformed=position;
      #include <morphtarget_vertex>
      vec4 local=vec4(transformed,1.);
      // Only the fox guard hairs carry tag 1.25. The gradient in
      // vertex tint keeps their roots buried in the mantle.
      if(surface.z==1.25){
        float tip=smoothstep(.64,1.,surface.y);
        local.xz+=tip*furDrift*vec2(.0014,.003);
      }
      vec3 direction=normal;
      #ifdef USE_INSTANCING
        // A resting cluster breathes and sways independently below fixed toes.
        float phase=dot(instanceMatrix[3].xz,vec2(.81,2.3));
        float lower=smoothstep(.05,.31,-local.y);
        local.xz*=1.+.012*lower*sin(phase+2.4*colonyTime);
        local.x+=.006*lower*sin(phase+colonyTime*1.12);
        local=instanceMatrix*local;
        direction=mat3(instanceMatrix)*direction;
      #endif
      n=normalMatrix*direction;
      vec4 point=modelViewMatrix*local;
      v=-point.xyz;
      paint=color;
      info=surface;
      coord=uv;
      // A second UV projection on the skull avoids stretching the profile
      // across the brow. Stay clear of the painted pupil and ear.
      crown=vec3((962.+position.z*2010.+position.x*460.)/1254.,1.-(272.+position.x*844.+position.z*320.)/1254.,
        surface.z==1.125 ? smoothstep(.003,.021,position.y+max(0.,-position.z-.023)*.88) : 0.);
      // Project the dorsal muzzle along the hair direction. The profile
      // projection alone reflects the two cheeks across the nasal ridge.
      if(surface.z==1.125 && position.z<-.013){
        vec2 bridge=vec2(970.+position.z*3200., 980.+position.x*2190.+position.z*590.)/1254.;
        crown.xy=mix(crown.xy,bridge,smoothstep(.013,.042,-position.z));
        crown.z*=1.-smoothstep(.053,.067,-position.z);
      }
      gl_Position=projectionMatrix*point;
    }`,
    fragmentShader: `
    varying vec3 n,v,paint,info,crown;
    varying vec2 coord;
    uniform float skyPhase,ready,directLight,rainFilm;
    uniform vec3 sunDirection;
    uniform sampler2D atlas;
    void main(){
      vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
      vec3 V=normalize(v);
      vec3 L=normalize(mat3(viewMatrix)*sunDirection);
      vec3 U=mat3(viewMatrix)*vec3(0.,1.,0.);
      float sky=.5+.5*dot(N,U), light=dot(N,L);
      float grazing=1.-abs(dot(N,V));
      float edge=grazing*grazing;
      float dusk=1.-abs(skyPhase-1.);
      float night=max(skyPhase-1.,0.);
      vec3 ambient=mix(vec3(.35,.32,.31),vec3(.75,.82,.93),sky);
      ambient*=mix(vec3(1.),vec3(.77,.76,.98),dusk);
      ambient*=mix(vec3(1.),vec3(.30,.41,.65),night);
      vec3 sun=mix(vec3(.58,.53,.42),vec3(.74,.37,.19),dusk);
      sun*=directLight*mix(vec3(1.),vec3(.33,.45,.74),night);
      vec3 tint=ambient+sun*smoothstep(-.20,1.,light);
      // Keep the atlas pupil only on the moving eye dome. Use blue-grey
      // orbital skin underneath so a closed lid hides the pupil completely.
      vec2 st=coord;
      if(info.z<.5){
        vec2 eye=coord*1254.-vec2(260.,1032.);
        if(dot(eye,eye)<625.) st.y=(1064.+.28*eye.y+.004*eye.x*eye.x)/1254.;
      }
      // Hide the atlas pupil underneath the fox's blinking cornea.
      if(abs(info.z-1.125)<.03){
        vec2 d=coord*1254.-vec2(875.,1047.);
        st.y=mix((1008.+.22*d.y)/1254.,st.y,smoothstep(520.,1050.,dot(d,d)));
      }
      vec3 photo=texture2D(atlas,st).rgb;
      if(crown.z>0.) photo=mix(photo,texture2D(atlas,crown.xy).rgb,crown.z*.91);
      float useMap=ready*info.x;
      vec3 base=mix(paint,photo*photo, useMap)*info.y;
      float kind=info.z;
      // Grizzled grey face, retaining the dark eye mask and nasal leather.
      if(abs(kind-1.125)<.03){
        float silver=dot(base,vec3(.299,.587,.114));
        base=mix(base,vec3(1.03,1.045,1.07)*silver,.68);
        base*=1.+.32*smoothstep(.075,.32,silver);
      }
      // Height from the painted fur and vein luminance. Screen derivatives
      // give the tangent directions without storing a second atlas.
      float height=dot(photo,vec3(.299,.587,.114));
      vec3 dx=dFdx(v),dy=dFdy(v);
      vec3 gradient=normalize(dx)*dFdx(height)+normalize(dy)*dFdy(height);
      if(kind>.5 && kind<2.5){
        N=normalize(N+.76*gradient);
        tint*=1.+clamp(dot(gradient,L),-.14,.14);
      }
      float gloss=max(dot(normalize(L+V),N),0.);
      vec3 result=base*tint;
      // Sulphur wash on the ventral flight vanes, brightest against sun.
      // Cockatoo vanes have consistent dorsal winding on both mirrored
      // wings. Use the anatomical underside even in a steep bank.
      if(kind>.28 && kind<.4 && !gl_FrontFacing){
        float tip=kind>.34 ? smoothstep(487.,563.,coord.x*1254.) : .48;
        float wash=1.-.93*tip;
        result*=mix(vec3(1.),vec3(1.13,1.08,.43),wash);
        result+=vec3(.135,.128,.034)*(.65*ambient+sun*(.38+.62*max(-dot(L,V),0.)))*wash;
      }
      if(kind==.25){
        float below=smoothstep(.02,.87,-dot(N,mat3(viewMatrix)*vec3(0.,1.,0.)));
        result*=mix(vec3(1.),vec3(1.,.964,.694),below);
        result+=below*sun*max(-dot(L,V),0.)*vec3(.125,.099,.033);
      }
      if(kind<1.5){
        result+=base*edge*(.14+sky*.16)*tint;
        if(kind>.5) result+=sun*edge*vec3(.11,.076,.05)*max(.05,-dot(L,V));
      }else if(kind<2.5){
        float back=max(-dot(L,V),0.);
        // Dark skin over the digits, warmer transmitted light between them.
        float web=smoothstep(.17,.39,info.y);
        base=mix(base,vec3(dot(base,vec3(.3,.5,.2))),.86-.32*back*web);
        base*=vec3(.91,.95,1.01)*(1.-.28*back);
        result=base*(.6*ambient+sun*(.22+back*1.56+max(light,0.)*.43))+
               sun*(.033*pow(gloss,18.)+.015*edge);
      }else if(kind<3.5){
        result+=sun*(.17*pow(gloss,32.)+.06*edge);
      }else{
        result+=sun*1.65*pow(gloss,130.)+ambient*(.095*edge+.047*pow(sky,7.));
      }
      // Broad reflected sky and transmitted sunset on guard hair and webbing.
      // Preserve the eye and dark claws. There is no outline pass.
      if(kind>.5 && kind<2.5){
        float skyLight=smoothstep(.02,.91,sky);
        float membrane=step(1.5,kind);
        // A backlit wing reads as a silhouette against the reflected sky.
        result*=1.-.26*dusk*membrane;
        result+=mix(vec3(.054,.075,.135)*night,vec3(.084,.041,.019),dusk)
          *(.24+.76*skyLight)*(.05+.95*edge)*(1.-.84*membrane);
      }
      if(kind<2.5 && rainFilm>.002){
        float film=rainFilm*(.63+.37*sky);
        result*=1.-.23*film;
        result+=film*(.20*sun*pow(gloss,44.)+.10*ambient*edge);
      }
      gl_FragColor=vec4(result,1.);
      #include <colorspace_fragment>
    }`,
  });
  return (scene.userData.coat = m);
}

// A single indexed mesh for all the surfaces moving with the same bone.
// Each sample is x,y,z, atlas u,v (or null), ambient occlusion / tint.
export function wildlifeMesh(scene) {
  const T = THREE,
    V = T.Vector3,
    material = animalMaterial(scene);
  const { sin, cos, PI } = Math,
    parts = new Map();
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  function grid(bone, rows, cols, tint, kind, at) {
    if (!parts.has(bone)) parts.set(bone, { xyz: [], uv: [], tint: [], info: [], index: [] });
    const a = parts.get(bone),
      start = a.xyz.length / 3,
      rgb = new T.Color(tint);
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= cols; j++) {
        const [x, y, z, u, v, shade = 1] = at(i / rows, j / cols, i, j);
        a.xyz.push(x, y, z);
        a.uv.push((u || 0) / 1254, 1 - (v || 0) / 1254);
        a.info.push(u == null ? 0 : 1, shade, kind);
        a.tint.push(rgb.r, rgb.g, rgb.b);
        const k = start + i * (cols + 1) + j;
        if (i && j) a.index.push(k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1);
      }
  }
  function build(bone) {
    const a = parts.get(bone),
      g = new T.BufferGeometry();
    const attr = (key, v, stride = 3) =>
      g.setAttribute(key, new T.Float32BufferAttribute(v, stride));
    attr("position", a.xyz);
    attr("uv", a.uv, 2);
    attr("color", a.tint);
    attr("surface", a.info);
    g.setIndex(a.index);
    g.computeVertexNormals();
    const m = new T.Mesh(g, material);
    parts.delete(bone);
    return m;
  }
  function finish() {
    for (const bone of parts.keys()) bone.add(build(bone));
  }
  // Parallel transport along a tapering toe, digit, whisker or talon.
  function line(bone, path, tint, sides = 5, kind = 3) {
    let axis;
    const pts = path.map((a) => new V(...a));
    grid(bone, path.length - 1, sides, tint, kind, (t, u, i) => {
      const d = pts[Math.min(pts.length - 1, i + 1)]
        .clone()
        .sub(pts[Math.max(0, i - 1)])
        .normalize();
      if (!axis) axis = Math.abs(d.x) < 0.8 ? new V(1, 0, 0) : new V(0, 0, 1);
      const b = d.clone().cross(axis).normalize();
      axis = b.clone().cross(d);
      const r = path[i][3];
      const p = pts[i]
        .clone()
        .addScaledVector(axis, r * cos(2 * PI * u))
        .addScaledVector(b, r * sin(2 * PI * u));
      return [p.x, p.y, p.z, null, null, 0.75 + 0.25 * t];
    });
  }
  // Cubic contour interpolation. Endpoints and anatomical landmarks are exact.
  function section(points, t) {
    const f = t * (points.length - 1),
      i = Math.min(points.length - 2, Math.floor(f)),
      x = f - i;
    const a = points[Math.max(i - 1, 0)],
      b = points[i],
      c = points[i + 1],
      d = points[Math.min(i + 2, points.length - 1)];
    return b.map(
      (v, k) =>
        v +
        0.5 *
          x *
          (c[k] -
            a[k] +
            x * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + x * (3 * (v - c[k]) + d[k] - a[k]))),
    );
  }
  // Raised, domed corneas over the orbital area, with independent eyelids.
  function eyes(head, centre, radii, uv, tilt, fox) {
    const pair = group(head, 0, centre[1], centre[2]);
    for (const side of [-1, 1]) {
      grid(pair, 6, 18, 0x211714, 4, (t, u) => {
        const a = 2 * PI * u,
          y = sin(a) * t,
          z = cos(a) * t;
        return [
          side * (centre[0] + radii[0] * (1 - t * t) + z * tilt),
          y * radii[1],
          z * radii[2],
          uv[0] + uv[2] * z,
          uv[1] - uv[3] * y,
          fox ? 0.79 : 0.93,
        ];
      });
    }
    if (!fox) {
      pair.name = "Pip eyes";
      return pair;
    }
    return (open) => { pair.scale.y = Math.max(.035, open); };
  }
  return { T, V, group, grid, build, finish, line, section, eyes, material };
}
