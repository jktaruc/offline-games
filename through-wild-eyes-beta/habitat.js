// V2's shared terrain, vector surfaces, structure models and tree profiles.
// Flight coordinates are metres east, up and south in the explorer's frame.
function habitat(canvas, [D, detail, base, relief, profiles, groves, context], quality, gl) {
  const T = THREE,
    V = T.Vector3;
  const small = matchMedia("(pointer:coarse)").matches || innerWidth < 800;

  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    antialias: !small && quality >= 2,
    alpha: false,
  });
  renderer.outputEncoding = T.sRGBEncoding;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(61, 1, 0.024, 390);
  const sun = new T.DirectionalLight("#fff0ce", 1.03);
  sun.position.set(63, 78, -40);
  scene.background = new T.Color("#b0dce9");
  scene.fog = new T.Fog(0xc0dce1, 77, 340);
  const ambient = new T.HemisphereLight("#deeefe", "#a59d87", 0.64);
  scene.add(ambient, sun);
  const viewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
  const bufferLimit = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
  function fit() {
    const aspect = innerWidth / innerHeight;
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio || 1,
        [0.8, 1.18, 1.6, 2][quality],
        Math.min(viewport[0], bufferLimit) / innerWidth,
        Math.min(viewport[1], bufferLimit) / innerHeight,
        Math.sqrt([235000, 455000, 1900000, 3600000][quality] / (innerWidth * innerHeight)),
      ),
    );
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = aspect;
    camera.fov = aspect < 1 ? 72 : 56;
    camera.updateProjectionMatrix();
  }
  fit();
  window.addEventListener("resize", fit);
  const grid = Float32Array.from(new Uint8Array(base), (b) => (b - 12) / 5);
  const patch = new DataView(relief);
  for (let j = 0; j < 97; j++)
    for (let i = 0; i < 129; i++)
      grid[(240 + j) * 385 + 176 + i] = patch.getInt16((j * 129 + i) * 2, true) / 100;
  function H(x, z) {
    const u = Math.max(0, Math.min(383.99, (x + 640) / 4)),
      v = Math.max(0, Math.min(511.99, (z + 960) / 4)),
      i = Math.floor(u) + 385 * Math.floor(v),
      a = u % 1,
      b = v % 1;
    const h = (k) => grid[i + k];
    return a + b <= 1
      ? h(0) * (1 - a - b) + h(1) * a + h(385) * b
      : h(386) * (a + b - 1) + h(385) * (1 - a) + h(1) * (1 - b);
  }
  // The far ground only shows through beyond the shared fine surface mask.
  const page = document.createElement("canvas");
  const textureScale = quality === 0 ? 0.5 : 1;
  page.width = 1536 * textureScale;
  page.height = 2048 * textureScale;
  const ink = page.getContext("2d");
  ink.scale(textureScale, textureScale);
  ink.translate(640, 960);
  ink.fillStyle = "#a1a585";
  ink.fillRect(-640, -960, 1536, 2048);
  function trace(c, a) {
    c.beginPath();
    for (const p of a) c.lineTo(...p);
  }
  function fill(a, c) {
    trace(ink, a);
    ink.fillStyle = c;
    ink.fill();
  }
  for (const a of D.park) fill(a, "#8f9f52");
  for (const a of D.water) fill(a, "#497779");
  for (const [a, w] of D.roads) {
    trace(ink, a);
    ink.lineWidth = w;
    ink.strokeStyle = w > 4 ? "#777977" : "#d9cab7";
    ink.stroke();
  }
  for (const [a] of D.buildings) fill(a, "#9d9383");
  const texture = new T.CanvasTexture(page);
  texture.encoding = T.sRGBEncoding;
  const nature = landscape({
    scene,
    renderer,
    quality,
    D,
    detail,
    H,
    texture,
    sun,
    profiles,
    trace,
  });
  for (let x = -128; x < 896; x += 256)
    for (let z = -448; z < 832; z += 256) {
      const g = new T.PlaneGeometry(256, 256, 64, 64);
      g.rotateX(-Math.PI / 2);
      const a = g.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const u = a.getX(i) + 128 + x,
          v = a.getZ(i) + 128 + z;
        a.setXYZ(i, u, H(u, v), v);
        g.attributes.uv.setXY(i, (u + 640) / 1536, 1 - (v + 960) / 2048);
      }
      g.computeVertexNormals();
      const m = new T.Mesh(g, nature.landMat);
      m.receiveShadow = true;
      scene.add(m);
    }
  const firstWall = scene.children.length;
  heritage({ scene, H, detail, solids: [], quality });
  // Shade existing wall bases, sash recesses and cornices in model space.
  // No second copy of the landmark or new material passes on mobile.
  for (const mesh of scene.children.slice(firstWall)) {
    const attributes = mesh.geometry?.attributes;
    if (!attributes?.color) continue;
    const { position, normal, color } = attributes;
    for (let i = 0; i < position.count; i++) {
      const top = Math.max(0, normal.getY(i)),
        y = position.getY(i);
      const daylight = 0.78 + 0.22 * T.MathUtils.smoothstep(y, 0.05, 1.55);
      const roofShade = Math.abs(normal.getY(i)) < 0.12 && y > 8 ? 0.75 : 1;
      const gain = daylight * roofShade * (0.89 + 0.13 * top);
      color.setXYZ(i, color.getX(i) * gain, color.getY(i) * gain, color.getZ(i) * gain);
    }
  }
  const trees = [];
  function tree(x, z, kind, scale, authored) {
    const y = H(x, z);
    if (y < -0.25) return;
    trees.push({
      x,
      y,
      z,
      kind,
      scale,
      angle: (x * 37 + z * 71) % 6.28,
      pilot: authored || (x > 115 && x < 520 && z > 28 && z < 363),
      authored,
    });
  }
  for (const p of groves) tree(...p, true);
  const data = new DataView(context);
  for (let i = 0; i < context.byteLength; i += 6) {
    const x = data.getInt16(i, true) / 10,
      z = data.getInt16(i + 2, true) / 10;
    if (x > -210 && x < 830 && z > -300 && z < 700)
      tree(x, z, data.getUint8(i + 4) >> 6, data.getUint8(i + 5) / 154, false);
  }
  nature.plant(trees);
  riverLight(nature, H, trees);

  const land = nature.landMat;
  const originalGround = land.onBeforeCompile;
  land.onBeforeCompile = function (shader, renderer) {
    originalGround.call(this, shader, renderer);
    shader.vertexShader =
      "varying float terrainHeight;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nterrainHeight=position.y;",
      );
    shader.fragmentShader =
      "varying float terrainHeight;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
        #include <color_fragment>
        float shore = 1.-smoothstep(-.32,.21,terrainHeight+.17*(grit-.55));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.104,.08,.048)*(.6+grit),shore*.78);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.9,1.03,1.08),weights.b*blend);
      `,
      );
  };
  // Shade the crown by shoot height and tree position.
  // A flying camera may pass straight through leaf clusters. Cut back
  // only the sprays near the lens, preserving the explorer’s wind shader.
  const canopy = new Set();
  for (const m of scene.children) {
    if (m.isInstancedMesh && m.material.alphaTest > 0) canopy.add(m.material);
  }
  for (const mat of canopy) {
    const wind = mat.onBeforeCompile;
    mat.onBeforeCompile = function (shader, renderer) {
      wind.call(this, shader, renderer);
      shader.vertexShader =
        "varying vec3 flightPos; varying float crownLight;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          "#include <project_vertex>\nflightPos=mvPosition.xyz; crownLight=.77+.34*smoothstep(1.,14.,position.y)+.09*sin(instanceMatrix[3].x*.65);",
        );
      shader.fragmentShader =
        "varying vec3 flightPos; varying float crownLight;\n" +
        shader.fragmentShader.replace(
          "#include <alphatest_fragment>",
          `
        diffuseColor.rgb*=mix(vec3(.84,.98,1.06),vec3(1.13,1.07,.94),smoothstep(.8,1.2,crownLight))*crownLight;
        float dist=max(.001,length(flightPos));
        float along=max(0.,-flightPos.z/dist);
        float guard=2.4 + pow(along,6.)*3.6;
        diffuseColor.a*=smoothstep(guard,guard+4.,dist);
        #include <alphatest_fragment>
       `,
        );
    };
    mat.customProgramCacheKey = () => (mat.vertexColors ? "flight-sprays" : "flight-crowns");
  }
  // Noller Footbridge. Match the pilot deck and handrails with instanced beams.
  const [[x, z], [u, v]] = D.bridges[0],
    L = Math.hypot(u - x, v - z);
  const low = Math.max(1, H(x, z)) + 0.14,
    high = Math.max(1, H(u, v)) + 0.14;
  const deck = new T.Group();
  deck.position.set((x + u) / 2, (low + high) / 2, (z + v) / 2);
  deck.rotation.set(Math.atan2(low - high, L), Math.atan2(u - x, v - z), 0, "YXZ");
  scene.add(deck);
  const boards = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), 120);
  deck.add(boards);
  let count = 0;
  function board(X, Y, Z, w, h, d, c) {
    boards.setMatrixAt(count, new T.Matrix4().makeScale(w, h, d).setPosition(X, Y, Z));
    boards.setColorAt(count++, new T.Color(c).convertSRGBToLinear());
  }
  board(0, -0.22, 0, 2, 0.44, L + 0.5, 0xae9b79);
  for (const sign of [-1, 1]) {
    for (let i = -L / 2; i <= L / 2; i += 2.5)
      board(sign * 0.98, 0.6, i, 0.12, 1.2, 0.12, 0x45504b);
    for (const y of [0.53, 1.17]) board(sign * 0.98, y, 0, 0.14, 0.1, L, 0xe7dfcd);
  }
  // Dark stringers and cross beams under the existing deck are most visible
  // at water level. Dimensions are visual estimates within the bridge envelope.
  for (const sign of [-1, 1]) board(sign * 0.74, -0.455, 0, 0.15, 0.22, L, 0x544d43);
  for (let i = -L / 2; i <= L / 2; i += 2.5) board(0, -0.51, i, 1.8, 0.12, 0.16, 0x675950);
  boards.count = count;
  // Conservative clearance envelopes give the bird time to climb before the roofline.
  const house = H(220, 236),
    gate = H(480, 308);
  function obstacle(X, Z) {
    const f = ((X - x) * (u - x) + (Z - z) * (v - z)) / (L * L);
    if (f >= 0 && f <= 1 && Math.abs((X - x) * (v - z) - (Z - z) * (u - x)) / L < 1.26)
      return low + f * (high - low) + 1.26;
    let a = X - 218.3,
      b = Z - 236.9;
    if (Math.abs(a) < 30 && Math.abs(b) < 35) {
      const i = Math.abs(0.272 * a - 0.962 * b),
        j = 0.962 * a + 0.272 * b;
      if (i < 11 && j > -8.5 && j < 11.8) return house + 10.7;
      if (i < 28.3 && j > -17 && j < 5.3) return house + 8;
    }
    a = X - 479.8;
    b = Z - 309.43;
    const i = 0.215 * a - 0.977 * b,
      j = 0.977 * a + 0.215 * b;
    if (i > -7 && i < 14.5 && j > -6.5 && j < 5) return gate + (i > -3 && i < 6 ? 13.8 : 7);
    return -Infinity;
  }
  const updateRushes = bankPlants(scene, camera, H, obstacle, quality);
  const branchMat = new T.MeshLambertMaterial({
    map: pixels("bark_bluegum", "#887662", quality),
    color: 0xddc8ac,
  });
  // Static limbs and gum leaves are two draw calls for the whole corridor.
  const sticks = [],
    texcoords = [],
    leaves = [],
    tints = [];
  function twig(a, b, r, s) {
    const d = b.clone().sub(a),
      length = d.length();
    const g = new T.CylinderGeometry(s, r, length + 0.012, r > 0.04 ? 14 : 7);
    g.applyMatrix4(
      new T.Matrix4().makeRotationFromQuaternion(
        new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.normalize()),
      ),
    );
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    const { position, uv } = g.attributes;
    for (const i of g.index.array) {
      sticks.push(position.getX(i), position.getY(i), position.getZ(i));
      texcoords.push(uv.getX(i), uv.getY(i) * Math.max(0.35, length * 0.9));
    }
    g.dispose();
  }
  function tips(p, out, side, id, reach = 0.29) {
    const a = p.clone().addScaledVector(out, reach);
    const b = a.clone().addScaledVector(out, 0.44).addScaledVector(side, 0.23);
    b.y += 0.14;
    const c = b.clone().addScaledVector(out, 0.45).addScaledVector(side, -0.27);
    c.y += 0.27;
    twig(a, b, 0.045, 0.031);
    twig(b, c, 0.032, 0.012);
    const fork = b.clone().addScaledVector(side, 0.4).addScaledVector(out, 0.28);
    fork.y -= 0.125;
    twig(b, fork, 0.024, 0.008);
    for (let j = 0; j < 21; j++) {
      const angle = j * 2.39 + id;
      const start = b.clone().lerp(j % 2 ? c : fork, 0.2 + (0.8 * j) / 20);
      // Curled gum blades, with a paler midrib and flattened tip.
      const tint = new T.Color(
        [0x829c70, 0x91a466, 0x648362, 0x526f50][j % 4],
      ).convertSRGBToLinear();
      const sideAxis = new V(Math.cos(angle), 0, -Math.sin(angle));
      function vertex(t, e) {
        const sag = (0.155 + 0.05 * Math.sin(1.8 * angle)) * t * t;
        const w = 0.016 * Math.sin(t * Math.PI);
        const point = start
          .clone()
          .add(new V(0.115 * t * Math.sin(angle), -0.032 * t - sag, 0.115 * t * Math.cos(angle)))
          .addScaledVector(out, 0.059 * t * t)
          .addScaledVector(sideAxis, e * w + 0.013 * Math.sin(t * Math.PI));
        point.y += w * (0.3 * (1 - Math.abs(e)) + e * Math.sin(t * 2 + angle) * 0.4);
        const value = (e === 0 ? 1.27 : 1) * (0.76 + 0.31 * t);
        leaves.push(point.x, point.y, point.z);
        tints.push(tint.r * value, tint.g * value, tint.b * value);
      }
      for (const e of [-1, 1])
        for (let k = 0; k < 3; k++) {
          const t = k / 3,
            u = (k + 1) / 3;
          if (k > 0) {
            vertex(t, 0);
            vertex(t, e);
            vertex(u, e);
          }
          if (k < 2) {
            vertex(t, 0);
            vertex(u, e);
            vertex(u, 0);
          }
        }
    }
  }
  function batch(pos, attr, values, n, material) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute(attr, new T.Float32BufferAttribute(values, n));
    g.computeVertexNormals();
    const m = new T.Mesh(g, material);
    m.castShadow = true;
    scene.add(m);
  }
  // Game branches sprout from the actual transformed centre lines of the v2 trees.
  // Tree index, endpoint x/z, height above trunk base, initial look-at x/z.
  const sites = [
    [21, 250, 234, 4.15, 218, 238],
    [56, 216, 125, 6.1, 170, 78],
    [1, 464, 295, 7.4, 480, 309],
    [29, 278, 243, 7.3, 244, 237],
    [34, 248, 267, 6.4, 305, 281],
    [16, 367, 291, 7.3, 270, 273],
    [14, 382, 306, 5.9, 461, 307],
    [7, 446, 313, 6.5, 367, 292],
    [12, 403, 269, 6.3, 438, 291],
    [6, 455, 319, 6, 477, 308],
    [37, 232, 188, 6, 225, 112],
    [45, 213, 72, 5.4, 180, 86],
    [49, 268, 81, 6.8, 229, 102],
    [54, 163, 106, 6.5, 220, 105],
    [57, 244, 130, 5.8, 221, 88],
    [4, 446, 283, 6, 473, 307],
    [25, 279, 225, 4.4, 345, 285],
    [19, 346, 239, 5.4, 324, 284],
    [32, 308, 255, 6, 373, 292],
    [35, 224, 275, 5.6, 334, 290],
    [39, 204, 204, 6.3, 235, 228],
    [38, 209, 188, 6.9, 214, 135],
    [58, 263, 137, 3.9, 223, 108],
    [52, 302, 104, 4.3, 239, 97],
  ];
  const perches = sites.map(([index, X, Z, h, tx, tz], id) => {
    const t = trees[index],
      origin = new V(t.x, t.y, t.z);
    const line = profiles[t.kind].wood[0];
    const root = line.filter((p) => p[1] * t.scale < h * 0.77).pop();
    const basePoint = new V(...root)
      .multiplyScalar(t.scale)
      .applyAxisAngle(new V(0, 1, 0), t.angle)
      .add(origin);
    const end = new V(X, t.y + h, Z);
    const out = end.clone().sub(basePoint);
    out.y = 0;
    out.normalize();
    const side = new V(out.z, 0, -out.x);
    const elbow = basePoint.clone().lerp(end, 0.42).addScaledVector(side, 0.36);
    const tip = end.clone().addScaledVector(out, -0.47);
    twig(basePoint, elbow, 0.159, 0.107);
    twig(elbow, tip, 0.109, 0.052);
    // Leave level wood on both sides of the mapped perch for two grips.
    twig(tip, end.clone().addScaledVector(out, 0.47), 0.054, 0.045);
    tips(end, out, side, id, 0.46);
    if (quality && id < 15) {
      // Sprays on secondary forks, clear of the grip radius.
      const fork = elbow
        .clone()
        .addScaledVector(side, 1.1)
        .add(new V(0, 1.6, 0.2));
      const direction = side.clone().negate();
      const shoot = fork.clone().addScaledVector(direction, -0.29);
      tips(shoot, direction, out, id + 32);
    }
    twig(
      elbow,
      elbow
        .clone()
        .addScaledVector(side, 1.1)
        .add(new V(0, 1.6, 0.2)),
      0.077,
      0.018,
    );
    return {
      id,
      out,
      pos: end.add(new V(0, 0.049, 0)),
      yaw: Math.atan2(tx - X, Z - tz),
    };
  });
  batch(sticks, "uv", texcoords, 2, branchMat);
  batch(
    leaves,
    "color",
    tints,
    3,
    new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }),
  );
  // Keep V2 daylight and animated water. Add a twilight dome for the roost.
  let light = "day";
  const nightSky = new T.Mesh(
    new T.SphereGeometry(320, 32, 18),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { dusk: { value: 1 } },
      vertexShader: `varying vec3 dir;
   void main(){dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir; uniform float dusk;
   void main(){
    vec3 v=normalize(dir);
    float up=max(v.y,0.);
    vec3 glow=mix(vec3(.32,.42,.58),vec3(.99,.65,.46),dusk);
    vec3 high=mix(vec3(.025,.055,.15),vec3(.095,.165,.37),dusk);
    vec3 sky=mix(glow,high,pow(smoothstep(0.,.58,up),.46));
    float moon=distance(v,normalize(vec3(-.86,.29,-.68)));
    sky+=vec3(1.,.95,.83)*(.13*exp(-moon*11.)+1.-smoothstep(.032,.034,moon));
    vec3 grid=floor(v*245.);
    float star=step(.997,fract(sin(dot(grid,vec3(8.42,56.77,99.4)))*23349.));
    sky+=.65*star*smoothstep(.12,.4,up)*(1.-dusk*.75);
    gl_FragColor=vec4(sky,1.);
   }`,
    }),
  );
  scene.add(nightSky);
  function setLight(name, hour = 12) {
    light = name;
    const day = name === "day",
      dusk = name === "dusk";
    scene.userData.skyPhase = day ? 0 : dusk ? 1 : 2;
    if (scene.userData.coat) scene.userData.coat.uniforms.skyPhase.value = scene.userData.skyPhase;
    nature.water.material.uniforms.twilight.value = dusk ? 1 : 0;
    nightSky.visible = !day;
    nightSky.material.uniforms.dusk.value = dusk ? 1 : 0;
    sun.color.set(day ? "#fff0ce" : dusk ? "#ffb589" : "#a2c1ff");
    sun.intensity = day ? 1.03 : dusk ? 0.69 : 0.29;
    ambient.color.set(day ? "#deeefe" : dusk ? "#a1b2f3" : "#7493dd");
    ambient.groundColor.set(day ? "#a59d87" : dusk ? "#967a83" : "#536193");
    ambient.intensity = day ? 0.64 : dusk ? 0.64 : 0.49;
    scene.fog.near = day ? 77 : dusk ? 47 : 39;
    scene.fog.far = day ? 340 : dusk ? 296 : 245;
    scene.fog.color.set(day ? 0xc0dce1 : dusk ? 0xe79e88 : 0x4a6487);
    if (day && (hour < 8 || hour >= 17)) {
      sun.color.set("#ffdcac");
      ambient.groundColor.set("#b4a084");
      scene.fog.color.set(0xd7dbe0);
      scene.fog.near = 65;
      nature.water.material.uniforms.twilight.value = 0.12;
    }
  }
  function updateLight(clock) {
    updateRushes(camera.position);
    nightSky.position.copy(camera.position);
    nature.update(camera, false, light !== "day", clock);
  }
  // Top-down overview from the same V2 footprints, paths and water as the scene.
  function map(out, player, angle, markSites, aquatic = false) {
    const c = out.getContext("2d");
    c.setTransform(2, 0, 0, 2, -200, -20);
    c.drawImage(page, -640, -960, 1536, 2048);
    if (!aquatic)
      for (const p of perches) {
        c.beginPath();
        c.arc(p.pos.x, p.pos.z, 4, 0, Math.PI * 2);
        c.fillStyle = "#ffda72";
        c.fill();
        c.strokeStyle = "#452c16";
        c.lineWidth = 1.5;
        c.stroke();
      }
    markSites(c, player);
    c.translate(player.x, player.z);
    c.rotate(angle);
    c.beginPath();
    c.moveTo(0, -13);
    c.lineTo(9, 10);
    c.lineTo(0, 6);
    c.lineTo(-9, 10);
    c.closePath();
    c.fillStyle = "white";
    c.fill();
    c.strokeStyle = "#173540";
    c.lineWidth = 2.6;
    c.stroke();
  }
  return {
    updateLight,
    setLight,
    quality,
    roads: D.roads,
    rigs: new Map(),
    map,
    scene,
    renderer,
    camera,
    nature,
    trees: trees.filter((t) => t.pilot),
    H,
    perches,
    obstacle,
    small,
  };
}

// Read the same DEM as the duck's wet test. The short-range mask stores
// submerged depth and approximate canopy coverage, not surveyed water colour.
function riverLight(nature, H, trees) {
  const n = 128,
    data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; ++j)
    for (let i = 0; i < n; ++i) {
      const k = 4 * (j * n + i);
      data[k] = Math.round(
        255 * THREE.MathUtils.clamp((-0.4 - H(97 + 2 * i, 1 + 2 * j)) / 1.6, 0, 1),
      );
      data[k + 3] = 255;
    }
  for (const tree of trees) {
    const x = (tree.x - 97) / 2,
      z = (tree.z - 1) / 2,
      r = 4.8 * tree.scale;
    for (let j = Math.max(0, Math.floor(z - r)); j < Math.min(n, z + r); ++j)
      for (let i = Math.max(0, Math.floor(x - r)); i < Math.min(n, x + r); ++i) {
        const k = 4 * (j * n + i) + 1;
        const amount = 1 - ((i - x) ** 2 + (j - z) ** 2) / (r * r);
        data[k] = Math.max(data[k], Math.min(255, 400 * amount));
      }
  }
  const bank = new THREE.DataTexture(data, n, n);
  bank.magFilter = bank.minFilter = THREE.LinearFilter;
  bank.needsUpdate = true;
  const material = nature.water.material;
  material.uniforms.bank = { value: bank };
  material.uniforms.twilight = { value: 0 };
  // Low and Medium sample only two textures. High and Ultra reuse the shared
  // reflection target where available. Don't mirror the animal in the near plane.
  material.fragmentShader = `
    uniform mat4 mirrorVP;
    uniform sampler2D reflected, ripples, bank;
    uniform float time, dark, twilight, blendMirror;
    varying vec3 w;
    void main() {
      vec3 v = normalize(cameraPosition - w);
      vec2 uv = w.xz * vec2(.106,.294);
      vec2 wave = texture2D(ripples,uv+time*.018).rg - texture2D(ripples,uv*1.63-time*.026).gr;
      vec2 drift = texture2D(ripples,w.xz*.043+time*vec2(.005,.002)).gr-.45;
      vec2 swell = sin(w.zx*vec2(3.8,2.5) + w.xz*vec2(1.7,3.2) + time*vec2(1.9,1.2) + drift*18.);
      swell *= 1.-smoothstep(12.,38.,distance(cameraPosition,w));
      vec3 normal = normalize(vec3(wave.x*.32+swell.x*.009,1.,wave.y*.35+swell.y*.01));
      vec3 ray = reflect(-v,normal);
      vec2 q = (w.xz-vec2(96.,0.))/256.;
      float depth = texture2D(bank,q+wave*.004).r;
      float fade = smoothstep(0.,.45,depth);
      float cover = texture2D(bank,q + ray.xz*(.033/max(.28,ray.y)) + .029*wave + drift*.021).g;
      float angle = 1.-clamp(dot(v,normal),0.,1.);
      float fresnel = angle*angle*angle;
      float night = dark*(1.-twilight);
      vec3 high = mix(vec3(.55,.72,.83),vec3(.41,.46,.69),twilight);
      vec3 horizon = mix(vec3(.79,.83,.78),vec3(.97,.58,.42),twilight);
      vec3 sky = mix(horizon, high, smoothstep(.04,.53,ray.y));
      sky = mix(sky,vec3(.21,.31,.47),night);
      vec3 leaf = mix(vec3(.175,.28,.20),vec3(.105,.14,.205),dark);
      vec3 env = mix(leaf,sky,smoothstep(.005,.18+.25*cover,ray.y)*(1.-.81*cover));
      if (blendMirror > 0.) {
        vec4 proj = mirrorVP * vec4(w,1.);
        vec2 tc = proj.xy/proj.w*.5+.5+wave*vec2(.026,.094);
        env = mix(env,pow(texture2D(reflected,clamp(tc,.001,.999)).rgb,vec3(.56)),.84);
      }
      vec3 water = mix(vec3(.28,.316,.194),vec3(.107,.217,.202),fade);
      water = mix(water,vec3(.055,.09,.15),dark*.83);
      // The open sky occupies most of the reflected hemisphere at dusk.
      env = mix(env,vec3(.64,.52,.47),twilight*.39);
      float density = .17 + .48*fresnel + .26*twilight;
      vec3 colour = mix(water,env,density*(.61+.39*fade));
      colour *= .78 + .22*smoothstep(0.,.16,depth);
      colour += drift.r*.08 * fade;
      float glint = max(0.,dot(ray,normalize(vec3(-.86,.29,-.68))));
      colour += vec3(.45,.36,.23)*pow(glint,96.)*(.23+.77*twilight);
      gl_FragColor = vec4(colour,1.);
    }`;
}

// Scattered clumps of rushes root on the contour on either side of the river.
// No changes to the water level, terrain, walkways or flight collision shapes.
function bankPlants(scene, camera, H, obstacle, quality) {
  let seed = 7854;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const positions = [],
    colours = [],
    sites = [];
  const count = [7, 10, 14, 16][quality];
  for (let i = 0; i < count; ++i) {
    const a = i * 2.4;
    const x = Math.sin(a),
      z = Math.cos(a),
      size = 0.32 + random() * 0.66;
    const lean = 0.16 + random() * 0.47,
      width = 0.012 + 0.028 * random();
    function vertex(f, side) {
      const r = 0.17 + lean * f * f;
      const b = side * width * (1 - f * 0.68);
      positions.push(x * r + z * b, size * (f - 0.12), z * r - x * b);
      const light = 0.37 + f * 0.72,
        straw = i % 5 === 0 ? 0.21 : 0;
      colours.push(light * (0.14 + straw), light * (0.2 + straw * 0.68), light * 0.043);
    }
    vertex(0, -1);
    vertex(0, 1);
    vertex(0.58, 1);
    vertex(0, -1);
    vertex(0.58, 1);
    vertex(0.58, -1);
    vertex(0.58, -1);
    vertex(0.58, 1);
    vertex(1, 0);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  const object = new THREE.Object3D();
  for (let z = 38; z < 164; z += 1.3)
    for (let x = 129; x < 316; x += 1.3) {
      const h = H(x, z);
      if (h < -0.46 || h > 0.26 || obstacle(x, z) > h || Math.cos(0.33 * x + 0.22 * z) < -0.53)
        continue;
      const size = 0.45 + 0.52 * random();
      for (let j = 0; j < (quality > 1 ? 3 : 2); ++j) {
        const X = x + random() * 0.9 - 0.45,
          Z = z + random() * 0.9 - 0.45,
          y = H(X, Z);
        if (y < -0.54 || y > 0.33) continue;
        object.position.set(X, y, Z);
        object.scale.setScalar(size * (0.72 + random() * 0.58));
        object.rotation.y = random() * 6.28;
        object.updateMatrix();
        sites.push({ x: X, z: Z, matrix: object.matrix.clone() });
      }
    }
  const mesh = new THREE.InstancedMesh(
    geometry,
    new THREE.MeshLambertMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
    }),
    sites.length,
  );
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh);
  const previous = new THREE.Vector3(Infinity, 0, 0);
  const limit = [34, 54, 78, 100][quality] ** 2;
  const view = new THREE.Vector3(),
    last = new THREE.Vector3();
  return (position) => {
    camera.getWorldDirection(view);
    if (position.distanceToSquared(previous) < 4 && view.dot(last) > 0.994) return;
    last.copy(view);
    previous.copy(position);
    let i = 0;
    for (const p of sites) {
      const dx = p.x - position.x,
        dz = p.z - position.z;
      const d = dx * dx + dz * dz;
      if (d >= limit || dx * view.x + dz * view.z < -5) continue;
      // Keep dense shore cover up close. Avoid submitting far clumps behind the camera.
      if (quality <= 1 && d > 28 * 28 && Math.floor(p.x * 17 + p.z * 9) & 1) continue;
      mesh.setMatrixAt(i++, p.matrix);
    }
    mesh.visible = i > 0;
    mesh.count = i;
    if (i) mesh.instanceMatrix.needsUpdate = true;
  };
}
