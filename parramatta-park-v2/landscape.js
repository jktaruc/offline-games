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
  const abort = new AbortController(),
    timer = setTimeout(() => abort.abort(), 9000);
  fetch("materials/" + id + ".jpg", { signal: abort.signal })
    .then((r) => r.blob())
    .then((blob) => {
      const img = new Image(),
        url = URL.createObjectURL(blob);
      img.onload = () => {
        c.width = c.height = 512;
        ctx.drawImage(img, 0, 0);
        tex.needsUpdate = true;
        URL.revokeObjectURL(url);
      };
      img.onerror = () => URL.revokeObjectURL(url);
      img.src = url;
    })
    .catch(() => {})
    .finally(() => clearTimeout(timer));
  return tex;
}
function surface(mat, id, quality) {
  mat.map = pixels(id, id === "roof_slates_02" ? "#948e83" : "#b18974", quality);
  if (quality) {
    mat.normalMap = pixels(id + "_nor", "#8080ff", quality, false);
    mat.normalScale.set(0.65, 0.65);
  }
}
function landscape({ scene, renderer, quality, D, detail, H, texture, sun, ink, trace }) {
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
    res = quality ? 2048 : 1024;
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
  ao.width = ao.height = 1024;
  const ac = ao.getContext("2d");
  ac.scale(2, 2);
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
    road = pixels("asphalt_02", "#646464", quality);
  const landMat = new T.MeshStandardMaterial({ map: texture, roughness: 1 });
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
   vec3 weights=texture2D(mask,q).rgb;
   vec3 lawn=mapTexelToLinear(texture2D(grass,world/3.7)).rgb;
   float value=dot(lawn,vec3(.35,.55,.1));
   float patchiness=texture2D(grass,world/53.).g+texture2D(grass,world/17.).g-.85;
   lawn=mix(vec3(.13,.18,.052),vec3(.34,.33,.095),clamp(.42+patchiness*1.9,0.,1.))*(.32+value*3.8);
   vec3 path=mapTexelToLinear(texture2D(gravel,world/3.)).rgb*vec3(1.08,.92,.74);
   vec3 street=mapTexelToLinear(texture2D(road,world/4.)).rgb;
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
      new T.SphereGeometry(1100, 32, 16),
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
  if (quality) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    sun.castShadow = true;
    const size = [0, 1024, 2048, 4096][quality];
    sun.shadow.mapSize.set(size, size);
    Object.assign(sun.shadow.camera, { left: -53, right: 53, top: 53, bottom: -53, near: 1, far: 240 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -0.00025;
    sun.shadow.normalBias = 0.038;
    scene.add(sun.target);
  }
  // Draw branch sprays once. Their irregular alpha silhouette is shared by instanced crowns.
  function spray() {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const a = c.getContext("2d");
    for (let i = 0; i < 60; i++) {
      const t = rand() * 6.283,
        r = Math.sqrt(rand()) * 191,
        x = 256 + Math.cos(t) * r,
        y = 253 + Math.sin(t) * r * 0.86;
      a.strokeStyle = "#756a4b";
      a.lineWidth = 1.6;
      a.beginPath();
      a.moveTo(256, 322);
      a.quadraticCurveTo(x, 275, x, y);
      a.stroke();
      const light = 51 + rand() * 112 + (300 - y) * 0.2;
      for (let j = 0; j < 39; j++) {
        const s = rand() * 6.28,
          d = rand() * 58,
          k = Math.min(255, light + rand() * 85);
        a.fillStyle = "rgb(" + k + "," + k + "," + k + ")";
        a.beginPath();
        a.ellipse(
          x + Math.cos(s) * d,
          y + Math.sin(s) * d,
          1.5 + rand() * 2.4,
          5 + rand() * 7,
          s * 0.43,
          0,
          6.29,
        );
        a.fill();
      }
    }
    return new T.CanvasTexture(c);
  }
  const swaying = [];
  function plant(trees) {
    const bark = new T.MeshStandardMaterial({ roughness: 1 });
    surface(bark, "bark_bluegum", quality);
    const crown = new T.MeshLambertMaterial({ map: spray(), alphaTest: 0.52, side: T.DoubleSide });
    crown.onBeforeCompile = (s) => {
      s.uniforms.clock = time;
      s.vertexShader =
        "uniform float clock;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          `
    #include <begin_vertex>
    transformed.x+=.008*sin(clock*1.4+instanceMatrix[3].x)*uv.y;
   `,
        );
    };
    const leafDepth = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking,
      map: crown.map,
      alphaTest: 0.52,
      side: T.DoubleSide,
    });
    const cells = new Map(),
      o = new T.Object3D();
    for (const { x, y, z, s, t } of trees) {
      const close = x > 122 && x < 557 && z > 12 && z < 396;
      const key = Number(close) + ":" + Math.floor(x / 90) + "," + Math.floor(z / 90);
      if (!cells.has(key)) cells.set(key, { wood: [], leaves: [], close });
      const { wood, leaves } = cells.get(key),
        fig = t > 0.67;
      function limb(a, b, r, k) {
        const delta = b.clone().sub(a);
        o.position.lerpVectors(a, b, 0.5);
        o.scale.set(r, delta.length() * 1.06, r);
        o.quaternion.setFromUnitVectors(new V(0, 1, 0), delta.normalize());
        o.updateMatrix();
        wood.push([o.matrix.clone(), fig ? 0x99846a : 0xffefdb]);
      }
      function tuft(p, size, count) {
        for (let j = 0; j < count; j++) {
          o.rotation.set(rand() * 0.95 - 0.48, rand() * Math.PI, rand() * 0.88 - 0.44);
          o.position.copy(p);
          o.position.x += (rand() - 0.5) * size * 0.61;
          o.position.y += (rand() - 0.5) * size * 0.65;
          o.position.z += (rand() - 0.5) * size * 0.61;
          o.scale.set(size, size * (0.62 + rand() * 0.48), 1);
          o.updateMatrix();
          const color = new T.Color().setHSL(
            fig ? 0.235 : 0.194 + rand() * 0.06,
            0.24 + rand() * 0.22,
            (fig ? 0.095 : 0.145) + rand() * 0.155,
          );
          leaves.push([o.matrix.clone(), color]);
        }
      }
      const h = s * (fig ? 4.8 : 7.1),
        root = new V(x, y - 0.35, z),
        fork = new V(x + 0.26, y + h * 0.45, z - 0.37);
      if (close) {
        contact(x, z, 7 * s, 0.32);
        contact(x, z, 1.9, 0.65);
        const mid = new V(x - 0.17, y + h * 0.19, z + 0.18);
        limb(root, mid, s * (fig ? 0.46 : 0.31));
        limb(mid, fork, s * (fig ? 0.36 : 0.24));
        const count = quality ? 9 : 6;
        for (let i = 0; i < count; i++) {
          const a = i * 2.4 + t * 7,
            r = (1.1 + rand() * 2.8) * s * (fig ? 1.27 : 1);
          const tip = new V(x + Math.sin(a) * r, y + h * (0.77 + rand() * 0.46), z + Math.cos(a) * r);
          const bend = fork.clone().lerp(tip, 0.52);
          bend.x += rand() - 0.5;
          bend.z += rand() - 0.5;
          limb(fork, bend, s * 0.145);
          limb(bend, tip, s * 0.085);
          tuft(tip, s * (fig ? 5.6 : 4.2), quality ? 4 : 2);
        }
      } else {
        const tip = new V(x, y + h, z);
        limb(root, tip, 0.25 * s);
        tuft(tip, s * (fig ? 10 : 8), 4);
      }
    }
    for (const { wood, leaves, close } of cells.values()) {
      for (const [list, geo, mat] of [
        [wood, new T.CylinderGeometry(0.62, 1, 1, close ? 8 : 5), bark],
        [leaves, new T.PlaneGeometry(), crown],
      ]) {
        const m = new T.InstancedMesh(geo, mat, list.length);
        list.forEach(([matrix, c], i) => {
          m.setMatrixAt(i, matrix);
          m.setColorAt(i, new T.Color(c));
        });
        if (mat === crown) m.customDepthMaterial = leafDepth;
        m.castShadow = m.receiveShadow = close;
        m.frustumCulled = false;
        scene.add(m);
        swaying.push([m, list[0][0].elements.slice(12, 15)]);
      }
    }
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
    for (const [m, [u, , v]] of swaying) m.visible = fly || Math.hypot(x - u, z - v) < 315;
    if (quality && !fly && Math.hypot(lastX - x, lastZ - z) > 15) {
      lastX = x;
      lastZ = z;
      sun.target.position.set(x, H(x, z), z);
      sun.position.copy(sun.target.position).add(new V(63, 78, -40));
      renderer.shadowMap.needsUpdate = true;
    }
  }
  return { plant, update, landMat, water };
}
