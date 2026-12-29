// Jeepney City: driving. Arcade jeepney physics, chase camera, input (keyboard + touch), HUD, mini-map, sound.
(() => {
  const W = window.WORLD, U = window.UBeltCore;
  const $ = s => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- renderer, scene ----------
  const canvas = $('#c');
  if (!window.JEEPNEY_GLB || !window.PROPS_GLB || !window.TEX ||
      !window.THREE?.GLTFLoader || !W || !window.CityDetails || typeof window.FULL !== 'boolean') return CityBoot.fail('files');
  const opts = new URLSearchParams(location.search);
  const quality=window.UBeltQuality.load({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});
  const preset=opts.has('lite')?'low':quality.value.graphics;
  let lowGraphics = preset==='low';
  W.streetDensity=quality.value.pedestrians;
  W.trafficDensity=quality.value.traffic;
  for(const key of Object.keys(quality.value)){
    const el=$('#city-'+key);el.value=quality.value[key];
    el.addEventListener('change',()=>{
      if($('#garage').hidden || window.CityUpdates?.busy)return;
      quality.value[key]=el.value;
      if(key==='pedestrians')W.streetDensity=el.value;
      if(key==='traffic')W.trafficDensity=el.value;
      if(!quality.save())return;
      if(key==='graphics'){
        opts.delete('lite');
        const qs=opts.toString();
        location.replace(location.pathname+(qs?'?'+qs:'')+location.hash);
      }
    });
  }
  function getGL(low) {
    const options = { antialias: !low, alpha: true, depth: true, stencil: true };
    try { return canvas.getContext('webgl2', options) || canvas.getContext('webgl', options); }
    catch { return null; }
  }
  let context = opts.has('map') ? null : getGL(lowGraphics);
  if (!context && !lowGraphics && !opts.has('map')) { lowGraphics = true; context = getGL(true); }
  const mapMode = !context;
  if (mapMode) { context = {isContextLost:()=>false}; lowGraphics=true; document.documentElement.dataset.graphics='map'; }
  // canvas-drawn textures (signs, facades, asphalt...) hold sRGB colours: tag them so tone mapping shows them true
  const BaseCanvasTexture = THREE.CanvasTexture;
  THREE.CanvasTexture = class extends BaseCanvasTexture { constructor(...a) { super(...a); this.colorSpace = THREE.SRGBColorSpace; } };
  let renderer;
  try { renderer = mapMode ? window.UBeltCanvas(canvas,W,()=>({P,pax,npc,mode:camMode,started,paint:jeep.userData.body.color.getHex(),checkpoint:days.D.cp})) : new THREE.WebGLRenderer({ canvas, context, antialias: !lowGraphics }); }
  catch { return CityBoot.fail('gpu'); }
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const ratioLimit=preset==='medium'?1.15:preset==='high'?1.55:matchMedia("(pointer: coarse)").matches?1.25:1.6;
  renderer.setPixelRatio(Math.min(ratioLimit,devicePixelRatio||1));   // phones and iPads: fewer pixels, steadier frame rate
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fd4f5);
  scene.fog = new THREE.Fog(0x9fd4f5, 90, 460);   // soft haze toward the edge of town
  const camera = new THREE.PerspectiveCamera(60, 1, 0.5, 900);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a9a70, 2.2); scene.add(hemi);   // three r159 lights are physically based: bigger numbers
  const sun = new THREE.DirectionalLight(0xffe2b8, 1.8); sun.position.set(80, 140, 40); scene.add(sun, sun.target);   // warm tropical sun
  // real shadows, only in a box around the jeep (cheap enough for iPads; off in low-power mode)
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  sun.castShadow = true; sun.shadow.mapSize.setScalar(preset==='medium'?512:1024); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix();
  const SUN_OFF = sun.position.clone();
  // sky reflections for the chrome: a painted sky/horizon/road panorama, pre-filtered once
  if (!mapMode) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#5f9fd8'); gr.addColorStop(0.45, '#cfe6f7'); gr.addColorStop(0.5, '#f4efe4'); gr.addColorStop(0.53, '#8c8577'); gr.addColorStop(1, '#3e3e42');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    for (let k = 0; k < 40; k++) { g.fillStyle = `hsl(${(k * 47) % 360},35%,${55 + (k % 3) * 8}%)`; g.fillRect(k * 13, 112 - (k * 7) % 18, 12, 16 + (k * 7) % 18); }   // a row of buildings on the horizon
    const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping;
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(t).texture; pm.dispose();
  }
  if (!mapMode) W.build(scene); else {W.boxTrees=new THREE.Group();}
  const showMarket = () => {};
  scene.traverse(o => { if (!o.isMesh) return; o.receiveShadow = true; o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; if (b.max.y - b.min.y > 1 && !o.material.transparent) o.castShadow = true; });

  // ---------- the jeepney (front is +z) ----------
  function makeJeep() {
    const g = new THREE.Group();
    const m = c => new THREE.MeshLambertMaterial({ color: c });
    const chrome = new THREE.MeshPhongMaterial({ color: 0xf4f7fa, shininess: 80, specular: 0xffffff });
    const dark = m(0x22303a), red = m(0xd23f2a), yellow = m(0xf2b632), blue = m(0x1f5fa8), black = m(0x1b1b1b);
    const box = (w, h, l, mat, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mat); b.position.set(x, y, z); g.add(b); return b; };
    // rounded box (bevelled edges) for the big body panels
    const rbox = (w, h, l, r, mat, x, y, z) => {
      const b = r / 2, s = new THREE.Shape(), W2 = w / 2 - b, H2 = h / 2 - b, rr = Math.max(0.01, r - b);
      s.moveTo(-W2 + rr, -H2); s.lineTo(W2 - rr, -H2); s.quadraticCurveTo(W2, -H2, W2, -H2 + rr); s.lineTo(W2, H2 - rr); s.quadraticCurveTo(W2, H2, W2 - rr, H2);
      s.lineTo(-W2 + rr, H2); s.quadraticCurveTo(-W2, H2, -W2, H2 - rr); s.lineTo(-W2, -H2 + rr); s.quadraticCurveTo(-W2, -H2, -W2 + rr, -H2);
      const geo = new THREE.ExtrudeGeometry(s, { depth: l - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 4 });
      geo.translate(0, 0, -(l - 2 * b) / 2);
      const m2 = new THREE.Mesh(geo, mat); m2.position.set(x, y, z); g.add(m2); return m2;
    };
    rbox(2.3, 1.5, 5.4, 0.22, chrome, 0, 1.55, -0.7);       // passenger body
    rbox(2.5, 0.16, 5.9, 0.08, chrome, 0, 2.38, -0.6);      // roof
    g.userData.hood = rbox(2.0, 0.9, 1.9, 0.3, chrome, 0, 1.2, 2.9);   // hood
    g.userData.glass = [box(2.1, 0.85, 0.1, dark, 0, 2.0, 2.0)];   // windshield (hidden from the driver's seat, with the side windows)
    box(1.7, 0.7, 0.1, chrome, 0, 1.15, 3.86);              // grille
    for (const s of [-1, 1]) {
      box(0.35, 0.25, 0.1, m(0xfff6c8), s * 0.7, 1.55, 3.87);   // headlights
      for (let k = 0; k < 5; k++) g.userData.glass.push(box(0.05, 0.55, 0.75, dark, s * 1.16, 1.95, 1.2 - k * 0.95));   // side windows
      box(0.04, 0.12, 5.4, red, s * 1.16, 1.4, -0.7);       // stripes
      box(0.04, 0.08, 5.4, yellow, s * 1.16, 1.24, -0.7);
      box(0.04, 0.08, 5.4, blue, s * 1.16, 1.12, -0.7);
      const horse = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.6, 5), chrome); horse.position.set(s * 0.6, 1.95, 3.5); g.add(horse);
    }
    box(1.5, 1.2, 0.08, dark, 0, 1.6, -3.42);               // rear entrance
    box(1.6, 0.12, 0.5, chrome, 0, 0.75, -3.6);              // rear step
    for (const s of [-1, 1]) {
      box(0.3, 0.9, 0.06, red, s * 0.98, 1.55, -3.42);       // rear corner stripes
      box(0.3, 0.2, 0.08, m(0xff3b2f), s * 0.98, 1.0, -3.44); // taillights
      box(0.08, 0.08, 5.6, chrome, s * 1.15, 2.6, -0.6);      // roof rack rails
      box(0.1, 0.3, 0.2, chrome, s * 1.25, 2.1, 2.1);         // side mirrors
    }
    box(2.3, 0.18, 0.06, yellow, 0, 2.15, -3.43);           // rear roof trim
    const wheelG = new THREE.CylinderGeometry(0.52, 0.52, 0.4, 14); wheelG.rotateZ(Math.PI / 2);
    const wheels = [];
    for (const [x, z] of [[-1.05, 2.6], [1.05, 2.6], [-1.05, -2.3], [1.05, -2.3]]) { const w = new THREE.Mesh(wheelG, black); w.position.set(x, 0.52, z); g.add(w); wheels.push(w); }
    // route sign on the roof front
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#d23f2a'; x.font = 'bold 40px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BAYAN', 128, 34);
    const signTex = new THREE.CanvasTexture(c);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.45), new THREE.MeshBasicMaterial({ map: signTex })); sign.position.set(0, 2.68, 2.33); g.add(sign);
    g.userData.routeBoard = sign;
    g.userData.body = chrome;
    g.userData.setSign = t => { x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#d23f2a'; x.font = `bold ${t.length > 6 ? 32 : 40}px sans-serif`; x.fillText(t, 128, 34, 240); signTex.needsUpdate = true; };
    g.userData.wheels = wheels;
    g.userData.proc = [...g.children].filter(o => o !== sign);   // the box model, swapped out once the Blender model loads
    const shadow = W.softShadow(3.6, 8.6); shadow.position.set(0, 0.04, -0.2); g.add(shadow);
    // Keep only the instances waiting for the initial GLB. Town traffic turns
    // over throughout the shift, including spawns rejected before first draw.
    g.userData.retire = () => {
      pendingJeeps.delete(g);
      signTex.dispose(); sign.material.dispose();
      g.userData.releasePaint?.();
      // Direct planes belong to this vehicle (plates, brake lights and shadow).
      // GLB wheels and the shared lamp/shadow materials belong to the scene.
      for (const child of g.children) if (child.geometry?.type === 'PlaneGeometry') child.geometry.dispose();
    };
    if (MODEL) applyModel(g); else pendingJeeps.add(g);
    return g;
  }
  // ---------- the Blender jeepney (assets/jeepney.blend → jeepney.glb, embedded in assets/jeepney.glb.js) ----------
  const pendingJeeps = new Set(), envMats = new Set();
  let MODEL = null;
  function applyModel(g) {
    const paint = MODEL.userData.bodyMat.clone(); paint.color.copy(g.userData.body.color); envMats.add(paint);   // keep this jeep's paint
    for (const o of g.userData.proc) g.remove(o);
    const body = MODEL.getObjectByName('Jeep').clone(), hood = MODEL.getObjectByName('Hood').clone();
    for (const o of [body, hood]) { o.traverse(c => { if (c.isMesh && c.material.name === 'Body') c.material = paint; }); g.add(o); }
    const wheels = [[-1.05, 2.6], [1.05, 2.6], [-1.05, -2.3], [1.05, -2.3]].map(([x, z]) => { const w = MODEL.getObjectByName('Wheel').clone(); w.position.set(x, 0.52, z); g.add(w); return w; });
    Object.assign(g.userData, { body: paint, hood, wheels, proc: [body, hood, ...wheels] });
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    // painted lettering, the way real jeepneys are signwritten: the route on both sides, a saying on the back
    const deco = (w, h, draw) => { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); draw(c.getContext('2d'), c.width, c.height);
      return new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), transparent: true, roughness: 0.4, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2 }); };
    const L = g.userData.letters || (g.userData.letters = { side: 'BAYAN · PALENGKE', back: 'GOD KNOWS HUDAS NOT PAY' });
    const sideDraw = (x, w, h) => { x.clearRect(0, 0, w, h); x.font = `italic 900 ${h * 0.8}px Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = h * 0.12; x.strokeStyle = '#7a1010'; x.strokeText(L.side, w / 2, h / 2, w * 0.96); x.fillStyle = '#ffd54f'; x.fillText(L.side, w / 2, h / 2, w * 0.96); };
    const sideMat = deco(4, 0.32, sideDraw);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.32), sideMat); p.position.set(s * 1.17, 0.98, -0.7); p.rotation.y = s * Math.PI / 2; g.add(p); }
    const rearDraw = (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#111'; x.font = `900 ${h * 0.7}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(L.back, w / 2, h / 2, w * 0.96); };
    const rearMat = deco(1.4, 0.16, rearDraw);
    // the player can repaint the signwriting from the garage
    g.userData.setLetters = (side, back) => { L.side = side; L.back = back;
      for (const [m, draw] of [[sideMat, sideDraw], [rearMat, rearDraw]]) { const c = m.map.image; draw(c.getContext('2d'), c.width, c.height); m.map.needsUpdate = true; } };
    const rear = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.15), rearMat); rear.position.set(0, 2.18, -3.47); rear.rotation.y = Math.PI; g.add(rear);
    g.userData.proc.push(...g.children.slice(-3));
    g.userData.releasePaint = () => {
      envMats.delete(paint); paint.dispose();
      for (const material of [sideMat, rearMat]) { material.map.dispose(); material.dispose(); }
    };
    if (g === jeep) CityDetails.jeepney(g, body, hood, envMats, W.ROUTES[W.routeIndex].sign);
  }
  if (window.JEEPNEY_GLB && THREE.GLTFLoader) {
    const bin = Uint8Array.from(atob(window.JEEPNEY_GLB), c => c.charCodeAt(0)).buffer;
    new THREE.GLTFLoader().parse(bin, '', gl => {
      MODEL = gl.scene;
      MODEL.traverse(c => {
        if (!c.isMesh) return;
        const m = c.material; envMats.add(m);
        if (m.name === 'Chrome') { m.metalness = 1; m.roughness = 0.18; }
        if (m.name === 'Body') { m.metalness = 0.35; m.roughness = 0.3; MODEL.userData.bodyMat = m; }
        if (m.name === 'Glass') { m.metalness = 0.5; m.roughness = 0.05; }
      });
      pendingJeeps.forEach(applyModel);
      pendingJeeps.clear();
    }, () => CityBoot.fail('files'));
  }
  // Poly Pizza CC0 props (assets/props.glb): model cars for traffic, instanced palms and trees for the town
  if (window.PROPS_GLB && THREE.GLTFLoader) {
    const bin = Uint8Array.from(atob(window.PROPS_GLB), c => c.charCodeAt(0)).buffer;
    new THREE.GLTFLoader().parse(bin, '', gl => {
      const get = n => gl.scene.getObjectByName(n);
      const props = { hatch: get('M_hatch'), wagon: get('M_wagon'), taxi: get('M_taxi') };
      for (const k in props) { const g = new THREE.Group(); g.add(props[k]); props[k] = g; g.traverse(o => { if (o.isMesh) { envMats.add(o.material); o.castShadow = true; } }); }
      // Philippine taxis are white: repaint the model's yellow body (its own copies of the materials, so other props keep theirs)
      // the colour lives in the kit's palette texture, so the taxi gets its own copy with the yellow pixels painted white
      let taxiMap = null;
      props.taxi.traverse(o => { if (!o.isMesh || !o.material.map) return;
        if (!taxiMap) {
          const src = o.material.map, img = src.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
          const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
          for (let i = 0; i < px.length; i += 4) { const r = px[i], gg = px[i + 1], bb = px[i + 2];   // yellow/orange: red and green high, blue low
            if (r > 150 && gg > 100 && bb < 120 && r - bb > 90) { const l = (r + gg) / 2 > 200 ? 242 : 222; px[i] = px[i + 1] = l; px[i + 2] = l - 4; } }
          g.putImageData(d, 0, 0); taxiMap = new THREE.CanvasTexture(c);
          Object.assign(taxiMap, { flipY: src.flipY, colorSpace: src.colorSpace, wrapS: src.wrapS, wrapT: src.wrapT, magFilter: src.magFilter, minFilter: src.minFilter });
        }
        o.material = o.material.clone(); o.material.map = taxiMap; envMats.add(o.material); });
      window.PROPS = props; npc.useProps();
      // trees: one InstancedMesh per tree part, so 200+ trees stay a handful of draw calls
      const o3 = new THREE.Object3D();
      for (const [name, palm] of [['M_palm', true], ['M_tree', false]]) {
        const spots = W.treeSpots.filter(t => t.palm === palm), root = get(name); root.updateMatrixWorld(true);
        root.traverse(m => {
          if (!m.isMesh) return;
          const im = new THREE.InstancedMesh(m.geometry, m.material, spots.length); im.castShadow = true;
          spots.forEach((t, i) => { o3.position.set(t.x, 0.3, t.z); o3.rotation.set(0, t.r, 0); o3.scale.setScalar(t.s); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix.clone().multiply(m.matrixWorld)); });
          scene.add(im);
        });
      }
      W.boxTrees.visible = false;
    }, () => CityBoot.fail('files'));
  }
  const jeep = makeJeep(); scene.add(jeep);

  // ---------- state ----------
  const LANE = W.LANE, MAX_V = 16;
  const spawnS = () => Math.max(3,(W.zones[0]?.s || 25)-15);
  // start on the route, in the curb lane of its first street, facing along it
  const START = (() => { const p = W.routePoint(spawnS()), sg = p.seg; return { x: p.x, z: p.z, h: Math.atan2(sg.dx, sg.dz) }; })();
  const P = { x: START.x, z: START.z, h: START.h, v: 0, steer: 0, bumps: 0, odo: 0, stopT: 0 };
  const keys = { gas: false, brake: false, left: false, right: false };
  let started = false, shake = 0;

  let LEN_K = 1;  // the long jeepney upgrade stretches its collision hull
  const setLength = k => { LEN_K = k; if (typeof kondMesh !== 'undefined') kondMesh.scale.z = 0.85 / k; };
  const blocked=(x,z,h)=>U.hullBlocked(x,z,h,LEN_K,W.onRoad,W.barrierAt);
  // other road users: what the jeep's corners touch ('car' / 'ped' / null)
  const npcHit = (x, z, h) => npc.hitRect(x + Math.sin(h) * 0.25, z + Math.cos(h) * 0.25, h, 1.2, 3.65 * LEN_K);   // the jeep's body: 2.4 × 7.3 m (longer when upgraded)
  let hitCd = 0;
  function crash(kind) {
    if (Math.abs(P.v) < 3 || hitCd > 0) return;
    const cost = kind === 'car' ? Math.min(50, Math.round(5 * Math.abs(P.v))) : 70;   // small bumps in a queue cost less; one mistake stays under ~5 fares
    hitCd = 3; sfx.crash(); shake = 1; fovPunch = 7; P.v *= 1.4;   // bump() right after flips this into a knock-back
    const g = rules.R.grace;   // days 1-3: the first crash of each kind is only a warning, like traffic offences
    if (g && !g[kind]) { g[kind] = true; toast(T(`⚠️ <b>Warning only:</b> ${kind === 'car' ? 'you bumped another vehicle' : 'you bumped a pedestrian'}. ${kind === 'car' ? 'Next time it costs up to −₱50.' : 'Next time it costs −₱70.'}`, `⚠️ <b>Babala lang muna:</b> ${kind === 'car' ? 'nakabangga ka ng sasakyan' : 'nasagi mo ang tumatawid'}. ${kind === 'car' ? 'Sa susunod hanggang −₱50.' : 'Sa susunod −₱70.'}`), 'bad'); return; }
    if (kind === 'car') fine(cost, T(`💥 <b>Crash!</b> You hit another vehicle. −₱${cost} for the damage.`, `💥 <b>Bangga!</b> Nakabangga ka ng sasakyan. −₱${cost} pampagawa.`));
    else fine(cost, T(`😱 <b>Whoa! Close call!</b> You bumped a pedestrian on the crossing. −₱${cost}`, `😱 <b>Hoy! Muntik na!</b> Nasagi mo ang tumatawid. −₱${cost}`));
  }

  const brakeRate = speed => (12 + Math.min(speed,12)*.36) * (days ? days.brakeK() : 1);
  // Conservative stopping distance, including the gentler final few metres.
  const brakeDistance = () => Math.max(P.v, 0) ** 2 / (2 * brakeRate(0));
  function step(dt) {
    const want = wheelSteer ?? (dragSteer == null ? ((keys.left ? 1 : 0) - (keys.right ? 1 : 0)) : dragSteer);
    let nh = U.controls(P,{gas:keys.gas,brake:keys.brake,noFuel:career.noFuel(),park:parking,steer:want},dt,days.brakeK());
    if (P.alignT > 0) {
      // Only active for a pose already inside a curb. Ease parallel, then
      // keep the wheel straight just long enough to drive out of the overlap.
      P.alignT = Math.max(0, P.alignT - dt);
      P.steer = 0;
      nh = P.h + clamp(P.alignH - P.h, -1.5 * dt, 1.5 * dt);
      if (nh !== P.alignH) { P.h = nh; P.v = 0; }
      else if (!npcHit(P.x, P.z, nh) && !blocked(P.x, P.z, nh)) P.alignT = 0;
    }
    const nx = P.x + Math.sin(nh) * P.v * dt, nz = P.z + Math.cos(nh) * P.v * dt;
    hitCd = Math.max(0, hitCd - dt);
    const who = npcHit(nx, nz, nh), stuck = who && npcHit(P.x, P.z, P.h);   // already overlapping: let the jeep drive out
    const moved = !blocked(nx, nz, nh) && (!who || stuck);
    if (moved) { P.x = nx; P.z = nz; P.h = nh; P.odo += Math.abs(P.v) * dt; }
    else if (who) { crash(who); bump(); }
    else if (!blocked(P.x, P.z, nh)) { P.h = nh; bump(); }
    else bump();
    // Nudge a wedged jeep clear in small steps. Never jump to a remote lane.
    P.stuckT = !moved && (keys.gas || keys.brake) ? (P.stuckT || 0) + dt : 0;
    if (P.stuckT > 1 && !P.alignT) unstick(dt);
    laneAssist(dt, want);
    feel(dt);
    shake = Math.max(0, shake - dt * 3);
    pax.update(dt);
    rules.update(dt);
    npc.update(dt);
    payWage(dt);
    career.update(dt);
  }
  // lane assist: after a turn through an intersection, guide the jeep into the right-hand lane of the new street;
  // on a straight road with no steering, settle into the nearest lane (so you can stay out to overtake)
  function laneAssist(dt, want) {
    if(want||P.v<1||W.isCrossing(P.x,P.z)||W.turnCue(P,null))return;
    const near=W.routeNear(P.x,P.z);
    if(near.d>5.1)return;
    const lane=W.routePoint(near.s), dx=lane.x-P.x,dz=lane.z-P.z;
    const heading=Math.atan2(lane.seg.dx,lane.seg.dz), err=U.delta(heading,P.h);
    if(Math.abs(err)>.37)return; // aid only on aligned straights, never turn at junctions
    const a=Math.min(dt*.47,.1), x=P.x+dx*a,z=P.z+dz*a,h=P.h+err*Math.min(dt*1.5,.12);
    if(!blocked(x,z,h)&&!npcHit(x,z,h)){P.x=x;P.z=z;P.h=h;}
  }
  function unstick(dt) {
    P.stuckT = 0;
    if (blocked(P.x, P.z, P.h)) {
      const q=W.nearDrive(P.x,P.z); const h=q?Math.atan2(q.seg.dx,q.seg.dz):P.h;
      P.alignH=P.h+U.delta(Math.abs(U.delta(h,P.h))>Math.PI/2?h+Math.PI:h,P.h);
      P.alignT = 1.8;
      return;
    }
    const d = Math.min(0.1, 2 * dt);
    for (const offset of [Math.PI, Math.PI / 2, -Math.PI / 2, 0]) {
      const a = P.h + offset, x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d;
      if (!blocked(x, z, P.h) && !npcHit(x, z, P.h)) { P.x = x; P.z = z; P.v = 0; return; }
    }
  }
  function bump() {
    if (Math.abs(P.v) > 4) { P.bumps++; shake = Math.min(1, Math.abs(P.v) / 15); sfx.thud(); }
    P.v *= -0.25;
  }

  // ---------- game feel: brake lights, skid marks, air brakes ----------
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 1, 32, 32, 31);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  // brake lights on the player's jeep only: two lamp quads over the taillights and an additive glow, lit while the brake is held
  const brakeL = (() => {
    const off = new THREE.MeshBasicMaterial({ color: 0x5a0d08 }), on = new THREE.MeshBasicMaterial({ color: 0xff3020 });
    const glowM = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xff2a1a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const lamps = [], glows = []; let lit = false;
    for (const s of [-1, 1]) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.2), off); l.position.set(s * 0.98, 1.0, -3.5); l.rotation.y = Math.PI; lamps.push(l);
      const q = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.9), glowM); q.position.set(s * 0.98, 1.0, -3.53); q.rotation.y = Math.PI; q.visible = false; glows.push(q);
    }
    return { add: j => j.add(...lamps, ...glows), set(v) { if (v === lit) return; lit = v; for (const l of lamps) l.material = v ? on : off; for (const q of glows) q.visible = v && !camMode; }, lit: () => lit };
  })();
  brakeL.add(jeep);
  // skid marks: one mesh, a ring buffer of quads whose vertex alpha fades out (one draw call, capped; fewer in low-power mode)
  const SKID_MAX = 120, skidLife = new Float32Array(SKID_MAX), skidPos = new Float32Array(SKID_MAX * 12), skidCol = new Float32Array(SKID_MAX * 16);
  const skidGeo = new THREE.BufferGeometry(); skidGeo.setAttribute('position', new THREE.BufferAttribute(skidPos, 3)); skidGeo.setAttribute('color', new THREE.BufferAttribute(skidCol, 4));
  skidGeo.setIndex(Array.from({ length: SKID_MAX }, (_, i) => [0, 1, 2, 2, 1, 3].map(k => i * 4 + k)).flat());
  const skidMesh = new THREE.Mesh(skidGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }));
  skidMesh.frustumCulled = false; skidMesh.renderOrder = 1; scene.add(skidMesh);
  let skidNext = 0, skidLast = null, stopArmed = false;
  function skidAdd(a, b) {
    const cap = lite ? 40 : SKID_MAX, i = skidNext++ % cap, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, px = -dz / l * 0.15, pz = dx / l * 0.15;
    skidPos.set([a.x + px, 0.05, a.z + pz, a.x - px, 0.05, a.z - pz, b.x + px, 0.05, b.z + pz, b.x - px, 0.05, b.z - pz], i * 12);
    skidLife[i] = 1; skidGeo.attributes.position.needsUpdate = true;
  }
  function feel(dt) {
    brakeL.set(keys.brake && started);
    // skids: hard braking from speed, or a sharp turn fast
    const skid = !camMode && ((keys.brake && P.v > 6) || Math.abs(P.steer) * Math.abs(P.v) / 6 > 1.4);
    if (skid) {
      const w = [-1, 1].map(s => local(s * 1.05, 0, -2.3 * LEN_K));
      if (skidLast && Math.hypot(w[0].x - skidLast[0].x, w[0].z - skidLast[0].z) > 0.6) { skidAdd(skidLast[0], w[0]); skidAdd(skidLast[1], w[1]); skidLast = w; }
      else if (!skidLast) skidLast = w;
    } else skidLast = null;
    let dirty = false;
    for (let i = 0; i < SKID_MAX; i++) if (skidLife[i] > 0) {
      skidLife[i] = Math.max(0, skidLife[i] - dt / 8); const a = skidLife[i] * 0.7;
      for (let k = 0; k < 4; k++) skidCol.set([0.04, 0.04, 0.04, a], (i * 4 + k) * 4);
      dirty = true;
    }
    if (dirty) skidGeo.attributes.color.needsUpdate = true;
    // air brakes: a "pssh" when the jeep comes to a stop at a loading zone
    if (P.v > 2) stopArmed = true;
    if (stopArmed && Math.abs(P.v) < 0.3) { stopArmed = false; if (W.zones.some(z => Math.hypot(z.lane.x - P.x, z.lane.z - P.z) < 12)) sfx.pssh(); }
  }
  const skidCount = () => skidLife.reduce((n, v) => n + (v > 0 ? 1 : 0), 0);

  // ---------- camera ----------
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
  let reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motionButton = $('#p-motion');
  function motionLabel() {
    document.body.classList.toggle('reduced-motion', reducedMotion);
    motionButton.setAttribute('aria-pressed', String(reducedMotion));
    motionButton.textContent = T('Reduce motion', 'Bawasan ang galaw') + (reducedMotion ? ' ✓' : '');
  }
  motionButton.addEventListener('click', () => { reducedMotion = !reducedMotion; motionLabel(); });
  motionLabel();
  let settings={steer:'buttons',sensitivity:1,distance:'normal'};
  try{
    const s=JSON.parse(localStorage.getItem('jc-ubelt/driving-settings')||'{}');
    settings={steer:s.steer==='wheel'?'wheel':'buttons',sensitivity:Number.isFinite(s.sensitivity)?clamp(s.sensitivity,.65,1.45):1,
      distance:['near','normal','far'].includes(s.distance)?s.distance:'normal'};
  }catch{}
  let steerSensitivity=settings.sensitivity, camMode=0, parking=false;
  const mobileInput=window.RoninMobileInput, mobilePrefs=mobileInput?.preferences('jeepney-city-ubelt');
  let mobileSettings=mobilePrefs?.get();
  const applyMobile=next=>{
    mobileSettings=next;
    document.body.dataset.roninSteerSide=next.hand;
    document.body.dataset.roninControlSize=next.size;
  };
  if(mobileInput){
    mobileInput.engineAdapter('three',{release:()=>releaseControls()});
    applyMobile(mobileSettings);
    if(matchMedia('(pointer: coarse)').matches||/[?&]touch\b/.test(location.search)){
      mobileInput.settingsPanel(document.querySelector('#pausemenu .drive-settings'),mobilePrefs,[
        ['hand','Steering side',[['left','Left'],['right','Right']]],
        ['size','Control size',[['small','Small'],['normal','Default'],['large','Large']]],
        ['haptics','Parking brake vibration','bool'],
        ['shake','Camera shake','bool']
      ],applyMobile,{offerFullscreen:true});
    }
  }

  const parkButton=$('#park');
  function park(on=!parking){
    parking=on;parkButton.setAttribute('aria-pressed',String(on));
    if(on)P.stopT=0;
  }
  const steeringMode=$('#p-steer-mode'), sensitivity=$('#p-sensitivity'), distance=$('#p-camera-distance'), wheel=$('#virtual-wheel');
  steeringMode.value=settings.steer;sensitivity.value=String(Math.round(settings.sensitivity*100));distance.value=settings.distance;
  function applyDriveSettings(){
    settings={steer:steeringMode.value,sensitivity:clamp(Number(sensitivity.value)/100,.65,1.45),distance:distance.value};
    steerSensitivity=settings.sensitivity;
    document.body.classList.toggle('wheel-drive',settings.steer==='wheel');
    wheel.hidden=settings.steer!=='wheel';
    try{localStorage.setItem('jc-ubelt/driving-settings',JSON.stringify(settings));}catch{}
  }
  for(const c of [steeringMode,sensitivity,distance])c.addEventListener('input',applyDriveSettings);
  applyDriveSettings();
  const CAM_SIDE = 2.3;   // metres to the left of the jeep (3.2 put the camera over the oncoming lane)
  let kick = 0, camRoll = 0, fovPunch = 0, camPull = 1;   // camera feel: braking kick, roll in turns, crash punch, eased pole/building pull-in
  const local = (lx, y, lz) => new THREE.Vector3(P.x + lx * Math.cos(P.h) + lz * Math.sin(P.h), y, P.z - lx * Math.sin(P.h) + lz * Math.cos(P.h));
  function placeCamera(dt, snap) {
    if (reducedMotion||mobileSettings?.shake===false) { kick = camRoll = fovPunch = 0; if(reducedMotion)fovS = baseFov; }
    if (camMode === 2) {
      const x=local(0,33,-23-Math.max(0,P.v)*.12), target=local(0,0,13);
      if(W.inBlock(x.x,x.z))x.y=55;
      const elevated=x;
      camPos.lerp(elevated,snap?1:1-Math.exp(-dt*5));
      camLook.lerp(target,snap?1:1-Math.exp(-dt*7));
      camera.position.copy(camPos);camera.lookAt(camLook);return;
    }
    if (camMode === 3) {
      camera.position.copy(local(0,1.77,2.29));
      camera.lookAt(local(P.steer*.45,1.67,P.v<-.25?7:18));
      return;
    }
    if (camMode === 1) {   // driver's seat: left side (+x is the jeep's left)
      camera.position.copy(local(0.55, 2.0, 1.7)); camera.lookAt(local(0.45 - P.steer * 1.5, 1.7 - kick * 0.35, 14));   // braking: a small nod
      camera.rotateZ(camRoll * 0.5);
      if (!reducedMotion && mobileSettings?.shake!==false && shake) camera.position.y += (Math.random() - 0.5) * shake * 0.3;
      cockpit.userData.wheel.rotation.z = P.steer * 1.2;
      return;
    }
    const fov = baseFov + (reducedMotion ? 0 : Math.max(0, P.v) * 0.35);   // a wider view at speed feels faster
    fovS += (fov - fovS) * Math.min(1, dt * 3);
    fovPunch = Math.max(0, fovPunch - dt * 20);
    const fv = fovS - fovPunch;   // a crash punches the view in for a moment
    if (Math.abs(camera.fov - fv) > 0.05 || snap) { camera.fov = fv; camera.updateProjectionMatrix(); }
    const back = (settings.distance==="near"?9.2:settings.distance==="far"?15.4:11.8) + (reducedMotion ? 0 : Math.max(0,P.v) * 0.11);
    const want = local(CAM_SIDE, 5.45 + (reducedMotion ? 0 : P.v * 0.045), -back + kick * 1.2);   // a little left and fairly low: a three-quarter view (not out over the oncoming lane)
    const lead = (P.v<-.25?2.6:5) + Math.max(0, P.v) * 0.12 + kick * 1.0;
    const look = local(P.steer * Math.min(1, Math.abs(P.v) / 6), 1.8 - kick * 0.3, lead);
    const follow = 6.1 + Math.abs(P.steer) * 1.8;
    camPos.lerp(want, snap ? 1 : 1 - Math.exp(-dt * follow));
    camLook.lerp(look, snap ? 1 : 1 - Math.exp(-dt * 7));
    camera.position.copy(camPos);
    // a pole between the jeep and the camera: pull the camera in front of it (else half the screen goes black)
    const vx = camPos.x - P.x, vz = camPos.z - P.z, len2 = vx * vx + vz * vz;
    let tMin = 1;
    for (const q of W.camPoles) {
      const qx = q.x - P.x, qz = q.z - P.z; if (qx * qx + qz * qz > len2 + 4) continue;
      const t = (qx * vx + qz * vz) / len2; if (t <= 0.15 || t >= 1.05) continue;
      const ex = qx - vx * t, ez = qz - vz * t; if (ex * ex + ez * ez < (q.r || 0.9) ** 2) tMin = Math.min(tMin, t - 1.2 / Math.sqrt(len2));
    }
    // a building between the jeep and the camera (after a turn the camera swings over a block): pull in the same way
    for (let t = 0.2; t <= 1.0001; t += 0.05) {
      const b = W.inBlock(P.x + vx * t, P.z + vz * t, -2);   // -2: the building line (3 m back, upper floors overhang 0.8 m)
      if (b && b.kind !== 'plaza' && b.kind !== 'court') { tMin = Math.min(tMin, t - 1.2 / Math.sqrt(len2)); break; }
    }
    camPull = snap || tMin < camPull ? tMin : camPull + (tMin - camPull) * Math.min(1, dt * 5);   // pull in at once, ease back out
    if (camPull < 0.999) { const t = Math.max(0.3, camPull); camera.position.x = P.x + vx * t; camera.position.z = P.z + vz * t; }
    if (!reducedMotion && mobileSettings?.shake!==false && shake) camera.position.add(new THREE.Vector3((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, 0));
    camera.lookAt(camLook); camera.rotateZ(camRoll);
    camClear();
  }
  // distance on the ground from (x, z) to a road user's oriented footprint (0 inside it); a pedestrian is a point
  function boxDist(o, x, z) {
    const m = o.mesh, h = m.rotation.y, dx = x - m.position.x, dz = z - m.position.z;
    const f = Math.abs(dx * Math.sin(h) + dz * Math.cos(h)) - (o.len || 0) / 2, r = Math.abs(dx * Math.cos(h) - dz * Math.sin(h)) - (o.wid || 0) / 2;
    return Math.hypot(Math.max(0, f), Math.max(0, r));
  }
  // nothing may fill the lens: hide a road user whose footprint comes within 1.5 m of the camera (a pedestrian: 2 m), and fade a signal box the camera swings up to
  function camClear() {
    const c = camera.position;
    for (const L of [npc.cars, npc.hw, npc.rivals, npc.peds]) for (const o of L) {
      const m = o.mesh, near = boxDist(o, c.x, c.z) < (o.len ? 1.5 : 2);
      if (near && m.visible) { m.visible = false; m.userData.camHid = true; } else if (!near && m.userData.camHid) { m.visible = true; m.userData.camHid = false; }
    }
    rules.camHide(c.x, c.z);
  }

  // ---------- sound ----------
  // everything is synthesized. Mix: engine / sfx / ambience / radio buses -> compressor -> master (mute zeroes the master).
  // Ambience and radio duck under toasts and important sounds.
  const streetMix=window.UBeltAudio.settings({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});
  const sfx = (() => {
    let ac = null, mix = null, E = null, A = null, noiseBuf = null, recordings=null, levels=null, nextBell=0,nextRoof=0;
    let lastT = 0, revS = 0, lastLoad = 0, dipT = 0, nextBeep = 0, nextBird = 0, nextBeat = 0, beatN = 0;
    const BASE = { amb: 0.8, radio: 0.9 }, MASTER = 0.9;
    const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const filt = (type, f, q, to) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; if (to) b.connect(to); return b; };
    const osc = (type, f, to) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; };
    const loopNoise = to => { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.loopStart = Math.random(); s.connect(to); s.start(0, Math.random()); return s; };
    const panner = to => { if (!ac.createStereoPanner) return gain(1, to); const p = ac.createStereoPanner(); p.connect(to); return p; };   // older Safari: no panning
    const set = (param, v, k = 0.08) => param.setTargetAtTime(v, ac.currentTime, k);
    const connectAudio = () => {
      if (ac) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ac = new AC();
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); { const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.25;
      const master = gain(muted() ? 0 : MASTER); comp.connect(master); master.connect(ac.destination);
      levels={vehicles:gain(streetMix.v.vehicles/100,comp),ambience:gain(streetMix.v.ambience/100,comp),music:gain(streetMix.v.music/100,comp)};
      mix = { master, comp, engine: gain(1, levels.vehicles), sfx: gain(1, comp), amb: gain(BASE.amb, levels.ambience), radio: gain(BASE.radio, levels.music) };
      recordings=window.UBeltAudio.create(ac,{street:mix.amb,jeep:mix.engine},()=>!muted());
      // engine: sawtooth fundamental + sub square + a harmonic, low-passed; a firing-rate pulse (diesel knock) on top; plus filtered combustion noise
      const eng = gain(0, mix.engine), knockAmp = gain(0.7, eng), lp = filt('lowpass', 500, 0.9, knockAmp), h2 = gain(0.2, lp);
      const v1 = osc('sawtooth', 40, lp), v2 = osc('square', 20, lp), v3 = osc('sawtooth', 80, h2);
      const knockDepth = gain(0.3, knockAmp.gain), knock = osc('square', 18, knockDepth);   // pulses the level between 0.4 and 1
      const wd = gain(2.5); osc('sine', 7, wd); wd.connect(v1.frequency); wd.connect(v2.frequency);   // the old engine's 7 Hz chug
      const nf = filt('bandpass', 300, 0.7), ng = gain(0, eng); nf.connect(ng); loopNoise(nf);
      // tyre squeal: band-passed noise, driven by cornering and hard braking
      const sq = filt('bandpass', 2400, 6), squealG = gain(0, mix.engine); sq.connect(squealG); loopNoise(sq);
      E = { eng, lp, h2, v1, v2, v3, knock, knockDepth, nf, ng, squealG };
      // ambience bed: distant traffic hum, rain, a fiesta crowd, crickets at night, a passing tricycle
      const hum = gain(0, mix.amb); loopNoise(filt('lowpass', 160, 0.5, hum));
      const rain = gain(0, mix.amb), rf = filt('highpass', 900, 0.3, filt('lowpass', 7000, 0.3, rain)); loopNoise(rf);
      const crowd = gain(0, mix.amb); loopNoise(filt('bandpass', 650, 0.9, crowd));
      const crowdLfo = osc('sine', 0.23, gain(0.012, crowd.gain));
      const crick = gain(0, mix.amb), chirpGate = gain(0.5, crick), pulse = gain(0.5, chirpGate);   // 4.4 kHz, pulsed at 30 Hz, in bursts of ~2 a second
      osc('sine', 4400, pulse); osc('square', 30, gain(0.5, pulse.gain)); osc('square', 1.7, gain(0.5, chirpGate.gain));
      const trikePan = panner(mix.amb), trike = gain(0, trikePan), tf = filt('bandpass', 520, 1.6, trike), tOsc = osc('sawtooth', 92, tf);
      osc('sine', 11, gain(6, tOsc.frequency));   // the two-stroke warble
      const railPan=panner(mix.amb),rail=gain(0,railPan),railFilter=filt('bandpass',208,.72,rail);
      loopNoise(railFilter);osc('sine',48,gain(.10,rail));
      const bellPan=panner(mix.amb), bells=gain(.16,bellPan);
      A = { hum, rain, crowd, crick, trike, trikePan, tOsc, crowdLfo,rail,railPan,bellPan,bells };
    };
    // Browser autoplay policies can suspend or reject Web Audio. Driving is independent.
    function init() {
      try {
        connectAudio();
        if (ac && ac.state !== 'running') ac.resume()?.catch(() => {});
      } catch {
        try { ac?.close()?.catch(() => {}); } catch { /* unavailable */ }
        ac = mix = E = A = levels = recordings = null;
      }
    }
    // a pitched blip on a bus; delay in seconds
    const tone = (f, d, type = 'square', vol = 0.12, delay = 0, to, f2) => {
      if (!ac || muted()) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + delay;
      o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d * 0.8);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g); g.connect(to || mix.sfx); o.start(t); o.stop(t + d + 0.02);
    };
    // a burst of filtered noise (air brake, footsteps, door clunk, snare)
    const burst = (d, type, f, vol, delay = 0, q = 0.8, to, attack = 0.004) => {
      if (!ac || muted()) return; const s = ac.createBufferSource(), b = filt(type, f, q), g = ac.createGain(), t = ac.currentTime + delay;
      s.buffer = noiseBuf; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      s.connect(b); b.connect(g); g.connect(to || mix.sfx); s.start(t, Math.random() * 1.5); s.stop(t + d + 0.05);
    };
    // ambience and radio step back for a moment
    const duck = (depth = 0.5, hold = 1) => {
      if (!mix) return; const t = ac.currentTime;
      for (const k of ['amb', 'radio']) { const p = mix[k].gain; p.cancelScheduledValues(t); p.setTargetAtTime(BASE[k] * depth, t, 0.05); p.setTargetAtTime(BASE[k], t + hold, 0.4); }
    };
    const bird = () => {   // two to four quick rising/falling whistles, somewhere left or right
      const p = panner(mix.amb); if (p.pan) p.pan.value = Math.random() * 1.6 - 0.8;
      const f = 2600 + Math.random() * 1800, n = 2 + (Math.random() * 3 | 0);
      for (let i = 0; i < n; i++) tone(f * (i % 2 ? 1.15 : 1), 0.09, 'sine', 0.025, i * 0.11, p, f * (i % 2 ? 0.85 : 1.35));
    };
    return {
      init,
      mix: () => mix, bus: n => mix && mix[n], duck,
      acousticStats: () => recordings?.stats(),
      level(k,v){if(levels?.[k])set(levels[k].gain,v/100,0.06);},
      streetAudio(on, sources) {
        if(!ac)return;
        on=on&&!document.hidden&&!muted()&&ac.state==='running';
        recordings?.update(on,sources);
        set(A.rail.gain,on?sources.rail.volume*.46:0,.25);
        if(A.railPan.pan)set(A.railPan.pan,sources.rail.pan,.25);
        const t=ac.currentTime;
        if(on&&sources.bell.volume>.06&&t>nextBell&&sources.hour>=6&&sources.hour<=20){
          nextBell=t+70+Math.random()*45;
          set(A.bells.gain,sources.bell.volume*.46,.075);
          if(A.bellPan.pan)set(A.bellPan.pan,sources.bell.pan,.1);
          for(const d of [.16,1.7])for(const [f,v] of [[310,.036],[469,.022],[630,.016],[930,.009]])
            tone(f,2.4,'sine',v,d,A.bells);
        }
        if(on&&sources.roof&&sources.street.volume>.08&&t>nextRoof){
          nextRoof=t+.16+Math.random()*1.4;
          burst(.11,'bandpass',1700+Math.random()*1500,.11*sources.street.volume,0,2.1,mix.amb);
        }
      },
      setMute(m) { if (mix) mix.master.gain.value = m ? 0 : MASTER; },
      engine(v, on, load = 0, slip = 0) {
        if (!ac) return; const t = ac.currentTime, dt = Math.min(0.1, t - lastT); lastT = t;
        const s = Math.min(1, Math.abs(v) / MAX_V), live = on && !muted();
        if (lastLoad > 0.5 && load < 0.5 && s > 0.15) dipT = 0.3;   // lifting off the gas: a short dip in revs
        lastLoad = load; dipT = Math.max(0, dipT - dt);
        revS += (load - revS) * Math.min(1, dt * 5);
        const f = (34 + s * 78 + revS * 14) * (dipT > 0 ? 0.86 + (0.3 - dipT) * 0.3 : 1);
        set(E.v1.frequency, f, 0.04); set(E.v2.frequency, f * 0.5, 0.04); set(E.v3.frequency, f * 2.01, 0.04);
        set(E.lp.frequency, 330 + revS * 700 + s * 450); set(E.h2.gain, 0.12 + revS * 0.3);
        set(E.knock.frequency, f * 0.5, 0.04); set(E.knockDepth.gain, 0.3 * Math.max(0, 1 - s * 3) * (1 - revS * 0.4));   // the knock fades as revs rise
        set(E.nf.frequency, 240 + s * 700 + revS * 300); set(E.ng.gain, live ? 0.25 + revS * 0.5 : 0);
        set(E.eng.gain, live ? 0.05 + s * 0.05 + revS * 0.025 : 0, 0.05);
        set(E.squealG.gain, live ? Math.min(0.05, Math.max(0, slip - 0.55) * 0.12) : 0, 0.04);
        if (live && v < -0.3 && t > nextBeep) { nextBeep = t + 0.9; tone(1050, 0.32, 'square', 0.035); }   // reversing beeper
      },
      // o: { on, hour, rain, fiesta, trikeK 0..1, trikePan -1..1, lite }
      ambience(o) {
        if (!ac) return; const t = ac.currentTime, h = (o.hour || 9) % 24, day = h >= 5.5 && h < 18.5, on = o.on;
        set(A.hum.gain, on ? 0.35 : 0.12, 0.5);
        set(A.crick.gain, on && !day ? 0.012 : 0, 0.8);
        set(A.rain.gain, on && o.rain ? 0.22 : 0, 0.8);
        set(A.crowd.gain, on && o.fiesta ? 0.05 : 0, 0.8); set(A.crowdLfo.frequency, 0.15 + Math.random() * 0.2, 1);
        set(A.trike.gain, on ? o.trikeK * 0.07 : 0, 0.1); if (A.trikePan.pan) set(A.trikePan.pan, o.trikePan, 0.1);
        if (on && day && !o.rain && t > nextBird) { nextBird = t + (o.lite ? 4 : 1.5) + Math.random() * 4; bird(); }
        if (on && o.fiesta && !o.lite) {   // a far-off fiesta band: bombo, snare, and a little brass tune (original)
          if (nextBeat < t) nextBeat = t + 0.05;
          const MEL = [784, 880, 988, 1175, 988, 880, 784, 659];
          while (nextBeat < t + 0.3) {
            const d = nextBeat - t, b = beatN++ % 8;
            if (b % 2 === 0) tone(70, 0.25, 'sine', 0.12, d, mix.radio, 50); else burst(0.12, 'bandpass', 1800, 0.05, d, 0.7, mix.radio);
            if (b % 2 === 0) tone(MEL[(beatN >> 1) % 8] / 2, 0.36, 'sawtooth', 0.012, d, mix.radio);
            nextBeat += 0.36;
          }
        }
      },
      horn() { duck(0.6, 0.5); tone(415, 0.45, 'square', 0.1, 0, mix?.engine); tone(523, 0.45, 'square', 0.08, 0, mix?.engine); },
      horn2() { duck(0.5, 0.8); [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'square', 0.08, i * 0.16, mix?.engine)); },   // the musical busina (original tune)
      ctx: () => ac, muted: () => muted(),
      coin() { tone(2400, 0.05, 'sine', 0.045); tone(3600, 0.04, 'sine', 0.02, 0.01); },   // soft UI click (coin buttons, garage)
      coinExact() { tone(2093, 0.12, 'triangle', 0.08); tone(2637, 0.2, 'triangle', 0.07, 0.07); },   // exact fare: two coins in the tray
      kaching(combo = 0) {   // right change: the register, a semitone higher for each step of the combo
        duck(0.5, 0.6); const k = Math.pow(2, Math.min(combo, 12) / 12);
        [1319, 1760, 2093].forEach((f, i) => tone(f * k, 0.18, 'triangle', 0.08, i * 0.06)); tone(2637 * k, 0.4, 'sine', 0.03, 0.18);
      },
      tip() { [2637, 3136, 3520, 4186].forEach((f, i) => tone(f, 0.12, 'sine', 0.04, 0.1 + i * 0.045)); },   // a little sparkle on top
      fanfare() { duck(0.3, 1.4); [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.4]].forEach(([f, d], i) => { tone(f, i === 3 ? 0.7 : 0.16, 'triangle', 0.1, d); tone(f / 2, i === 3 ? 0.7 : 0.16, 'square', 0.03, d); }); tone(1319, 0.6, 'sine', 0.04, 0.4); },
      chime() { tone(880, 0.2, 'sine', 0.1); tone(1320, 0.3, 'sine', 0.08, 0.08); },
      para() { duck(0.5, 1); tone(1568, 0.12, 'square', 0.06); tone(1568, 0.12, 'square', 0.06, 0.18); },
      bad() { duck(0.5, 0.8); tone(196, 0.35, 'sawtooth', 0.08); tone(185, 0.35, 'sawtooth', 0.05, 0.02); },
      whistle() { duck(0.4, 1); tone(2800, 0.18, 'sine', 0.12); tone(2800, 0.5, 'sine', 0.12, 0.22); },
      thud() { tone(90, 0.25, 'triangle', 0.3, 0, null, 55); burst(0.12, 'lowpass', 600, 0.2); },
      pssh() { burst(0.05, 'bandpass', 2500, 0.08); burst(0.7, 'highpass', 2800, 0.16, 0.06, 0.5, null, 0.03); },   // air brakes at a stop
      board(off) {   // door/step clunk, then footsteps (getting on: up the step; getting off: down to the curb)
        tone(off ? 150 : 120, 0.12, 'square', 0.05, 0, null, 70); burst(0.09, 'lowpass', 900, 0.22);
        for (let i = 0; i < 3; i++) burst(0.06, 'bandpass', off ? 1300 : 900 + i * 150, 0.1, 0.22 + i * 0.24, 1.2);
      },
      crash() {   // metal crunch: a burst of filtered noise plus a low clank and a rattle
        if (!ac || muted()) return; duck(0.3, 1.2);
        burst(0.5, 'lowpass', 1800, 0.5); burst(0.25, 'bandpass', 3500, 0.12, 0.03, 2);
        tone(70, 0.4, 'sawtooth', 0.25, 0, null, 40); tone(310, 0.12, 'square', 0.06, 0.05); tone(260, 0.12, 'square', 0.05, 0.14);
      },
      beep(k = 1) { tone(330 * k, 0.12, 'square', 0.05); tone(330 * k, 0.16, 'square', 0.05, 0.18); },   // other drivers' horns
    };
  })();
  let mutedFlag = CityStore.data.muted;
  const muted = () => mutedFlag;

  // ---------- money, toasts, passengers ----------
  const save0 = CityStore.data.play;
  let money = isFinite(save0.money) ? save0.money : 0;
  // konduktor: hired with money, gives sukli automatically, paid a wage for every minute you drive
  const KOND = { cost: 300, wage: 8, every: 60 };
  let hired = !!save0.konduktor, wageT = 0;
  function earn(x, quiet, category, change) {
    money += x; if (career) career.onEarn(x, category, change);
    if (quiet) return;   // diesel trickling in at the pump: no pulse, no pop
    const m = $('#money'); m.classList.remove('up', 'down'); void m.offsetWidth; m.classList.add(x >= 0 ? 'up' : 'down');
    moneyPop(x);
  }
  // a floating "+₱15" (green) or "−₱60" (red) over the jeep that rises and fades
  const popV = new THREE.Vector3();
  function moneyPop(x) {
    const r = Math.round(x); if (!started || !r) return;
    popV.set(P.x, 3.6, P.z).project(camera);
    if (camMode || popV.z > 1) popV.set(0, -0.15, 0);   // driver's seat: just above the dashboard
    const el = document.createElement('div'), n = document.querySelectorAll('.mpop').length;
    el.className = 'mpop' + (r < 0 ? ' neg' : ''); el.textContent = (r < 0 ? '−₱' : '+₱') + Math.abs(r).toLocaleString();
    el.style.left = ((popV.x + 1) / 2 * innerWidth) + 'px'; el.style.top = ((1 - popV.y) / 2 * innerHeight - n * 26) + 'px';
    document.body.appendChild(el); setTimeout(() => el.remove(), 1300);
  }
  // messages: one at a time, a short queue; 'minor' ones (thanks, tips, exact pay...) are skipped when something else is showing
  const toastQ = []; let toastOn = false, toastGen = 0;
  const keepAmounts = h => h.replace(/[−-]₱[\d,]+/g, m => `<span style="white-space:nowrap">${m}</span>`);   // never split "−₱70" across lines
  function toast(html, kind = '') {
    if (/minor/.test(kind) && (toastOn || toastQ.length)) return;
    if (toastQ.length >= 3) { const i = toastQ.findIndex(([, k]) => !/bad/.test(k)); toastQ.splice(i < 0 ? 0 : i, 1); }   // keep fines, drop the oldest other
    toastQ.push([keepAmounts(html), kind]); if (!toastOn) nextToast();
  }
  function nextToast() {
    const it = toastQ.shift(), wrap = $('#toasts'); wrap.textContent = '';
    if (!it) { toastOn = false; return; }
    toastOn = true; const gen = toastGen;
    const t = document.createElement('div'); t.className = 'toast ' + it[1]; t.innerHTML = it[0]; wrap.appendChild(t);
    sfx.duck(/minor/.test(it[1]) ? 0.75 : 0.55, 1.5);
    setTimeout(() => { if (gen !== toastGen) return; t.classList.add('out'); setTimeout(() => { if (gen === toastGen) nextToast(); }, 250); }, /bad|para/.test(it[1]) ? 2800 : 2000);
  }
  // end of the shift: no ride message may linger over the summary
  function clearToasts() { toastGen++; toastQ.length = 0; toastOn = false; $('#toasts').textContent = ''; }
  let days = null;     // tutorial, events and goals (days.js)
  let career = null;   // created below; passengers and the engine ask it about seats, crowds and diesel
  const pax = window.PAX({ scene, W, P, earn, toast, sfx,
    hour: () => career ? career.hour() : 5, occupants: riders => jeep.userData.occupants?.(riders),
    konduktor: () => hired,
    seats: () => (career && career.C.owned.long ? 14 : 10), busy: () => (career ? (career.S.rush ? 1.6 : 1) * (career.S.busyK || 1) * (1 + career.appeal() * 0.06) : 1),
    say: t => career && career.speak(t), tipBonus: () => (career ? career.tipBonus() : 0), fareK: () => (career ? career.fareK() : 1) });
  const kondMesh = pax.person(0xffd400, 0x8d5a3b); kondMesh.scale.setScalar(0.85); kondMesh.position.set(0.55, 0.45, -3.75); kondMesh.rotation.y = Math.PI / 2;
  kondMesh.userData.ring.visible = false; jeep.add(kondMesh);   // hangs off the rear step
  function setHired(v) {
    hired = v; kondMesh.visible = v; wageT = 0; if (career && !career.S.on) career.save();
    $('#k-hire').textContent = v ? T('Fire', 'Paalisin') : `${T('Hire for', 'Upahan sa')} ₱${KOND.cost}`; $('#k-hire').classList.toggle('go', !v);
    $('#kond').classList.toggle('on', v);
  }
  function hireOrFire() {
    if (hired) { setHired(false); toast(T('👤 Conductor let go. You give the change yourself again.', '👤 Pinaalis ang konduktor. Ikaw ulit ang magsusukli.')); return; }
    if (money < KOND.cost) { toast(T(`Not enough money: you need ₱${KOND.cost} to hire a conductor.`, `Kulang ang pera: ₱${KOND.cost} ang kailangan para umupa ng konduktor.`), 'bad'); sfx.bad(); return; }
    earn(-KOND.cost, false, 'hire'); setHired(true); sfx.kaching(); toast(T(`👤 Conductor hired! They give the change for you. Wage: ₱${KOND.wage} per minute.`, `👤 May konduktor ka na! Siya ang magsusukli. Sweldo: ₱${KOND.wage} kada minuto.`), 'good');
  }
  function payWage(dt) {
    if (!hired) return;
    wageT += dt; if (wageT < KOND.every) return; wageT -= KOND.every;
    if (money >= KOND.wage) { earn(-KOND.wage, false, 'wages'); toast(T(`👤 Conductor's wage: −₱${KOND.wage}`, `👤 Sweldo ng konduktor: −₱${KOND.wage}`), 'minor'); }
    else { setHired(false); sfx.bad(); toast(T('👤 “No more wage?” Your conductor quit. Give the change yourself.', '👤 “Wala na pong sweldo?” Umalis ang konduktor mo. Ikaw na ang magsukli.'), 'bad'); }
  }
  const fine = (amount, text) => { earn(-amount, false, 'fines'); toast(text, 'bad'); shake = Math.max(shake, 0.3); if (days) days.noteFine(); };
  const rules = window.TRAFFIC({ scene, W, P, fine, toast, sfx, pax, brakeDistance });
  // how far ahead of its centre the jeep needs to stop from its current speed (front bumper + braking distance): traffic never cuts in closer than this
  const stopReach = () => 3.9 * LEN_K + brakeDistance();
  const npc = window.NPC({ scene, W, P, makeJeep, person: pax.person, rules, pax, toast, sfx, stopReach, glowTex });

  // ---------- input ----------
  const KEYMAP = { ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake', Space: 'brake', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
  // Each key and finger owns one hold. Releasing one cannot cancel another.
  const holds = new Map();
  function hold(id, key) {
    const previous = holds.get(id);
    if (previous === key) return;
    if (key) holds.set(id, key); else holds.delete(id);
    if (previous && ![...holds.values()].includes(previous)) {
      keys[previous] = false;
      if (previous === 'brake') P.stopT = 0;
      document.querySelector(`[data-key="${previous}"]`)?.classList.remove('on');
    }
    if (key) keys[key] = true;
  }
  const driving = () => CityBoot.ready && started && !paused && !photo;
  addEventListener('keydown', e => {
    if (!CityBoot.ready || e.target.closest?.('input,textarea')) return;
    if (!started && e.code === 'Enter' && !$('#garage').hidden && !e.target.closest?.('button')) start();
    if (!driving()) return;
    if (e.code==="Space"&&!e.repeat&&!e.target.closest?.("button")){e.preventDefault();park();return;}
    if (KEYMAP[e.code]) { if (!e.repeat) hold(e.code, KEYMAP[e.code]); e.preventDefault(); }
    if (e.code === 'KeyH' && !e.repeat) honk();
    if (e.code === 'KeyK' && !e.repeat) $('#kpanel').hidden = !$('#kpanel').hidden;
  });
  addEventListener('keyup', e => hold(e.code));
  function releaseControls() {
    holds.clear(); P.stopT = 0;
    for (const k in keys) keys[k] = false;
    dragId = dragSteer = wheelId = wheelSteer = null;wheel.style.setProperty("--wheel-angle","0deg");
    if (photo) photo.drag = null;
    document.querySelectorAll('[data-key].on').forEach(button => button.classList.remove('on'));
  }
  addEventListener('resize', releaseControls);
  for (const event of ['pointerup', 'pointercancel']) addEventListener(event, e => hold(e.pointerId), true);
  addEventListener('blur', releaseControls);
  addEventListener('pagehide', releaseControls);
  document.addEventListener('visibilitychange', () => {
    releaseControls();
    if (document.hidden && started && !photo) setPause(true);
  });
  for (const b of document.querySelectorAll('[data-key]')) {
    const k = b.dataset.key;
    // a touch is captured by the button it started on: release it, so sliding a thumb from PRENO to GAS lets go of one and presses the other
    const on = e => {
      if (!driving()) return;
      e.preventDefault();
      if (b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId);
      hold(e.pointerId, k); b.classList.add('on');
    };
    b.addEventListener('pointerdown', on);
    b.addEventListener('pointerleave', e => { if (holds.get(e.pointerId) === k) hold(e.pointerId); });
    b.addEventListener('pointerenter', e => { if (e.buttons) on(e); });
    b.addEventListener('contextmenu', e => e.preventDefault());   // a long press on iPad must not open a menu
  }
  $('#horn').addEventListener('pointerdown', e => { e.preventDefault(); honk(); });
  // drag steering: on a touch screen, put a finger anywhere on the road view and slide left/right
  let dragSteer = null, dragId = null, dragX0 = 0, wheelId=null, wheelSteer=null, wheelX=0;
  parkButton.addEventListener('click',()=>{if(driving()){park();mobileInput?.haptic(mobileSettings,parking?22:12);}});
  wheel.addEventListener('pointerdown',e=>{
    if(!driving()||wheelId!==null)return;
    e.preventDefault();wheelId=e.pointerId;wheelX=e.clientX;wheelSteer=0;
    wheel.setPointerCapture(e.pointerId);
  });
  wheel.addEventListener('pointermove',e=>{
    if(e.pointerId!==wheelId)return;
    wheelSteer=U.wheelInput(e.clientX-wheelX,wheel.getBoundingClientRect().width,steerSensitivity);
    wheel.style.setProperty('--wheel-angle',(-wheelSteer*112)+'deg');
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])wheel.addEventListener(type,e=>{
    if(e.pointerId!==wheelId)return;wheelId=wheelSteer=null;wheel.style.setProperty('--wheel-angle','0deg');
  });
  canvas.addEventListener('pointerdown', e => { if (!driving() || e.pointerType !== 'touch' || dragId !== null) return; dragId = e.pointerId; dragX0 = e.clientX; dragSteer = null; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (e.pointerId === dragId) {const d=e.clientX-dragX0, limit=Math.max(49,Math.min(innerWidth*.19,105)); const q=clamp((Math.abs(d)-7)/limit,0,1); dragSteer=q ? -Math.sign(d)*U.steerResponse(q*.45+q*q*.55,steerSensitivity) : null;} });
  const dragEnd = e => { if (e.pointerId === dragId) { dragId = null; dragSteer = null; } };
  canvas.addEventListener('lostpointercapture', dragEnd);
  canvas.addEventListener('pointerup', dragEnd); canvas.addEventListener('pointercancel', dragEnd);
  canvas.style.touchAction = 'none';
  // driver's-seat camera: C key or the 🎥 button
  const cockpit = new THREE.Group(); cockpit.visible = false; jeep.add(cockpit);
  {
    CityDetails.cabin(cockpit);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64; const g = cv.getContext('2d');
    g.fillStyle = '#c62828'; g.fillRect(0, 0, 512, 64); g.fillStyle = '#fff'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('GOD BLESS OUR TRIP', 256, 46);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(.278, .034), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) })); plate.position.set(.184, 1.688, 2.302); plate.rotation.y = Math.PI; cockpit.add(plate);
  }
  // from the seat, only the hood and the dashboard show: the rest of the jeep would block the road
  function toggleCam() {
    const was=camMode===1||camMode===3;
    camMode=(camMode+1)%(mapMode?3:4); const cab=camMode===1||camMode===3; cockpit.visible=camMode===1&&!mapMode;
    if(!mapMode&&was!==cab)for(const m of jeep.children){
      if(m===cockpit)continue;
      if(cab){m.userData.vis=m.visible;m.visible=m===jeep.userData.hood;}
      else if(m.userData.vis!==undefined)m.visible=m.userData.vis;
    }
    camera.near=cab?.1:.5; camera.fov=baseFov; camera.updateProjectionMatrix();
    const label=(mapMode?['Map view','Heading up','Wide map']:['Chase camera','Cockpit camera','Aerial camera','Hood camera'])[camMode];
    $('#cam').classList.toggle('on',camMode!==0);$('#cam').setAttribute('aria-label',label);$('#cam').title=label;
    placeCamera(0,true);
  }
  $('#cam').addEventListener('click', toggleCam);
  // photo mode (full edition): everything stops, the HUD hides, drag to circle the jeep, scroll or +/− to zoom, save a PNG
  let photo = null;
  function setPhoto(on) {
    if (!window.FULL || !started || !!photo === on) return;
    releaseControls();
    if (on) while(camMode)toggleCam();
    photo = on ? { yaw: P.h + Math.PI * 0.8, pitch: 0.35, dist: 14, drag: null } : null;
    document.body.classList.toggle('photo', on); $('#photobar').hidden = !on;
  }
  // between shifts (title, garage, summary): swing slowly around the front-left of the jeep, over the road (not into the shops)
  function showcaseCam() {
    const a = 0.65 + (reducedMotion ? 0 : 0.2 * Math.sin(performance.now() / 6000));
    camPos.copy(local(10 * Math.sin(a), 2.6, 10 * Math.cos(a)));
    const dx = P.x - camPos.x, dz = P.z - camPos.z, d = Math.hypot(dx, dz), k = innerWidth > innerHeight ? 6 / d : 0;   // wide screens: aim right of the jeep so it shows left of the menu panel
    camLook.set(P.x - dz * k, 1.5, P.z + dx * k);
    camera.position.copy(camPos); camera.lookAt(camLook);
  }
  function photoCam() {
    const c = Math.cos(photo.pitch), at = new THREE.Vector3(P.x, 1.6, P.z);
    camera.position.set(P.x + Math.sin(photo.yaw) * c * photo.dist, 1.6 + Math.sin(photo.pitch) * photo.dist, P.z + Math.cos(photo.yaw) * c * photo.dist); camera.lookAt(at);
  }
  function savePhoto() {
    renderer.render(scene, camera);   // draw now: the canvas is only readable right after a render
    const a = document.createElement('a'); a.href = renderer.domElement.toDataURL('image/png'); a.download = `jeepney-city-${Date.now()}.png`; a.click();
    sfx.chime && sfx.chime();
  }
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', e => { if (photo) photo.drag = { x: e.clientX, y: e.clientY }; });
  addEventListener('pointerup', () => { if (photo) photo.drag = null; });
  addEventListener('pointermove', e => { if (!photo || !photo.drag) return; photo.yaw -= (e.clientX - photo.drag.x) * 0.008; photo.pitch = clamp(photo.pitch + (e.clientY - photo.drag.y) * 0.006, 0.05, 1.3); photo.drag = { x: e.clientX, y: e.clientY }; });
  cv.addEventListener('wheel', e => { if (photo) { photo.dist = clamp(photo.dist * (e.deltaY > 0 ? 1.1 : 0.9), 5, 60); e.preventDefault(); } }, { passive: false });
  $('#photo').addEventListener('click', () => setPhoto(true));
  $('#ph-save').addEventListener('click', savePhoto);
  $('#ph-close').addEventListener('click', () => setPhoto(false));
  $('#ph-in').addEventListener('click', () => { photo.dist = clamp(photo.dist * 0.8, 5, 60); });
  $('#ph-out').addEventListener('click', () => { photo.dist = clamp(photo.dist * 1.25, 5, 60); });
  $('#photo').hidden = !window.FULL;
  // pause: the clock, traffic and passengers all wait. Uwi na ends the shift now (fares kept, full boundary paid)
  let paused = false, breakTaken=false;
  const offerBreak=()=>started&&paused&&window.UBeltLife.breakOffer(W.streetLife,P,career.hour(),parking,breakTaken);
  function showBreak(){
    const offer=offerBreak();
    $('#p-street-break').hidden=!offer;
    if(!offer)return;
    $('#p-break-label').textContent=offer.place.name;
    $('#p-break-result').textContent='';
    $('#p-break-buy').textContent=T('Buy ','Bumili ng ')+offer.label+' · ₱'+offer.cost;
    $('#p-break-buy').disabled=money<offer.cost;
    if(money<offer.cost)$('#p-break-result').textContent=T('Not enough cash.','Kulang ang pera.');
  }
  $('#p-break-buy').addEventListener('click',()=>{
    const offer=offerBreak();
    if(!offer||money<offer.cost)return;
    breakTaken=true;earn(-offer.cost,true,'streetBreak');sfx.coinExact();
    $('#p-break-buy').disabled=true;
    $('#p-break-result').textContent=T('Salamat po! Take your time.','Salamat po! Pahinga muna.');
  });
  function setPause(on) {
    if (!started && on) return;
    if (on) {motionLabel();window.speechSynthesis?.cancel();}
    paused = on; $('#pausemenu').hidden = !on; releaseControls(); if(on)showBreak();
    if (on) $('#p-info').textContent = `${$('#clock').textContent} · ${T('fares so far', 'kita sa ngayon')} ₱${Math.round(career.S.income)} · boundary ₱${career.boundary()}`;
  }
  $('#pause').addEventListener('click', () => setPause(!paused));
  $('#p-resume').addEventListener('click', () => { sfx.init(); setPause(false); });
  $('#p-home').addEventListener('click', () => { setPause(false); career.endShift(); });
  addEventListener('keydown', e => {
    if (!CityBoot.ready || e.repeat || !started) return;
    if (e.code === 'KeyF') { setPhoto(!photo); return; }
    if (photo) { if (e.code === 'Escape') setPhoto(false); return; }
    if (e.code === 'KeyP' || e.code === 'Escape') setPause(!paused);
  });
  addEventListener('keydown', e => { if (e.code === 'KeyC' && !e.repeat && started) toggleCam(); });
  $('#kond').addEventListener('click', () => { $('#kpanel').hidden = !$('#kpanel').hidden; });
  $('#k-close').addEventListener('click', () => { $('#kpanel').hidden = true; });
  $('#k-hire').addEventListener('click', hireOrFire);
  const kondText = () => { $('#k-cost').textContent = '₱' + KOND.cost; $('#k-wage').textContent = `₱${KOND.wage} ${T('per minute', 'kada minuto')}`; };
  kondText(); addEventListener('langchange', kondText);
  setHired(hired);
  $('#mute').addEventListener('click', () => { sfx.init(); mutedFlag = !mutedFlag; CityStore.preference({muted: mutedFlag}); $('#mute').textContent = mutedFlag ? '🔇' : '🔊'; sfx.setMute(mutedFlag); if(mutedFlag)window.speechSynthesis?.cancel(); if (career) career.radio.mute(mutedFlag); });
  $('#mute').textContent = mutedFlag ? '🔇' : '🔊';
  for(const k of Object.keys(streetMix.v)){
    const slider=$('#mix-'+k);slider.value=streetMix.v[k];
    slider.addEventListener('input',()=>{streetMix.v[k]=Number(slider.value);sfx.level(k,streetMix.v[k]);streetMix.save();if(k==='voices'&&!streetMix.v[k])window.speechSynthesis?.cancel();});
  }
  function honk() { sfx.init(); if (career && career.musicalHorn()) sfx.horn2(); else sfx.horn(); npc.honkedAt(); }
  // a shift runs between begin() and end(); the garage / summary screens sit in between
  function resetToStart() {
    const p = W.routePoint(spawnS()), sg = p.seg;
    Object.assign(START, { x: p.x, z: p.z, h: Math.atan2(sg.dx, sg.dz) });
    releaseControls(); park(false); rules.reset();
    shake = hitCd = kick = camRoll = fovPunch = pitch = roll = lastV = 0; fovS = baseFov;
    Object.assign(P, START, { v: 0, throttle: 0, steer: 0, assist: 0, inX: false, stuckT: 0, alignT: 0 });
    placeCamera(0, true);
  }
  function begin() { breakTaken=false; started = true; $('#hud').hidden = false; sfx.init(); }
  function end() { if (typeof setPause === 'function') setPause(false); started = false; $('#hud').hidden = true; for (const k in keys) keys[k] = false; P.v = 0; park(false); }
  career = window.CAREER({ voiceLevel:()=>streetMix.v.voices/100, setMoney: v => { money = v; }, hiredNow: v => { if (v !== undefined) setHired(v); return hired; }, clearToasts, trafficK: () => (lite ? 0.6 : 1), W, P, scene, hemi, sun, jeep, toast, sfx, pax, npc, rules, earn, money: () => money, setLength, resetToStart, begin, end,
    konduktor: { hired: () => hired, hireOrFire, KOND } });
  days = window.DAYS({ W, P, scene, hemi, career, pax, npc, rules, toast, sfx, earn, fine, money: () => money });
  career.setDays(days);
  window.CityUpdates?.connect(() => !started && !career.S.on && career.save());
  const start = () => { if (!started) career.startShift(); };
  // phone layout: on-screen pedals only on touch devices
  if (matchMedia('(pointer: coarse)').matches || /[?&]touch\b/.test(location.search)) document.body.classList.add('touch');   // ?touch: phone layout on a desktop (screenshots)

  // ---------- HUD + mini-map ----------
  const map = $('#map'), mg = map.getContext('2d'), mapToggle = $('#map-toggle');
  const bounds = W.D.bounds, [minX,maxX,minZ,maxZ] = bounds, cart = document.createElement('canvas'), density = .65;
  cart.width = Math.ceil((maxX-minX)*density); cart.height = Math.ceil((maxZ-minZ)*density);
  const roads = cart.getContext('2d');
  roads.scale(density,density); roads.translate(-minX,-minZ);
  const trace = (ctx,pts) => { ctx.beginPath(); for(let i=0;i<pts.length;i++)i?ctx.lineTo(...pts[i]):ctx.moveTo(...pts[i]); };
  for(const pts of W.D.greens){trace(roads,pts);roads.closePath();roads.fillStyle='#365b48';roads.fill();}
  roads.lineJoin=roads.lineCap='round';
  for(const [,h,w,pts] of W.D.roads){
    trace(roads,pts); roads.strokeStyle=w>=11?'#697975':'#415951'; roads.lineWidth=Math.max(2.2,w*.78); roads.stroke();
  }
  for(const [pts] of W.D.rail){
    trace(roads,pts); roads.strokeStyle='#907c63'; roads.lineWidth=3; roads.setLineDash([6,5]); roads.stroke();
  }
  let overview = false, lastMapPaint = -Infinity;
  mapToggle.addEventListener('click', () => {
    overview = !overview;
    mapToggle.setAttribute('aria-pressed',String(overview));
    const label = overview ? T('Show nearby streets','Ipakita ang malapit na kalsada') : T('Show full route','Ipakita ang buong ruta');
    mapToggle.setAttribute('aria-label',label); mapToggle.title=label;
    $('#map-mode').textContent=overview?T('NEARBY','MALAPIT'):T('FULL ROUTE','BUONG RUTA');
    lastMapPaint=-Infinity;
  });
  function drawMap() {
    const now=performance.now();
    if(now-lastMapPaint<45)return;
    lastMapPaint=now;
    const {s,tx,tz}=window.UBeltCore.mapFrame(bounds,map.width,map.height,overview,P), c=0;
    mg.fillStyle='#293833';mg.fillRect(0,0,map.width,map.height);mg.save();mg.translate(tx,tz);
    mg.drawImage(cart,minX*s,minZ*s,(maxX-minX)*s,(maxZ-minZ)*s);
    rules.drawMap(mg, s, c);
    npc.drawMap(mg, s, c);
    pax.drawMap(mg, s, c);
    const stop=rules.R.mapStop;
    if(stop){
      mg.save();mg.translate(stop.x*s,stop.z*s);mg.beginPath();mg.arc(0,0,6.5,0,Math.PI*2);
      mg.strokeStyle='#182720';mg.lineWidth=4;mg.stroke();mg.strokeStyle=stop.drop?'#ffdd67':'#a6f1d0';mg.lineWidth=2;mg.stroke();mg.restore();
    }
    // the jeep: an arrow pointing where it faces (map is not rotated: +x right, +z down)
    mg.save(); mg.translate(c + P.x * s, c + P.z * s); mg.rotate(-P.h);
    mg.fillStyle = '#d23f2a'; mg.strokeStyle = '#fff'; mg.lineWidth = 1.5;
    mg.beginPath(); mg.moveTo(0, 7); mg.lineTo(5, -5); mg.lineTo(-5, -5); mg.closePath(); mg.fill(); mg.stroke(); mg.restore();
    mg.restore();
  }
  // the money counter rolls toward the real amount instead of jumping
  let shownMoney = money;
  function hud(dt = 0.016) {
    const d = money - shownMoney;
    shownMoney = Math.abs(d) < 0.5 ? money : shownMoney + Math.sign(d) * Math.min(Math.abs(d), Math.max(Math.abs(d) * dt * 6, dt * 40));
    $('#speedo span').textContent = P.v < -0.1 ? 'R · km/h' : 'km/h';
    $('#speed').textContent = Math.round(Math.abs(P.v) * 3.6); $('#money').textContent = (shownMoney < -0.5 ? '−₱' : '₱') + Math.abs(Math.round(shownMoney)).toLocaleString(); $('#money').classList.toggle('neg', shownMoney < -0.5); drawMap();
  }

  // ---------- loop ----------
  let baseFov = 60, fovS = 60;
  function resize() {
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h;
    baseFov = w < h ? 75 : 60; camera.fov = fovS = baseFov; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();
  // performance: ?lite forces low-power mode; otherwise it switches on by itself if the first seconds of driving run under 40 fps.
  // ?fps shows a frame counter (for testing on a real iPad or phone)
  const params = new URLSearchParams(location.search);
  let lite = false, perfT = 0, perfN = 0, fpsT = 0, fpsN = 0;
  function setLite() {
    lite = true; renderer.setPixelRatio(1); resize();
    renderer.shadowMap.enabled = false; sun.castShadow = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
    W.lowTraffic=true;
    npc.setCount(Math.round(npc.cars.length * 0.6));
  }
  if (lowGraphics) setLite();
  const fpsBox = params.has('fps') ? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'fpsbox' })) : null;
  function perf(rawDt) {
    if (fpsBox && (fpsN++, (fpsT += rawDt) > 0.5)) { fpsBox.textContent = `${Math.round(fpsN / fpsT)} fps · ${renderer.info.render.calls} calls${lite ? ' · lite' : ''}`; fpsT = fpsN = 0; }
    if (preset!=='auto' || lite || !started || perfT > 6) return;
    perfT += rawDt; perfN++;
    if (perfT > 6 && perfN / perfT < 40) { setLite(); toast(T('⚙️ Low-power mode: fewer pixels and cars, for smoother driving.', '⚙️ Low-power mode: mas kaunting pixel at sasakyan, para mas maayos ang takbo.')); }
  }
  let last = performance.now(), lastV = 0, pitch = 0, roll = 0;
  // diesel exhaust: a small pool of grey puffs from the tailpipe (rear left), more when you press the gas
  const puffMat = new THREE.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    gr.addColorStop(0, 'rgba(90,90,90,0.55)'); gr.addColorStop(1, 'rgba(90,90,90,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })(), transparent: true, depthWrite: false });
  const PUFFS = Array.from({ length: 24 }, () => { const s = new THREE.Sprite(puffMat.clone()); s.visible = false; scene.add(s); return { s, life: 0 }; });
  let puffT = 0, lastGas = false;
  const puffLight = () => 0.22 + 0.78 * Math.min(1, hemi.intensity / 2.2);   // sprites are unlit: darken the smoke with the daylight, else it glows pale at night
  function puffs(dt, gas) {
    puffT -= dt;
    if (gas && !lastGas && P.v < 8 && !camMode) for (let k = 0, n = lite ? 2 : 5; k < n; k++) {   // stamping on the gas: a dark burst
      const p = PUFFS.find(q => q.life <= 0); if (!p) break;
      p.s.position.copy(local(0.8 + (Math.random() - 0.5) * 0.3, 0.45 + k * 0.06, -3.6 - k * 0.15)); p.life = 1 - k * 0.08; p.s.visible = true; p.s.material.opacity = 1;
    }
    lastGas = gas;
    if (puffT <= 0 && started && !paused && !camMode) {
      puffT = gas ? 0.06 : 0.35;
      const p = PUFFS.find(q => q.life <= 0);
      if (p) { const at = local(0.8, 0.45, -3.6); p.s.position.copy(at); p.life = 1; p.s.visible = true; p.s.material.opacity = gas ? 0.9 : 0.5; }
    }
    const lit = puffLight();
    for (const p of PUFFS) if (p.life > 0) {
      p.s.material.color.setScalar(lit);
      p.life -= dt * 0.9; p.s.position.y += dt * 0.6; p.s.scale.setScalar(0.4 + (1 - p.life) * 1.6); p.s.material.opacity *= 0.985;
      if (p.life <= 0) p.s.visible = false;
    }
  }
  // the ambience bed follows the clock and the day's event; the closest tricycle buzzes, panned by where it is
  let acousticAt=0, nextStreetVoice=12;
  function ambience() {
    let tk = 0, tp = 0;
    if (started) for (const L of [npc.cars, npc.hw]) for (const c of L) {
      if (c.type.kind !== 'trike') continue;
      const dx = c.mesh.position.x - P.x, dz = c.mesh.position.z - P.z, d = Math.hypot(dx, dz), k = 1 - d / 35;
      if (k > tk) { tk = k; tp = clamp((dx * -Math.cos(P.h) + dz * Math.sin(P.h)) / Math.max(d, 1), -1, 1) * 0.7; }
    }
    const ev = days && days.D.event;
    sfx.ambience({ on: started && !paused, hour: career ? career.hour() : 9, rain: ev === 'rain', fiesta: ev === 'fiesta', trikeK: tk, trikePan: tp, lite });
    const ac=sfx.ctx();
    if(ac&&ac.currentTime>=acousticAt){
      acousticAt=ac.currentTime+.15;
      const on=started&&!paused&&!photo, zero={volume:0,pan:0};
      const at=(point,r)=>window.UBeltAudio.spatial(P.x,P.z,P.h,point,r);
      const closest=(source,range)=>{
        let best=zero;
        for(const p of source){const n=at(p,range);if(n.volume>best.volume)best=n;}
        return best;
      };
      const vehicles=on?npc.rivals.filter(c=>c.active).map(c=>c.mesh.position):[];
      const street=on?closest(W.streetLife.places,85):zero;
      if(on&&!document.hidden&&ac.currentTime>nextStreetVoice){
        let best=null;
        const hour=career.hour();
        for(const a of W.streetLife.people){
          if((a.role!=='barker'&&(a.j!==0||!['TAHO','BALUT'].includes(a.p.food)))||!window.UBeltLife.onDuty(a,hour))continue;
          const spot=window.UBeltLife.pose(a,W.streetTime||0), {volume}=at(spot,36);
          if(volume>.07&&(!best||volume>best.volume))best={a,volume};
        }
        if(best){
          const line=best.a.role==='barker'?(W.routeIndex===4?'España, Loyola!':W.routeIndex===0?'España, Cubao, Remedios!':'Morayta, Recto!'):(best.a.p.food==='TAHO'?'Tahooo!':'Baluut!');
          career.speak(line,{distance:best.volume,localTagalog:true});
          nextStreetVoice=ac.currentTime+42+Math.random()*24;
        }else nextStreetVoice=ac.currentTime+3;
      }
      sfx.streetAudio(on,{street,jeep:closest(vehicles,42),
        rail:W.nearestTrain&&on?at(W.nearestTrain,105):zero,
        bell:at({x:22,z:-123},140),hour:career?.hour()??9,roof:ev==='rain'});
    }
  }
  let contextLost = false, manual = false,roadTint=1;
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    contextLost = true;
    if (photo) setPhoto(false);
    releaseControls();
    if (started) setPause(true);
    CityBoot.fail('lost');
  });
  // Three's restoration handler runs first. Recover in place and leave the shift paused.
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    if (!lite) setLite();
    last = performance.now();
    CityBoot.restored();
  });
  function frame(t) {
    if (contextLost || context.isContextLost()) { requestAnimationFrame(frame); return; }
    const rawDt = (t - last) / 1000, dt = Math.min(0.05, rawDt); last = t;
    perf(rawDt);
    if (started && !paused && !photo && !manual && CityBoot.ready) {const count=Math.max(1,Math.ceil(dt/.016)); for(let i=0;i<count&&started;i++)step(dt/count);}
    // body motion: squat when accelerating, dive when braking, lean out of corners (smoothed, so it feels like suspension)
    const acc = dt > 0 ? (P.v - lastV) / dt : 0; lastV = P.v;
    const brakeSlip = keys.brake && P.v > 6 && started ? 0.55 + (P.v - 6) / 14 * 0.5 : 0;   // hard braking squeals too
    const slip = Math.max(Math.abs(P.steer) * Math.abs(P.v) / 6, brakeSlip);   // ~1 = a hard turn at speed
    kick += ((keys.brake && P.v > 3 && started ? clamp(P.v / 12, 0.3, 1) : 0) - kick) * Math.min(1, dt * 6);
    camRoll += (-P.steer * Math.min(1, Math.abs(P.v) / 12) * 0.03 - camRoll) * Math.min(1, dt * 4);
    pitch += (clamp(-acc * 0.004, -0.035, 0.035) - pitch) * Math.min(1, dt * 6);
    roll += (clamp(-P.steer * Math.abs(P.v) * 0.0035, -0.05, 0.05) - roll) * Math.min(1, dt * 5);
    if (reducedMotion) pitch = roll = 0;
    jeep.position.set(P.x, 0, P.z); jeep.rotation.set(pitch, P.h, roll, 'YXZ');
    for (const w of jeep.userData.wheels) {
      if (w.position.z > 0) { w.rotation.order = 'YXZ'; w.rotation.y = P.steer * 0.4; }
      if (started && !paused && !photo) w.rotation.x += P.v * dt / 0.52;
    }
    sfx.engine(P.v, started && !paused, P.throttle||0, slip);
    puffs(dt, !reducedMotion && keys.gas && started && !paused);
    pax.render();
    ambience();
    // the shadow box and sun follow the jeep; reflections fade with the daylight
    sun.position.set(P.x + SUN_OFF.x * 0.4, SUN_OFF.y * 0.4, P.z + SUN_OFF.z * 0.4); sun.target.position.set(P.x, 0, P.z);
    const envK = Math.min(1, hemi.intensity / 2.2); for (const m of envMats) m.envMapIntensity = envK;
    if (photo) photoCam(); else if (!started) showcaseCam(); else placeCamera(dt, false);   // freeCam: screenshot tool aims the camera itself
    showMarket(camera);
    hud(dt);
    W.streetHour=started?career.hour():null;
    W.streetTime=(W.streetTime||0)+(started&&!paused&&!photo&&!reducedMotion?dt:0);
    W.updateRail?.(started&&!paused?dt:0,P.x,P.z);
    if(!mapMode){
      W.updateStreet?.(W.streetTime,P.x,P.z,lite,W.streetHour,W.streetDensity);
      W.drawMarketStalls?.(camera.position.x,camera.position.z,W.streetHour,lite);
      W.drawDetail?.(camera.position.x,camera.position.z,lite);
      if(W.liveRoadMaterial){
        const damp=days?.D.event==='rain'?.74:1;
        roadTint+=(damp-roadTint)*Math.min(1,dt*1.3);W.liveRoadMaterial.color.setScalar(roadTint);
      }
    }
    renderer.render(scene, camera);
    if (MODEL && window.PROPS && !context.isContextLost()) CityBoot.rendered();
    requestAnimationFrame(frame);
  }
  placeCamera(0, true);
  requestAnimationFrame(frame);

})();
