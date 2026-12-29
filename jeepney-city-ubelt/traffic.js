// Jeepney City: the rules of the road. Route arrows, loading zones, traffic lights, signs, one-way streets and enforcers.
// Red lights are caught by a camera (NCAP) anywhere; speeding and counterflow only when an enforcer is near.
window.TRAFFIC = api => {
  const { W, P, fine, toast, sfx, pax, brakeDistance } = api;
  const realScene = api.scene, scene = new THREE.Group();   // static signs and paint go here and get merged at the end
  const $ = s => document.querySelector(s);
  const FINES = { red: 60, counterflow: 70 };   // one mistake stays under ~4 fares
  const CATCH = 70;   // enforcers see you this close

  // ---------- textures ----------
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
  const basic = (t, extra = {}) => new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, ...extra });
  const face = t => basic(t, { side: THREE.FrontSide });   // upright signs: text only on the front, a metal back (else it reads mirrored)
  const boardTex = (lines, bg, fg) => tex(256, 160, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 256, 160); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(6, 6, 244, 148);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l, k) => { g.font = `bold ${l.size || 34}px sans-serif`; g.fillText(l.t, 128, 160 / (lines.length + 1) * (k + 1) + 4, 236); });
  });
  const arrowTex = kind => tex(128, 256, (g) => {
    g.fillStyle = '#f1f3e7'; g.strokeStyle = '#f1f3e7'; g.lineWidth = 26; g.lineCap = 'butt';
    if (kind === 'straight') { g.fillRect(52, 90, 24, 150); g.beginPath(); g.moveTo(64, 10); g.lineTo(112, 100); g.lineTo(16, 100); g.fill(); }
    else {   // a turn arrow; 'left' bends toward -x of the texture (mirrored for right)
      const s = kind === 'left' ? -1 : 1;
      g.beginPath(); g.moveTo(64 - s * 10, 246); g.lineTo(64 - s * 10, 110); g.quadraticCurveTo(64 - s * 10, 70, 64 + s * 30, 70); g.stroke();
      g.beginPath(); g.moveTo(64 + s * 30, 30); g.lineTo(64 + s * 70, 70); g.lineTo(64 + s * 30, 110); g.fill();
    }
  });
  function onewayTex(s) {   // arrow pointing right (s = 1) or left (s = -1), text always readable
    return tex(256, 96, (g) => {
      g.fillStyle = '#111'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#fff';
      const x0 = s > 0 ? 16 : 90; g.fillRect(x0, 30, 150, 36);
      g.beginPath(); if (s > 0) { g.moveTo(240, 48); g.lineTo(160, 6); g.lineTo(160, 90); } else { g.moveTo(16, 48); g.lineTo(96, 6); g.lineTo(96, 90); } g.fill();
      g.fillStyle = '#111'; g.font = 'bold 26px sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText('ONE WAY', s > 0 ? 95 : 165, 49);
    });
  }
  const M = {
    zone: face(boardTex([{ t: 'LOADING &', size: 30 }, { t: 'UNLOADING', size: 30 }, { t: 'ZONE', size: 36 }], '#1f5fa8', '#fff')),
    onewayR: face(onewayTex(1)), onewayL: face(onewayTex(-1)), back: new THREE.MeshLambertMaterial({ color: 0x8a9399, side: THREE.BackSide }),
    straight: basic(arrowTex('straight'), { depthWrite: false }), left: basic(arrowTex('left'), { depthWrite: false }), right: basic(arrowTex('right'), { depthWrite: false }),
    pole: new THREE.MeshLambertMaterial({ color: 0x8a9399 }), box: new THREE.MeshLambertMaterial({ color: 0x2b2f33 }),
    zonePaint: basic(tex(128, 512, g => {
      g.fillStyle = '#f6cb55'; g.fillRect(0, 0, 128, 512); g.clearRect(5, 5, 118, 502);
      g.fillStyle = '#492b1f52'; g.fillRect(5, 5, 118, 502);
      // Mark the approach end; the rest of the bay stays clear of graphics.
      g.fillStyle = '#f6cb55'; g.fillRect(12, 432, 104, 5);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 31px sans-serif';
      g.fillText('JEEP',64,376,103);g.fillText('STOP',64,411,103);
    }), { depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    stop: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    on: { red: new THREE.MeshBasicMaterial({ color: 0xff2a1a }), yellow: new THREE.MeshBasicMaterial({ color: 0xffc400 }), green: new THREE.MeshBasicMaterial({ color: 0x2bff5a }) },
    off: new THREE.MeshLambertMaterial({ color: 0x3a3a3a }),
  };

  // a sign on a pole at (x, z), facing a driver who travels along (dx, dz)
  function sign(x, z, dx, dz, mat, w = 1.6, h = 1.6, y = 3, parent = scene) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, y, 6), M.pole); pole.position.set(x, y / 2 + 0.3, z); parent.add(pole);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); p.position.set(x, y + 0.3 + h / 2 - 0.2, z); p.rotation.y = Math.atan2(-dx, -dz); parent.add(p);
    const b = new THREE.Mesh(p.geometry, M.back); b.position.copy(p.position); b.rotation.copy(p.rotation); parent.add(b);
  }
  const flat = (mat, w, l, x, z, rot, y = 0.03, into = scene) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), mat); m.rotation.set(-Math.PI / 2, 0, rot); m.position.set(x, y, z); into.add(m); return m; };

  // Use white arrows for actual turns only, never inside/alongside a yellow stop bay.
  // Signs belong to the current route, just like the painted bays.
  const routePaint = W.ROUTES.map(R => {
    const tmp = new THREE.Group(), out = new THREE.Group();
    for(const m of window.UBeltCore.turnMarks(R)) flat(M[m.kind],1.9,4.2,m.x,m.z,m.h+Math.PI,.059,tmp);
    const guideMat=new THREE.MeshBasicMaterial({color:0x78dcd2,toneMapped:false});
    for(const guide of R.guides||[])for(const seg of guide.segs){
      const d=Math.min(seg.len,.98);
      flat(guideMat,.32,d,(seg.a.x+seg.b.x)/2,(seg.a.z+seg.b.z)/2,Math.atan2(seg.dx,seg.dz),.058,tmp);
    }
    for(const z of R.zones){
      const h=Math.atan2(z.dx,z.dz);
      flat(M.zonePaint,3.2,18,z.lane.x,z.lane.z,h+Math.PI,.065,tmp);
      sign(z.curb.x + z.dx * 7, z.curb.z + z.dz * 7, z.dx, z.dz, M.zone, 1.6, 1, 2.6, tmp);
    }
    W.mergeStatic(tmp,out);realScene.add(out);return out;
  });
  const showRoute = k => routePaint.forEach((g,i)=>{g.visible=i===k;});
  showRoute(W.routeIndex);
  // one-way streets: arrow signs on both sides at every block, and arrows painted on the road
  for (const o of W.ONE_WAY) {
    const c = W.roadC(o.index);
    for (let j = 0; j < W.N; j++) {
      const m = W.blockC(j), dx = o.axis === 'x' ? o.dir : 0, dz = o.axis === 'z' ? o.dir : 0;
      const x = o.axis === 'z' ? c : m, z = o.axis === 'z' ? m : c;
      for (const side of [-1, 1]) {
        const px = x + (o.axis === 'z' ? side * (W.ROAD / 2 + 1) : 0), pz = z + (o.axis === 'x' ? side * (W.ROAD / 2 + 1) : 0);
        // face the road; the texture's +x then points along `texX` (world), so pick the arrow that matches the allowed direction
        const rotY = o.axis === 'x' ? (side > 0 ? Math.PI : 0) : -side * Math.PI / 2;
        const texX = o.axis === 'x' ? -side : side;
        const s = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.7), texX === o.dir ? M.onewayR : M.onewayL); s.position.set(px, 3, pz);
        s.rotation.y = rotY; scene.add(s);
        const b = new THREE.Mesh(s.geometry, M.back); b.position.copy(s.position); b.rotation.copy(s.rotation); scene.add(b);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.7, 6), M.pole); pole.position.set(px, 1.6, pz); scene.add(pole);
      }
      flat(M.straight, 3, 6, x, z, Math.atan2(dx, dz) + Math.PI);
    }
  }
  // traffic lights: a signal box hung over the middle of each intersection; each face shows its approach's colour
  const lamps = [];   // { L, axis, mesh, colour }
  const boxes = [];   // signal boxes: one InstancedMesh (not merged), so a box the chase camera swings into can be hidden
  for (const L of W.lights) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 7, 8), M.pole); pole.position.set(L.x + W.ROAD / 2 + 0.8, 3.8, L.z + W.ROAD / 2 + 0.8); scene.add(pole); W.camPoles.push({ x: pole.position.x, z: pole.position.z });
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 10.5), M.pole); arm.position.set(L.x + 3.6, 7.2, L.z + 3.6); arm.rotation.y = Math.PI / 4; scene.add(arm);
    boxes.push({ L, lamps: [] });   // not a camera pole: the box fades near the camera (camHide), a pull-in here twitched at every light
    // faces: a driver heading +z looks at the -z face, and so on
    for (const [fx, fz, axis] of [[0, -1, 'z'], [0, 1, 'z'], [-1, 0, 'x'], [1, 0, 'x']]) {
      ['red', 'yellow', 'green'].forEach((colour, k) => {
        const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.3, 12), M.off);
        lamp.position.set(L.x + fx * 0.56, 7.0 - k * 0.8, L.z + fz * 0.56); lamp.rotation.y = Math.atan2(fx, fz); realScene.add(lamp);
        lamps.push({ L, axis, mesh: lamp, colour, box: boxes[boxes.length - 1] }); boxes[boxes.length - 1].lamps.push(lamp);
      });
    }
    // stop lines on the four approaches (curb-lane side)
    for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const r = W.rightOf(dx, dz);
      flat(M.stop, dz ? W.ROAD / 2 : 0.5, dz ? 0.5 : W.ROAD / 2, L.x - dx * (W.ROAD / 2 + 3.6) + r.x * W.LANE, L.z - dz * (W.ROAD / 2 + 3.6) + r.z * W.LANE, 0, 0.025);
    }
  }
  // enforcers: orange vest, white cap
  const vest = new THREE.MeshLambertMaterial({ color: 0xff7a00 }), white = new THREE.MeshLambertMaterial({ color: 0xffffff }), navy = new THREE.MeshLambertMaterial({ color: 0x1d2b4a }), skin = new THREE.MeshLambertMaterial({ color: 0xa8704a });
  for (const e of W.enforcers) {
    const g = new THREE.Group();
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 0.3), navy); legs.position.y = 0.7; g.add(legs);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.38), vest); body.position.y = 1.48; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), skin); head.position.y = 2.1; g.add(head);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.14, 12), white); cap.position.y = 2.33; g.add(cap);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.6, 0.16), vest); arm.position.set(0.42, 1.55, 0); g.add(arm);
    g.position.set(e.x, 0.3, e.z); scene.add(g); e.mesh = g; e.arm = arm;
  }

  W.mergeStatic(scene, realScene);
  const boxIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 2.6, 1.1), M.box, Math.max(1, boxes.length)), m4 = new THREE.Matrix4(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
  boxes.forEach((b, i) => { b.i = i; b.hid = false; b.op = 1; boxIM.setMatrixAt(i, m4.makeTranslation(b.L.x, 6.2, b.L.z)); });
  boxIM.count = boxes.length; realScene.add(boxIM);
  // the camera turning through an intersection can come close to a box: fade it (and its lamps) out from FADE_FAR to FADE_NEAR metres,
  // so it never fills the lens and never pops. The faded box is a separate transparent copy (instances share one opaque material).
  const FADE_FAR = 7, FADE_NEAR = 4;
  const fadeMat = M.box.clone(); fadeMat.transparent = true; fadeMat.depthWrite = false;
  const fadeBox = new THREE.Mesh(boxIM.geometry, fadeMat); fadeBox.visible = false; realScene.add(fadeBox);
  const FM = { off: M.off.clone() }; for (const c of ['red', 'yellow', 'green']) FM[c] = M.on[c].clone();
  for (const k in FM) { FM[k].transparent = true; FM[k].depthWrite = false; }
  const lampMat = l => { const on = W.lightState(l.L, R.t, l.axis) === l.colour, f = l.box.op < 1; return on ? (f ? FM[l.colour] : M.on[l.colour]) : (f ? FM.off : M.off); };
  function camHide(cx, cz) {
    let dirty = false, fading = null;
    for (const b of boxes) {
      const d = Math.hypot(cx - b.L.x, cz - b.L.z), u = Math.min(1, Math.max(0, (d - FADE_NEAR) / (FADE_FAR - FADE_NEAR)));
      let op = u * u * (3 - 2 * u);   // smoothstep: no visible edge where the fade starts or ends
      if (op > 0 && op < 1) { if (fading && fading.op <= op) op = 0; else { if (fading) { fading.op = 0; } fading = b; } }   // shortcut: only one box fades at a time (lights are a block apart)
      b.op = op;
      const hideInst = op < 1;
      if (hideInst !== b.hid2) { b.hid2 = hideInst; dirty = true; boxIM.setMatrixAt(b.i, hideInst ? HIDE : m4.makeTranslation(b.L.x, 6.2, b.L.z)); }
    }
    for (const b of boxes) { b.hid = b.op === 0; for (const l of b.lamps) l.visible = !b.hid; }
    fadeBox.visible = !!fading;
    if (fading) { fadeBox.position.set(fading.L.x, 6.2, fading.L.z); fadeMat.opacity = fading.op; for (const k in FM) FM[k].opacity = fading.op; }
    for (const l of lamps) if (l.box.op < 1 || l.mesh.material.transparent) l.mesh.material = lampMat(l);
    if (dirty) boxIM.instanceMatrix.needsUpdate = true;
  }

  // ---------- rules ----------
  const R = { t: 0, fines: 0, caught: [] };
  function reset() {
    Object.assign(R, { inLight: null, flowStreet: null, flowWarned: false, flowTicket: false,
      offRoute: false, offWarned: false, cueTarget: null, navS: null, mapStop: null });
  }
  reset();
  const enforcerNear = () => W.enforcers.find(e => Math.hypot(e.x - P.x, e.z - P.z) < CATCH);
  function book(kind, text) {
    if (R.grace && !R.grace[kind]) {   // first days: the first offence of each kind is only a warning
      R.grace[kind] = true; sfx.whistle();
      const why = kind === 'red' ? T('Red light', 'Pulang ilaw') : T('Wrong way', 'Kontra-flow');
      toast(T(`⚠️ <b>${why}</b> · Warning only. Next time −₱${FINES[kind]}.`, `⚠️ <b>${why}</b> · Babala lang. Sa susunod −₱${FINES[kind]}.`), 'bad');
      return;
    }
    R.fines += FINES[kind]; R.caught.push(kind); sfx.whistle(); fine(FINES[kind], text);
  }
  function update(dt) {
    R.t += dt;
    // red lights: judged when the jeep's centre enters the intersection box
    const L = W.lightAt(P.x, P.z);
    if (L && L !== R.inLight && P.v > 1) {
      const axis = Math.abs(Math.sin(P.h)) > Math.abs(Math.cos(P.h)) ? 'x' : 'z';
      if (W.lightState(L, R.t, axis) === 'red') book('red', T(`📸 NCAP camera: you beat the red light. −₱${FINES.red}`, `📸 NCAP camera: lumusot ka sa pulang ilaw. −₱${FINES.red}`));
    }
    // Keep the entry latched through small reversals at the line.
    if (L) R.inLight = L;
    else if (R.inLight && Math.max(Math.abs(P.x - R.inLight.x), Math.abs(P.z - R.inLight.z)) > W.ROAD / 2 + 3) R.inLight = null;
    const cop = enforcerNear();   // enforcers only care about counterflow: there are no speed limits
    // counterflow on a one-way street
    const o = W.oneWayAt(P.x, P.z);
    const along = o ? (o.axis === 'z' ? Math.cos(P.h) : Math.sin(P.h)) * P.v * o.dir : 0;
    // A pause or an intersection along the same one-way street is still one offence.
    const street = R.flowStreet;
    const leftStreet = street && Math.abs((street.axis === 'z' ? P.x : P.z) - W.roadC(street.index)) > W.ROAD / 2 + 2;
    if (leftStreet || (o && o !== street) || along > 1) {
      R.flowStreet = o; R.flowTicket = R.flowWarned = false;
    }
    if (o && along < -2 && !R.flowTicket) {
      if (cop) {
        R.flowTicket = true;
        book('counterflow', T(`👮 Wrong way on a one-way street. −₱${FINES.counterflow}`, `👮 Kontra-flow sa one-way. −₱${FINES.counterflow}`));
      } else if (!R.flowWarned) {
        R.flowWarned = true;
        toast(T('⛔ One way! Turn around before an enforcer sees you.', '⛔ One way! Umikot bago ka makita ng enforcer.'), 'bad');
      }
    }
    // on or off the route
    const near = W.navNear(P.x, P.z, P.h, R.navS), seg = near.seg;
    const onRoute = (near.d < W.ROAD / 2 + 2 && (Math.abs(P.v) < 1 || near.align > 0.3)) || !!W.turnCue(P,null);
    R.navS = onRoute ? near.s : null;
    R.offRoute = !onRoute; R.s = near.s; R.seg = seg;
    if (R.offRoute && !R.offWarned && R.t > 2 && P.v >= 0) { R.offWarned = true; toast(T('🗺️ <b>Off route!</b> Follow the yellow line on the map: no passengers off your route.', '🗺️ <b>Wala sa ruta!</b> Sundan ang dilaw na linya sa mapa: walang pasahero sa labas ng ruta mo.'), 'bad'); }
    if (!R.offRoute) R.offWarned = false;
    // lamps + enforcer arm (waves you down after catching you)
    for (const l of lamps) l.mesh.material = lampMat(l);
    hud(L || lightAhead(), onRoute ? near : null);
  }
  // the next light within 45 m ahead of you (for the HUD)
  function lightAhead() {
    const fx = Math.sin(P.h), fz = Math.cos(P.h);
    let best = null, bd = 45;
    for (const L of W.lights) { const ax = L.x - P.x, az = L.z - P.z, f = ax * fx + az * fz, side = Math.abs(ax * fz - az * fx); if (f > 0 && f < bd && side < 6) { best = L; bd = f; } }
    return best;
  }
  const li = $('#lightind'), nt = $('#nextturn'), cue = $('#stopcue'), action = $('#stop-action'), place = $('#stop-place');
  function showCue(text, kind = '', label = '') {
    if (action.textContent !== text) action.textContent = text;
    if (place.textContent !== label) place.textContent = label;
    if (place.hidden === !!label) place.hidden = !label;
    if (cue.dataset.kind !== kind) cue.dataset.kind = kind;
    if (cue.hidden === !!text) cue.hidden = !text;
  }
  function stopCue(near, signal, line) {
    R.mapStop = null;
    const fallback = () => signal
      ? showCue((signal === 'red' ? T('Red · Stop', 'Pula · Hinto') : T('Slow', 'Bagal')) + (line ? ' ' + line + ' m' : ''), signal)
      : showCue('');
    if (!near) return fallback();
    let target = null, targetZone = null, metres = Infinity, drop = false;
    // Use route distance around corners, local distance inside the boarding window.
    function consider(person, zone, alight) {
      if (!zone) return;
      const point = alight ? person.dest : person;
      const gap = Math.hypot(P.x - point.x, P.z - point.z);
      const ahead = W.ahead(near.s, zone.s);
      const d = window.UBeltCore.atStop(P,zone) ? 0 : ahead;
      if (d >= metres || d > 450) return;
      if (!alight && gap < 14 && (point.z - P.z) * Math.sin(P.h) <= (point.x - P.x) * Math.cos(P.h)) return;
      target = person; targetZone = zone; metres = d; drop = alight;
    }
    for (const r of pax.S.riders) consider(r, r.dest.zone, true);
    if (pax.canBoard() && !(target && (target.guided || metres < 60))) {
      for (const w of pax.S.waiting) consider(w, w.zone, false);
    }
    if (target) R.mapStop = { x: targetZone.lane.x, z: targetZone.lane.z, drop };
    if (!target || (signal && line <= metres)) return fallback();
    const brake = metres < 14 + brakeDistance() + Math.max(0, P.v) * 0.65;
    if (brake && !drop && target !== R.cueTarget && P.v > 1) {
      R.cueTarget = target; sfx.chime();
    }
    const label = drop ? T('Drop-off', 'Babaan') : T('Pickup', 'Sakayan');
    const distance = metres ? Math.ceil(metres) + ' m' : T('here', 'dito');
    showCue((brake ? T('Brake', 'Preno') + ' · ' : '') + label + ' · ' + distance,
      brake ? 'brake' : drop ? 'drop' : 'pickup', targetZone.landmark || '');
  }
  function hud(L, near) {
    const axis = Math.abs(Math.sin(P.h)) > Math.abs(Math.cos(P.h)) ? 'x' : 'z';
    const state = L && W.lightState(L, R.t, axis);
    li.hidden = !state || state === 'off';
    if (state && li.dataset.state !== state) li.dataset.state = state;
    let turn = T('🗺 Off route', '🗺 Wala sa ruta');
    if (near) {
      let index=W.segs.indexOf(near.seg), from=near.seg, d=from.s0+from.len-near.s;
      turn=T('↑ Straight','↑ Diretso');
      for(let i=0;i<W.segs.length&&d<155;i++){
        const next=W.segs[(index+1)%W.segs.length];
        const bend=Math.atan2(from.dz*next.dx-from.dx*next.dz,from.dx*next.dx+from.dz*next.dz);
        if(Math.abs(bend)>.46){
          turn=`${Math.abs(bend)>2.45?T('↶ Turn around','↶ Umikot'):bend>0?T('← Left','← Kaliwa'):T('→ Right','→ Kanan')} · ${Math.max(0,Math.round(d))} m`;
          break;
        }
        d+=next.len;index=(index+1)%W.segs.length;from=next;
      }
    }
    const guide=W.turnCue(P,near);
    if(guide){
      const title=guide.kind==='around'?T('↶ Lerma turnaround','↶ Ikot sa Lerma'):T('→ Right onto Loyola','→ Kanan sa Loyola');
      turn=guide.inside?`${title} · ${guide.limit} km/h`:
        `${title} · ${guide.metres} m · ${T('Slow','Dahan-dahan')}`;
    }
    if (nt.textContent !== turn) nt.textContent = turn;
    nt.classList.toggle('off', !near);
    if (L && L !== R.inLight && (state === 'red' || state === 'yellow')) {
      const line = Math.max(0, Math.round(Math.abs(L[axis] - P[axis]) - W.ROAD / 2 - 4));
      return stopCue(near, state, line);
    }
    stopCue(near);
  }

  // mini-map: the route as a thick yellow loop, zones as blue squares, enforcers as orange dots
  function drawMap(g, s, c) {
    g.strokeStyle = '#f2c230'; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath();
    W.route.forEach((p, k) => (k ? g.lineTo(c + p.x * s, c + p.z * s) : g.moveTo(c + p.x * s, c + p.z * s))); g.closePath(); g.stroke();
    for(const guide of W.ROUTE.guides||[]){
      g.beginPath();guide.points.forEach(([x,z],i)=>(i?g.lineTo(c+x*s,c+z*s):g.moveTo(c+x*s,c+z*s)));
      g.strokeStyle='#81e4db';g.lineWidth=1.5;g.stroke();
    }
    g.fillStyle = '#1f5fa8'; for (const z of W.zones) g.fillRect(c + z.lane.x * s - 2.5, c + z.lane.z * s - 2.5, 5, 5);
    g.fillStyle = '#ff7a00'; for (const e of W.enforcers) { g.beginPath(); g.arc(c + e.x * s, c + e.z * s, 2.5, 0, 7); g.fill(); }
  }

  return { R, reset, update, drawMap, FINES, lightAhead, showRoute, book, camHide, boxes, fadeBox, FADE_FAR, FADE_NEAR };
};
