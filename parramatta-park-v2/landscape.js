// Optional image maps progressively replace neutral pixels without blocking entry.
function pixels(id, color, quality = 1, srgb = true) {
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const ctx = c.getContext("2d");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = quality >= 2 ? 2 : 1;
  if (srgb) tex.encoding = THREE.sRGBEncoding;
  async function fill(name) {
    const abort = new AbortController(),
      timer = setTimeout(() => abort.abort(), 9000);
    let url;
    try {
      const response = await fetch("materials/" + name + ".webp", { signal: abort.signal });
      if (!response.ok) throw Error(name);
      url = URL.createObjectURL(await response.blob());
      const img = new Image();
      img.src = url;
      await img.decode();
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      ctx.drawImage(img, 0, 0);
      tex.needsUpdate = true;
    } catch {
      // Offline High may have only the mobile atlas from a prior visit.
      if (name === "canopy") return fill("canopy-lite");
      if (name === "canopy-lite") return fill("canopy-small");
    } finally {
      if (url) URL.revokeObjectURL(url);
      clearTimeout(timer);
    }
  }
  fill(id);
  return tex;
}
function surface(mat, id, quality) {
  mat.map = pixels(id, id === "roof_slates_02" ? "#948e83" : "#b18974", quality);
  if (quality >= 2) {
    mat.normalMap = pixels(id + "_nor", "#8080ff", quality, false);
    mat.normalScale.set(0.65, 0.65);
  }
}
function landscape({ scene, renderer, quality, D, detail, H, texture, sun, profiles, trace }) {
  const T = THREE,
    V = T.Vector3;
  let seed = 87;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function keep(mesh) {
    mesh.userData.keep = true;
    scene.add(mesh);
    return mesh;
  }
  // A corridor-only surface mask, R gravel, G asphalt, B grass.
  const canvas = document.createElement("canvas"),
    res = quality >= 2 ? 2048 : 1024;
  canvas.width = canvas.height = res;
  const ctx = canvas.getContext("2d");
  ctx.scale(res / 512, res / 512);
  ctx.translate(-64, 32);
  ctx.fillStyle = "#005d90";
  ctx.fillRect(64, -32, 512, 512);
  function path(points, col, w) {
    trace(ctx, points);
    ctx.lineWidth = w || 1;
    ctx.strokeStyle = ctx.fillStyle = col;
    if (w) ctx.stroke();
    else ctx.fill();
  }
  ctx.lineCap = ctx.lineJoin = "round";
  D.park.forEach((a) => path(a, "blue"));
  for (const a of D.surfaces) path(a, "blue");
  const forecourt = detail[925449559].points;
  path(forecourt, "red");
  for (const [a, w] of D.roads) {
    if (a[0][0] === 404.6 || a[0][0] === 396.6) continue;
    path(a, w >= 4 ? "lime" : "red", w);
  }
  for (const id of [39338848, 282042997]) path(detail[id].points, "lime", 3);
  for (const id of [1119532247, 1200025375, 1523349268]) path(detail[id].points, "red", 4.8);
  for (const id of [1119527209, 1119527212, 1119527213]) path(detail[id].points, "blue");
  path(
    [
      [226, 239],
      [232, 241],
    ],
    "red",
    4,
  );
  path(
    [
      [478, 309],
      [484, 310],
    ],
    "red",
    6,
  );
  path(
    [
      [488, 290],
      [476, 340],
    ],
    "red",
    4,
  );
  path(
    [
      [492, 287],
      [481, 342],
    ],
    "lime",
    6,
  );
  path(
    [
      [483, 310],
      [484, 310.4],
    ],
    "red",
    5,
  );
  path(
    [
      [488.8, 280],
      [484.6, 299.9],
    ],
    "red",
    0.6,
  );
  const mask = new T.CanvasTexture(canvas);
  // Bake indirect contact shading into a separate low-frequency channel.
  const ao = document.createElement("canvas");
  ao.width = ao.height = quality ? 1024 : 512;
  const ac = ao.getContext("2d");
  ac.scale(ao.width / 512, ao.width / 512);
  ac.translate(-64, 32);
  ac.fillStyle = "white";
  ac.fillRect(64, -32, 512, 512);
  function contact(x, z, r, a) {
    const g = ac.createRadialGradient(x, z, 0, x, z, r);
    g.addColorStop(0, "rgba(0,0,0," + a + ")");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ac.fillStyle = g;
    ac.fillRect(x - r, z - r, 2 * r, 2 * r);
  }
  for (const id of [214519085, 214519091, 214519092, 925449560]) {
    const pts = detail[id].points;
    for (let i = 1; i < pts.length; i++) {
      const [x, z] = pts[i - 1],
        [u, v] = pts[i],
        n = Math.ceil(Math.hypot(x - u, z - v));
      for (let j = 0; j < n; j++) contact(x + ((u - x) * j) / n, z + ((v - z) * j) / n, 2, 0.29);
    }
  }
  const shade = new T.CanvasTexture(ao);
  const grass = pixels("grass_ground", "#817947", quality),
    gravel = pixels("sandy_gravel", "#c6ac87", quality),
    road = pixels("asphalt_01", "#646464", quality);
  // Limit grazing-angle blur on the grass and gravel in desktop views.
  if (quality >= 2)
    for (const tex of [grass, gravel, mask])
      tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const landMat =
    quality >= 2
      ? new T.MeshStandardMaterial({ map: texture, roughness: 1 })
      : new T.MeshLambertMaterial({ map: texture });
  landMat.onBeforeCompile = (shader) => {
    for (const [name, value] of Object.entries({ mask, shade, grass, gravel, road }))
      shader.uniforms[name] = { value };
    shader.fragmentShader =
      "uniform sampler2D mask,shade,grass,gravel,road;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
   #include <map_fragment>
   vec2 world=vec2(vUv.x*1536.-640.,(1.-vUv.y)*2048.-960.);
   vec2 q=vec2(world.x-64.,480.-world.y)/512.;
   vec2 edge=min(q,1.-q);
   float blend=smoothstep(0.,.075,min(edge.x,edge.y));
   float grit=texture2D(gravel,world/1.7).r;
   vec3 weights=texture2D(mask,q+vec2(grit-.7)*.0016).rgb;
   weights=weights*weights;
   weights/=max(.01,weights.r+weights.g+weights.b);
   vec3 lawn=mapTexelToLinear(texture2D(grass,world/3.7)).rgb;
   float value=dot(lawn,vec3(.35,.55,.1));
   float patchiness=texture2D(grass,world/53.).g+texture2D(grass,world/17.).g-.85;
   lawn=mix(vec3(.075,.135,.026),vec3(.36,.299,.073),clamp(.42+patchiness*2.5,0.,1.))*(.19+value*4.6);
   ${quality >= 2 ? "lawn*=clamp(.48+texture2D(grass,world/1.14).g*1.18,.56,1.35);" : ""}
   vec3 path=mapTexelToLinear(texture2D(gravel,world/3.)).rgb*vec3(1.,.85,.67)*(.49+.75*grit);
   vec3 street=mapTexelToLinear(texture2D(road,world/3.3)).rgb*vec3(.82,.92,1.)*(.42+.84*grit);
   diffuseColor.rgb=mix(diffuseColor.rgb,(path*weights.r+street*weights.g+lawn*weights.b)*texture2D(shade,q).r,blend);
  `,
      );
  };
  // Sky and reflected light use the same direction gradient.
  const time = { value: 0 };
  const mirror = new T.PerspectiveCamera(),
    mirrorVP = new T.Matrix4();
  const reflected = new T.WebGLRenderTarget(512, 256);
  const clip = new T.Plane(new V(0, 1, 0), 0.39);
  const blendMirror = { value: 0 };
  const sky = keep(
    new T.Mesh(
      new T.SphereGeometry(380, 24, 12),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        vertexShader:
          "varying vec3 v;void main(){v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec3 v;
  float hash(vec2 p){return fract(sin(dot(p,vec2(31.7,83.13)))*4311.14);}
  float noise(vec2 p){vec2 i=floor(p),f=smoothstep(0.,1.,fract(p));return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  void main(){
   vec3 d=normalize(v);
   vec3 col=mix(vec3(.845,.894,.91),vec3(.175,.46,.74),pow(max(d.y,0.),.58));
   vec2 p=d.xz/(max(d.y,0.)+.085)*vec2(1.2,2.1);
   float n=noise(p)*.52+noise(p*2.2)*.25+noise(p*4.5)*.14+noise(p*9.)*.09;
   col=mix(col,vec3(1.,.99,.95),smoothstep(.55,.79,n)*smoothstep(.01,.21,d.y)*.84);
   gl_FragColor=vec4(col,1.);
  }`,
      }),
    ),
  );
  const water = keep(
    new T.Mesh(
      new T.PlaneGeometry(1536, 2048),
      new T.ShaderMaterial({
        uniforms: {
          time,
          mirrorVP: { value: mirrorVP },
          reflected: { value: reflected.texture },
          blendMirror,
          dark: { value: 0 },
          ripples: { value: grass },
        },
        vertexShader: `varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
        fragmentShader: `uniform mat4 mirrorVP;uniform sampler2D reflected;uniform float blendMirror;uniform sampler2D ripples;uniform float time,dark; varying vec3 w;
  void main(){
   vec2 uv=w.xz/vec2(13.,6.);
   vec2 ripple=texture2D(ripples,uv+time*.016).rg-texture2D(ripples,uv*1.7-time*.021).gr;
   vec3 n=normalize(vec3(ripple.x*.42,1.,ripple.y*.53));
   vec3 v=normalize(cameraPosition-w);
   vec3 r=reflect(-v,n);
   float f=pow(1.-max(0.,dot(v,n)),3.);
   vec3 env=mix(vec3(.2,.29,.22),vec3(.81,.87,.9),smoothstep(.045,.24,r.y));
   if(blendMirror>0.){
    vec4 proj=mirrorVP*vec4(w,1.);
    vec2 tc=proj.xy/proj.w*.5+.5+ripple*vec2(.025,.084);
    vec3 refl=texture2D(reflected,clamp(tc,.001,.999)).rgb;
    env=mix(env,pow(refl,vec3(.56)),.86);
   }
   gl_FragColor=vec4(mix(vec3(.143,.211,.16),env,.28+.58*f)*(1.-.65*dark),1.);
  }`,
      }),
    ),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(128, -0.4, 64);
  if (quality >= 2) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    sun.castShadow = true;
    const size = [0, 0, 2048, 4096][quality];
    sun.shadow.mapSize.set(size, size);
    Object.assign(sun.shadow.camera, { left: -53, right: 53, top: 53, bottom: -53, near: 1, far: 240 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -0.00025;
    sun.shadow.normalBias = 0.038;
    scene.add(sun.target);
  }
  let updateTrees;
  // Small stands of grass and fallen, narrow leaves against the trunks.
  // Stay within the placement clearance and off the memorial forecourt.
  function understory(trees) {
    if (quality < 2) return;
    const pos = [],
      color = [];
    for (const tree of trees) {
      if (!tree.authored || tree.x === 428.9) continue;
      for (let i = 0; i < 65; i++) {
        const angle = rand() * Math.PI * 2,
          radius = 0.46 * tree.scale + rand() * 0.36;
        const x = tree.x + Math.sin(angle) * radius,
          z = tree.z + Math.cos(angle) * radius;
        const y = H(x, z),
          l = 0.48 + 0.53 * rand();
        if (y < 0) continue;
        if (i < 35) {
          const a = rand() * Math.PI * 2,
            u = Math.sin(a),
            v = Math.cos(a);
          const leaf = (d, w) => {
            const px = x + u * d - v * w,
              pz = z + v * d + u * w;
            pos.push(px, H(px, pz) + 0.014, pz);
            color.push(0.43 * l, 0.247 * l, 0.092 * l);
          };
          leaf(-0.085, 0);
          leaf(0, -0.018);
          leaf(0.093, 0.014);
          leaf(0.093, 0.014);
          leaf(0, 0.019);
          leaf(-0.085, 0);
        } else {
          for (let j = 0; j < 6; j++) {
            const a = rand() * Math.PI * 2,
              u = Math.sin(a),
              v = Math.cos(a);
            const lean = 0.04 + 0.1 * rand();
            pos.push(
              x - v * 0.013,
              y - 0.012,
              z + u * 0.013,
              x + v * 0.013,
              y - 0.012,
              z - u * 0.013,
              x + u * lean,
              y + 0.05 + 0.18 * rand(),
              z + v * lean,
            );
            color.push(0.043, 0.033, 0.011, 0.047, 0.049, 0.016, 0.29 * l, 0.33 * l, 0.082 * l);
          }
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
    g.computeVertexNormals();
    keep(
      new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })),
    ).receiveShadow = true;
  }
  function plant(trees) {
    understory(trees);
    // The four authored profiles supply a cheap projection of the daylight crown
    // for mobiles. This layer is built once with the contact mask.
    if (quality === 1) {
      ac.fillStyle = "rgba(0,0,0,.064)";
      for (const { x, z, angle, scale, kind, authored } of trees) {
        if (!authored) continue;
        const s = Math.sin(angle),
          c = Math.cos(angle);
        for (const [u, h, v, size] of profiles[kind].tips) {
          ac.beginPath();
          ac.ellipse(
            x + (c * u + s * v - 0.81 * h) * scale,
            z + (c * v - s * u + 0.51 * h) * scale,
            size * scale * 0.44,
            size * scale * 0.31,
            angle,
            0,
            Math.PI * 2,
          );
          ac.fill();
        }
      }
    }
    const atlas = pixels(quality >= 2 ? "canopy" : "canopy-lite", "transparent", quality);
    atlas.anisotropy = 1;
    updateTrees = forest({ scene, trees, profiles, quality, time, contact, atlas });
    atlas.onUpdate = () => {
      renderer.shadowMap.needsUpdate = true;
    };
    shade.needsUpdate = true;
  }
  let lastX = -999,
    lastZ = -999,
    lastMirror = -1;
  // Bank rushes only on low exposed ground. Keep the bridge clear.
  const bank = [];
  for (let i = 0; i < 5400; i++) {
    const x = 130 + rand() * 183,
      z = 47 + rand() * 103,
      y = H(x, z);
    if (y < -0.36 || y > 0.39 || Math.abs(x - 223 + 0.42 * (z - 98)) < 2) continue;
    for (let j = 0; j < 19; j++) {
      const u = x + rand() * 0.54,
        v = z + rand() * 0.6,
        h = 0.14 + rand() * 0.56;
      bank.push(
        u - 0.028,
        y - 0.09,
        v,
        u + 0.028,
        y - 0.09,
        v,
        u + rand() * 0.22 - 0.11,
        y + h,
        v + rand() * 0.26 - 0.13,
      );
    }
  }
  const reeds = new T.BufferGeometry();
  reeds.setAttribute("position", new T.Float32BufferAttribute(bank, 3));
  reeds.computeVertexNormals();
  keep(new T.Mesh(reeds, new T.MeshLambertMaterial({ color: 0x434c18, side: T.DoubleSide })));
  function update(cam, fly, night, t) {
    time.value = t;
    updateTrees(cam, fly, night);
    water.material.uniforms.dark.value = night ? 1 : 0;
    sky.visible = !night && !fly;
    sky.position.copy(cam.position);
    const { x, z } = cam.position;
    blendMirror.value =
      quality >= 2 && !fly && !night && cam.position.y > 0 && Math.hypot(x - 223, z - 98) < 55 ? 1 : 0;
    if (blendMirror.value && t - lastMirror > 0.09) {
      lastMirror = t;
      mirror.copy(cam);
      mirror.position.y = -0.8 - cam.position.y;
      mirror.rotation.x = -cam.rotation.x;
      mirror.updateMatrixWorld();
      mirrorVP.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
      renderer.clippingPlanes = [clip];
      water.visible = false;
      renderer.setRenderTarget(reflected);
      renderer.render(scene, mirror);
      renderer.setRenderTarget(null);
      renderer.clippingPlanes = [];
      water.visible = true;
    }

    if (quality >= 2 && !fly && Math.hypot(lastX - x, lastZ - z) > 15) {
      lastX = x;
      lastZ = z;
      sun.target.position.set(x, H(x, z), z);
      sun.position.copy(sun.target.position).add(new V(63, 78, -40));
      renderer.shadowMap.needsUpdate = true;
    }
  }
  return { plant, update, landMat, water };
}
