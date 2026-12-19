// Wildlife UVs are authored in pixels on the original 1254 square atlas.
// Ship a 1024 square WebP for mipmapping on WebGL 1. A failed texture must
// never interrupt a flight. The vertex colours double as a fallback palette.
const wildlifeSkin = typeof Image === "undefined" ? null : new Image();
if (wildlifeSkin) wildlifeSkin.src = "../through-wild-eyes/wildlife.webp";

// Pip's UVs occupy a second sheet. Only request it for a playable bird.
// Keep the small neutral texture bound if either sheet fails to decode.
function pipPlumage(material) {
  if (typeof Image === "undefined" || material.userData.pip) return;
  const sheet = new Image();
  material.userData.pip = sheet;
  sheet.onload = () => {
    const texture = new THREE.Texture(sheet);
    texture.anisotropy = 2;
    texture.needsUpdate = true;
    material.uniforms.plumage.value = texture;
    material.uniforms.pipReady.value = 1;
  };
  sheet.src = "../through-wild-eyes/pip.webp";
}

function animalMaterial(scene) {
  if (scene.userData.coat) return scene.userData.coat;
  const T = THREE;
  const flat = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  flat.needsUpdate = true;
  const uniforms = {
    atlas: { value: flat },
    ready: { value: 0 },
    plumage: { value: flat },
    pipReady: { value: 0 },
    skyPhase: { value: scene.userData.skyPhase || 0 },
  };
  function install() {
    if (!wildlifeSkin.naturalWidth) return;
    const tex = new T.Texture(wildlifeSkin);
    tex.anisotropy = 2;
    tex.needsUpdate = true;
    uniforms.atlas.value = tex;
    uniforms.ready.value = 1;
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
    attribute vec3 surface;
    varying vec3 n,v,paint,info;
    varying vec2 coord;
    void main(){
      n=normalMatrix*normal;
      vec4 point=modelViewMatrix*vec4(position,1.);
      v=-point.xyz;
      paint=color;
      info=surface;
      coord=uv;
      gl_Position=projectionMatrix*point;
    }`,
    fragmentShader: `
    varying vec3 n,v,paint,info;
    varying vec2 coord;
    uniform float skyPhase,ready;
    uniform sampler2D atlas,plumage;
    uniform float pipReady;
    void main(){
      vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
      vec3 V=normalize(v);
      vec3 L=normalize(mat3(viewMatrix)*vec3(63.,78.,-40.));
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
      sun*=mix(vec3(1.),vec3(.33,.45,.74),night);
      vec3 tint=ambient+sun*smoothstep(-.20,1.,light);
      // 5 plumage, 6 bill, 7 cornea, 8 crest and 9 down. The last two
      // sample isolated vanes over black. Restore their edge colour before
      // depth testing, so thin barbs need no transparency sorting.
      float kind=info.z;
      bool pip=kind>4.5;
      vec2 st=coord;
      if(pip && kind<5.5){
        // A cornea moves above the lid. Exclude the baked pupil at
        // fragment resolution so closing the eye reveals only skin.
        vec2 offset=(coord-vec2(286./1254.,1.-230./1254.))*1254.;
        float radius=length(offset);
        if(radius<34.){
          float arc=2.*(offset.x*offset.x)/1156.-1.;
          st=vec2(286.+offset.x,1254.-230.+41.+.26*offset.y+arc*3.)/1254.;
        }
      }
      vec3 photo=pip?texture2D(plumage,st).rgb:texture2D(atlas,coord).rgb;
      float useMap=(pip?pipReady:ready)*info.x;
      if(pip){
        if(kind>7.5 && useMap>.5){
          if(photo.r<.42)discard;
          if(kind>8.5){
            photo=mix(vec3(.94,.89,.83),photo,smoothstep(.77,.97,photo.r));
          } else photo/=max(photo.r,.75);
        }
        if(kind<5.5 || kind>7.5){
          tint=mix(tint,ambient+sun*.58,.32)*vec3(1.04,1.01,.97);
          if(kind<8.5 && kind>7.5)tint+=vec3(.20,.17,.03)*(1.-.75*night);
          kind=0.;
        } else kind=kind<6.5?3.:4.;
      }
      vec3 base=mix(paint,photo*photo, useMap)*info.y;
      float gloss=max(dot(normalize(L+V),N),0.);
      vec3 result=base*tint;
      if(kind<1.5){
        result+=base*edge*(.14+sky*.16)*tint;
        if(kind>.5) result+=sun*edge*vec3(.11,.076,.05)*max(.05,-dot(L,V));
      }else if(kind<2.5){
        float back=max(-dot(L,V),0.);
        result=base*(.56*ambient+sun*(.22+back*1.35+max(light,0.)*.43))+
               sun*(.09*pow(gloss,20.)+.02*edge);
      }else if(kind<3.5){
        result+=sun*(.17*pow(gloss,32.)+.06*edge);
      }else{
        result+=sun*1.65*pow(gloss,130.)+ambient*(.095*edge+.047*pow(sky,7.));
      }
      gl_FragColor=vec4(result,1.);
      #include <encodings_fragment>
    }`,
  });
  return (scene.userData.coat = m);
}

// A single indexed mesh for all the surfaces moving with the same bone.
// Each sample is x,y,z, atlas u,v (or null), ambient occlusion / tint.
function wildlifeMesh(scene) {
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
      rgb = new T.Color(tint).convertSRGBToLinear();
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
    return (t, delta) => {
      const beat = (t + delta) % 4.36;
      pair.scale.y = Math.max(
        0.035,
        Math.min(1, Math.abs(beat - 1.78) * 16, Math.abs(beat - 3.86) * 19),
      );
    };
  }
  return { T, V, group, grid, build, finish, line, section, eyes, material };
}
