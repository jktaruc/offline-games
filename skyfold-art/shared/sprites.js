// Shared low-poly "sprites" (procedural Three.js characters and props) for every game. Needs THREE loaded first.
// Use: const { person, part, mat } = window.SPRITES.make({ shadow: (w, l, round) => mesh });  (shadow is optional)
// Add new reusable figures here; games pick the ones they need. Front is +z.
window.SPRITES = (() => {
  const mats = {}, mat = c => mats[c] || (mats[c] = new THREE.MeshLambertMaterial({ color: c }));
  const GEO = { leg: new THREE.CapsuleGeometry(0.11, 0.62, 3, 8), body: new THREE.CapsuleGeometry(0.25, 0.36, 4, 10), head: new THREE.SphereGeometry(0.21, 12, 8),
    arm: new THREE.CapsuleGeometry(0.07, 0.46, 3, 8), box: new THREE.BoxGeometry(1, 1, 1), wheel: new THREE.CylinderGeometry(0.28, 0.28, 0.14, 12) };
  GEO.leg.translate(0, -0.42, 0); GEO.arm.translate(0, -0.3, 0);   // pivots at the hip / shoulder
  const SKIN = [0x8d5a3b, 0xa8704a, 0xc08a5e, 0x7a4a2e];
  const part = (g, c, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(GEO.box, mat(c)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); g.add(m); return m; };
  function make(opts = {}) {
    let skinK = 0;
    // a person. userData: legs, arms ([left, right]; rotation.z lifts an arm sideways)
    function person(shirt, pants = 0x34495e) {
      const g = new THREE.Group(), skin = mat(SKIN[skinK++ % SKIN.length]);
      const body = new THREE.Mesh(GEO.body, mat(shirt)); body.position.y = 1.42; body.scale.z = 0.7; g.add(body);
      const head = new THREE.Mesh(GEO.head, skin); head.position.y = 2.04; g.add(head);
      const hair = new THREE.Mesh(GEO.box, mat(0x1b1209)); hair.scale.set(0.4, 0.14, 0.4); hair.position.set(0, 2.2, -0.03); g.add(hair);
      const legs = [-1, 1].map(s => { const l = new THREE.Mesh(GEO.leg, mat(pants)); l.position.set(s * 0.13, 1.02, 0); g.add(l); return l; });
      const arms = [-1, 1].map(s => { const a = new THREE.Mesh(GEO.arm, skin); a.position.set(s * 0.33, 1.74, 0); a.rotation.z = s * 0.08; g.add(a); return a; });
      if (opts.shadow) { const sh = opts.shadow(0.9, 0.9, true); sh.position.y = 0.02; g.add(sh); }
      g.userData = { legs, arms };
      return g;
    }
    return { person, part, mat, GEO };
  }
  return { make, mat, part, GEO, SKIN };
})();
