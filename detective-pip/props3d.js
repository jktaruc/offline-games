// Detective Pip 3D — props (one builder per room object) and witnesses, all made from simple shapes.
// Every builder returns a Group standing on y = 0, roughly to scale with a 2.1-tall toy animal.
window.PROPS = (() => {
'use strict';
const { mat: M, G, mesh, canvasTex, TAU } = P3;
const PI = Math.PI;
const flat = (c, o = {}) => M(c, { flatShading: true, ...o });
function make(build) { const g = new THREE.Group(); build((geo, mt, s, p, r) => mesh(geo, mt, s, p, r, g), g); return g; }
const wood = M(0x9a6a3f), darkWood = M(0x6e4527), white = M(0xf7f3ea), black = M(0x222222, { roughness: 0.4 }), gold = M(0xe2b33c, { metalness: 0.5, roughness: 0.35 });
const glass = M(0xaee3ff, { roughness: 0.1, metalness: 0.1 });

const B = {
  'tree': () => make(m => { m(G.cyl, darkWood, [0.3, 2.2, 0.3], [0, 1.1, 0]); const g = flat(0x5fb043); m(G.ico, g, [1.8, 1.6, 1.8], [0, 3.2, 0]); m(G.ico, flat(0x6cc04a), [1.2, 1.1, 1.2], [0.6, 4.2, -0.3]); }),
  'pine tree': () => make(m => { m(G.cyl, darkWood, [0.25, 1.4, 0.25], [0, 0.7, 0]); const g = flat(0x2f7d45); for (let j = 0; j < 3; j++) m(G.cone, g, [1.6 - j * 0.4, 1.6, 1.6 - j * 0.4], [0, 2 + j * 1, 0]); }),
  'palm tree': () => make(m => {
    for (let i = 0; i < 7; i++) m(G.cyl, M(0x9c7246), [0.22 - i * 0.012, 0.62, 0.22 - i * 0.012], [i * i * 0.012, 0.31 + i * 0.6, 0], [0, 0, -i * 0.04]);
    const top = [0.6, 4.3, 0];
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; m(G.sphere, flat(0x3fa34d), [1.5, 0.08, 0.38], [top[0] + Math.cos(a) * 1.2, top[1] - 0.25, Math.sin(a) * 1.2], [0, -a, -0.35]); }
    for (let i = 0; i < 3; i++) m(G.sphere, M(0x6b4a2b), [0.17, 0.17, 0.17], [top[0] + (i - 1) * 0.2, top[1] - 0.25, 0.15]);
  }),
  'tulips': () => make(m => { [[-0.3, 0xe5395f], [0, 0xffc93c], [0.3, 0xff6fa5]].forEach(([x, c], i) => { m(G.cyl, M(0x3f9a3a), [0.03, 0.8, 0.03], [x, 0.4, i * 0.1]); m(G.sphere, M(c), [0.14, 0.2, 0.14], [x, 0.86, i * 0.1]); m(G.sphere, M(0x4fb048), [0.06, 0.25, 0.12], [x + 0.07, 0.25, i * 0.1], [0, 0, -0.5]); }); }),
  'flowers': () => make(m => { for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.25, z = (i % 2) * 0.2; m(G.cyl, M(0x3f9a3a), [0.025, 0.5, 0.025], [x, 0.25, z]); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; m(G.sphere, white, [0.07, 0.03, 0.07], [x + Math.cos(a) * 0.09, 0.52, z + Math.sin(a) * 0.09]); } m(G.sphere, M(0xffc93c), [0.06, 0.04, 0.06], [x, 0.54, z]); } }),
  'rock': () => make(m => { m(G.ico, flat(0x8d8f94), [0.75, 0.5, 0.65], [0, 0.35, 0], [0.3, 0.6, 0]); m(G.ico, flat(0x9fa1a6), [0.4, 0.3, 0.35], [0.55, 0.2, 0.2]); }),
  'basket': () => make(m => { const w = M(0xb07a3f, { roughness: 0.9 }); m(G.cyl, w, [0.55, 0.55, 0.42], [0, 0.28, 0]); m(G.sphere, white, [0.48, 0.18, 0.36], [0, 0.56, 0]); m(G.thin, w, [0.48, 0.48, 0.48], [0, 0.6, 0], [0, 0, 0]); }),
  'laundry basket': () => make(m => { const w = M(0xd8c19a, { roughness: 0.9 }); m(G.cyl, w, [0.55, 0.6, 0.55], [0, 0.3, 0]); [0xff7eb6, 0x2f80ed, 0xf2c94c].forEach((c, i) => m(G.sphere, M(c), [0.25, 0.15, 0.2], [(i - 1) * 0.25, 0.62, (i % 2) * 0.1])); }),
  'bike': () => make(m => {
    const t = M(0x2f80ed);
    for (const x of [-0.6, 0.6]) m(G.thin, black, [0.42, 0.42, 1.6], [x, 0.42, 0]);
    m(G.box, t, [1.1, 0.07, 0.07], [0, 0.65, 0], [0, 0, 0.15]); m(G.box, t, [0.07, 0.6, 0.07], [-0.15, 0.6, 0], [0, 0, 0.3]); m(G.box, t, [0.07, 0.6, 0.07], [0.5, 0.65, 0], [0, 0, -0.3]);
    m(G.box, black, [0.3, 0.06, 0.15], [-0.25, 0.95, 0]); m(G.box, black, [0.06, 0.06, 0.6], [0.58, 1.0, 0]);
  }),
  'house': () => house(0xf4e3c1, 0xd94b3d),
  'farmhouse': () => house(0xffffff, 0xc0392b, true),
  'window': () => make(m => { m(G.box, white, [2, 1.8, 0.12], [0, 0, 0]); m(G.box, glass, [1.7, 1.5, 0.14], [0, 0, 0.01]); m(G.box, white, [0.08, 1.5, 0.16], [0, 0, 0.02]); m(G.box, white, [1.7, 0.08, 0.16], [0, 0, 0.02]); m(G.box, white, [2.2, 0.12, 0.3], [0, -0.95, 0.1]); }),
  'frying pan': () => make(m => { m(G.cyl, black, [0.5, 0.08, 0.5], [0, 0, 0], [PI / 2, 0, 0]); m(G.box, darkWood, [0.12, 0.7, 0.06], [0, 0.8, 0]); m(G.cyl, white, [0.28, 0.02, 0.24], [0.05, 0, 0.05], [PI / 2, 0, 0]); m(G.sphere, M(0xffc93c), [0.11, 0.11, 0.06], [0.05, 0, 0.08]); }),
  'door': () => make(m => { m(G.box, M(0x8a5a33), [1.6, 3.2, 0.15], [0, 1.6, 0]); for (const y of [2.3, 0.9]) m(G.box, M(0x7a4d2a), [1.2, 1, 0.05], [0, y, 0.09]); m(G.sphere, gold, [0.08, 0.08, 0.08], [0.6, 1.6, 0.12]); m(G.box, white, [1.8, 0.12, 0.25], [0, 3.25, 0]); }),
  'box': () => make(m => { const c = M(0xc8955a, { roughness: 0.9 }); m(G.box, c, [1.1, 0.9, 0.9], [0, 0.45, 0], [0, 0.3, 0]); m(G.box, M(0xd8b07c), [1.12, 0.06, 0.25], [0, 0.91, 0], [0, 0.3, 0]); }),
  'plant': () => make(m => { m(G.cyl, M(0xc8643b), [0.35, 0.55, 0.35], [0, 0.28, 0]).geometry = new THREE.CylinderGeometry(1, 0.75, 1, 16); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; m(G.sphere, flat(0x4fa84a), [0.13, 0.5, 0.06], [Math.cos(a) * 0.18, 0.85, Math.sin(a) * 0.18], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]); } }),
  'trash can': () => make(m => { const c = M(0x9aa3ad, { metalness: 0.4, roughness: 0.4 }); m(G.cyl, c, [0.4, 0.9, 0.4], [0, 0.45, 0]).geometry = new THREE.CylinderGeometry(1, 0.85, 1, 18); m(G.cyl, M(0x7f8890), [0.43, 0.06, 0.43], [0, 0.92, 0]); m(G.sphere, M(0x7f8890), [0.08, 0.06, 0.08], [0, 0.98, 0]); }),
  'books': () => make(m => { [0xd94b3d, 0x2f80ed, 0x27ae60].forEach((c, i) => m(G.box, M(c), [0.9 - i * 0.05, 0.2, 0.65], [0, 0.1 + i * 0.2, 0], [0, i * 0.2, 0])); m(G.box, M(0xf2c94c), [0.18, 0.8, 0.6], [0.6, 0.4, 0], [0, 0, -0.2]); }),
  'globe': () => make(m => { m(G.cyl, darkWood, [0.3, 0.06, 0.3], [0, 0.03, 0]); m(G.cyl, darkWood, [0.04, 0.3, 0.04], [0, 0.2, 0]);
    m(G.sphere, new THREE.MeshStandardMaterial({ roughness: 0.5, map: canvasTex((g, w, h) => { g.fillStyle = '#3f8efc'; g.fillRect(0, 0, w, h); g.fillStyle = '#4caf50'; [[10, 20, 14], [40, 30, 12], [52, 14, 8], [24, 44, 9]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }); }) }), [0.42, 0.42, 0.42], [0, 0.78, 0]);
    m(G.thin, gold, [0.48, 0.48, 0.48], [0, 0.78, 0], [0, PI / 2, 0.4]); }),
  'painting': () => make(m => { m(G.box, gold, [2, 1.5, 0.1], [0, 0, 0]); m(G.box, new THREE.MeshStandardMaterial({ map: canvasTex((g, w, h) => { g.fillStyle = '#9fd8ff'; g.fillRect(0, 0, w, h); g.fillStyle = '#6cbf4a'; g.beginPath(); g.ellipse(20, 60, 40, 22, 0, 0, TAU); g.fill(); g.fillStyle = '#4f9e3a'; g.beginPath(); g.ellipse(55, 64, 34, 24, 0, 0, TAU); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(48, 16, 8, 0, TAU); g.fill(); }) }), [1.7, 1.2, 0.12], [0, 0, 0.01]); }),
  'backpack': () => make(m => { const r = M(0xe5484d); m(G.capsule, r, [0.42, 0.22, 0.25], [0, 0.6, 0]); m(G.box, M(0xc23b40), [0.55, 0.35, 0.12], [0, 0.45, 0.24]); m(G.box, M(0xffd23f), [0.08, 0.08, 0.04], [0, 0.6, 0.31]); }),
  'fountain': () => make(m => { const s = M(0xc9c3b8), w = M(0x5ec8f5, { roughness: 0.15 }); m(G.cyl, s, [1.3, 0.5, 1.3], [0, 0.25, 0]); m(G.cyl, w, [1.15, 0.08, 1.15], [0, 0.48, 0]); m(G.cyl, s, [0.18, 1.3, 0.18], [0, 1, 0]); m(G.cyl, s, [0.6, 0.15, 0.6], [0, 1.65, 0]); m(G.sphere, w, [0.28, 0.38, 0.28], [0, 1.9, 0]); }),
  'slide': () => make(m => { const y = M(0xffc93c), red = M(0xe5484d); for (const z of [-0.35, 0.35]) { m(G.cyl8, red, [0.06, 2.2, 0.06], [-1, 1.1, z]); } for (let i = 0; i < 5; i++) m(G.box, red, [0.06, 0.06, 0.7], [-1, 0.35 + i * 0.4, 0]); m(G.box, red, [0.6, 0.08, 0.8], [-0.75, 2.2, 0]); m(G.box, y, [2.4, 0.08, 0.7], [0.4, 1.15, 0], [0, 0, -0.78]); }),
  'mushroom': () => make(m => { m(G.cyl, white, [0.16, 0.5, 0.16], [0, 0.25, 0]); m(G.half, M(0xe5484d), [0.45, 0.35, 0.45], [0, 0.45, 0]); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; m(G.sphere, white, [0.07, 0.04, 0.07], [Math.cos(a) * 0.27, 0.68, Math.sin(a) * 0.27]); } }),
  'teddy bear': () => make(m => { const b = M(0xb07a45, { roughness: 0.9 }), l = M(0xe0b98a); m(G.sphere, b, [0.42, 0.45, 0.38], [0, 0.45, 0]); m(G.sphere, l, [0.25, 0.28, 0.1], [0, 0.45, 0.3]); m(G.sphere, b, [0.32, 0.3, 0.3], [0, 1.08, 0]); for (const x of [-0.24, 0.24]) { m(G.sphere, b, [0.12, 0.12, 0.08], [x, 1.32, 0]); m(G.sphere, b, [0.13, 0.13, 0.22], [x * 1.3, 0.12, 0.22]); m(G.sphere, b, [0.12, 0.22, 0.12], [x * 1.7, 0.55, 0.05], [0, 0, x]); } m(G.sphere, l, [0.13, 0.1, 0.1], [0, 1.0, 0.25]); m(G.sphere, black, [0.04, 0.035, 0.03], [0, 1.04, 0.34]); for (const x of [-0.11, 0.11]) m(G.sphere, black, [0.035, 0.04, 0.02], [x, 1.14, 0.27]); }),
  'present': () => make(m => { m(G.box, M(0x8e44ad), [0.9, 0.75, 0.9], [0, 0.38, 0]); m(G.box, M(0xffd23f), [0.16, 0.77, 0.92], [0, 0.38, 0]); m(G.box, M(0xffd23f), [0.92, 0.77, 0.16], [0, 0.38, 0]); for (const s of [-1, 1]) m(G.thin, M(0xffd23f), [0.16, 0.12, 0.16], [s * 0.12, 0.84, 0], [0, s * 0.5, 0]); }),
  'yo-yo': () => make(m => { const g = M(0x4caf50); m(G.cyl, g, [0.3, 0.12, 0.3], [0, 0.31, -0.08], [PI / 2, 0, 0]); m(G.cyl, g, [0.3, 0.12, 0.3], [0, 0.31, 0.08], [PI / 2, 0, 0]); m(G.cyl, white, [0.01, 0.5, 0.01], [0.1, 0.55, 0], [0, 0, 0.4]); }),
  'toy train': () => make(m => { const r = M(0xe5484d); m(G.box, r, [1.2, 0.45, 0.6], [0, 0.42, 0]); m(G.cyl, black, [0.25, 0.8, 0.25], [0.2, 0.75, 0], [0, 0, PI / 2]); m(G.box, M(0x2f80ed), [0.45, 0.6, 0.62], [-0.4, 0.95, 0]); m(G.cyl, black, [0.08, 0.35, 0.08], [0.45, 1.1, 0]); for (const x of [-0.4, 0, 0.4]) for (const z of [-0.32, 0.32]) m(G.cyl, M(0xffd23f), [0.16, 0.06, 0.16], [x, 0.18, z], [PI / 2, 0, 0]); }),
  'umbrella': () => make((m, g) => { m(G.cyl, white, [0.04, 2.2, 0.04], [0, 1.1, 0]);
    const c = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.6, 12), new THREE.MeshStandardMaterial({ map: canvasTex((x, w, h) => { for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#ffd23f' : '#e5484d'; x.fillRect(i * w / 12, 0, w / 12 + 1, h); } }), roughness: 0.6 }));
    c.position.y = 2.3; c.castShadow = true; g.add(c); }),
  'bucket': () => make(m => { const b = M(0x2fa4c9); m(G.cyl, b, [0.35, 0.55, 0.35], [0, 0.28, 0]).geometry = new THREE.CylinderGeometry(1, 0.8, 1, 16); m(G.thin, M(0x555555), [0.33, 0.33, 0.33], [0, 0.6, 0], [0, PI / 2, 0]); }),
  'shell': () => make(m => { const s = M(0xf8e6d6); m(G.cone, s, [0.25, 0.6, 0.25], [0, 0.2, 0], [0, 0, -PI / 2.3]); m(G.torus, M(0xf5c9b0), [0.22, 0.22, 0.5], [-0.2, 0.18, 0], [0, PI / 2, 0]); }),
  'sand castle': () => make(m => { const s = M(0xe8c983, { roughness: 1 }); m(G.box, s, [1.4, 0.6, 1.2], [0, 0.3, 0]); for (const [x, z] of [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]]) { m(G.cyl, s, [0.22, 1, 0.22], [x, 0.5, z]); m(G.cone, s, [0.26, 0.35, 0.26], [x, 1.17, z]); } m(G.box, M(0xc9a865), [0.35, 0.4, 0.05], [0, 0.2, 0.61]); m(G.cyl, darkWood, [0.02, 0.5, 0.02], [0.6, 1.5, 0.5]); m(G.box, M(0xe5484d), [0.25, 0.15, 0.02], [0.72, 1.65, 0.5]); }),
  'cupcakes': () => make(m => { for (const x of [-0.3, 0.3]) { m(G.cyl, M(0xff7eb6), [0.22, 0.28, 0.22], [x, 0.14, 0]).geometry = new THREE.CylinderGeometry(1, 0.75, 1, 14); m(G.sphere, M(0xfff1f5), [0.26, 0.2, 0.26], [x, 0.36, 0]); m(G.sphere, M(0xd6203a), [0.07, 0.07, 0.07], [x, 0.56, 0]); } }),
  'bread': () => make(m => { m(G.capsule, M(0xd9a05b), [0.16, 0.38, 0.16], [0, 0.17, 0], [0, 0, PI / 2 - 0.15]); }),
  'loaf': () => make(m => { m(G.box, M(0xc98e4d), [0.9, 0.4, 0.6], [0, 0.2, 0]); m(G.sphere, M(0xd9a05b), [0.48, 0.22, 0.32], [0, 0.42, 0]); }),
  'teapot': () => make(m => { m(G.sphere, white, [0.38, 0.32, 0.38], [0, 0.32, 0]); m(G.cone, white, [0.07, 0.4, 0.07], [0.45, 0.42, 0], [0, 0, -1]); m(G.thin, white, [0.18, 0.18, 0.6], [-0.38, 0.35, 0]); m(G.sphere, M(0x7fc3ff), [0.07, 0.07, 0.07], [0, 0.66, 0]); }),
  'pretzel': () => make(m => { const p = M(0xa8642c); m(G.torus, p, [0.25, 0.25, 0.4], [-0.15, 0.32, 0], [0, 0, 0]); m(G.torus, p, [0.25, 0.25, 0.4], [0.15, 0.32, 0], [0, 0, 0]); }),
  'hay': () => make(m => { m(G.box, flat(0xe9c75d, { roughness: 1 }), [1.4, 0.8, 0.9], [0, 0.4, 0]); for (const x of [-0.35, 0.35]) m(G.box, M(0xb5852f), [0.05, 0.82, 0.92], [x, 0.4, 0]); }),
  'corn': () => make(m => { m(G.cyl, M(0x5aa83e), [0.05, 2, 0.05], [0, 1, 0]); for (let i = 0; i < 4; i++) m(G.sphere, flat(0x6cc04a), [0.06, 0.7, 0.18], [0, 0.6 + i * 0.35, 0], [0, i * 1.6, 0.7]); m(G.capsule, M(0xffd23f), [0.12, 0.2, 0.12], [0.15, 1.25, 0], [0, 0, -0.3]); }),
  'log': () => make(m => { m(G.cyl, darkWood, [0.3, 1.4, 0.3], [0, 0.3, 0], [0, 0, PI / 2]); for (const x of [-0.71, 0.71]) m(G.cyl, M(0xd9b27c), [0.26, 0.02, 0.26], [x, 0.3, 0], [0, 0, PI / 2]); }),
  'tractor': () => make(m => { const g = M(0x3fa34d); m(G.box, g, [1.6, 0.6, 0.8], [0.2, 0.75, 0]); m(G.box, g, [0.7, 0.8, 0.85], [-0.4, 1.4, 0]); m(G.box, glass, [0.6, 0.5, 0.87], [-0.4, 1.5, 0]); m(G.cyl, black, [0.07, 0.5, 0.07], [0.7, 1.25, 0]); for (const z of [-0.5, 0.5]) { m(G.cyl, black, [0.6, 0.3, 0.6], [-0.5, 0.6, z], [PI / 2, 0, 0]); m(G.cyl, M(0xffd23f), [0.25, 0.32, 0.25], [-0.5, 0.6, z], [PI / 2, 0, 0]); m(G.cyl, black, [0.35, 0.25, 0.35], [0.8, 0.35, z], [PI / 2, 0, 0]); } }),
  'open book': () => make(m => { m(G.box, M(0x2f80ed), [1.1, 0.06, 0.8], [0, 0.03, 0]); for (const s of [-1, 1]) m(G.box, white, [0.5, 0.05, 0.72], [s * 0.26, 0.12, 0], [0, 0, s * 0.18]); }),
  'clock': () => make(m => { m(G.cyl, wood, [0.55, 0.15, 0.55], [0, 0, 0], [PI / 2, 0, 0]); m(G.cyl, white, [0.46, 0.17, 0.46], [0, 0, 0.01], [PI / 2, 0, 0]); m(G.box, black, [0.05, 0.32, 0.04], [0, 0.14, 0.1]); m(G.box, black, [0.24, 0.05, 0.04], [0.1, 0, 0.1]); }),
  'chair': () => make(m => { m(G.box, wood, [0.8, 0.1, 0.8], [0, 0.75, 0]); for (const [x, z] of [[-0.33, -0.33], [0.33, -0.33], [-0.33, 0.33], [0.33, 0.33]]) m(G.box, darkWood, [0.08, 0.75, 0.08], [x, 0.37, z]); m(G.box, wood, [0.8, 0.8, 0.08], [0, 1.2, -0.36]); }),
  'sofa': () => make(m => { const c = M(0x5b8def); m(G.box, c, [2.4, 0.5, 1], [0, 0.4, 0]); m(G.box, c, [2.4, 0.8, 0.3], [0, 0.85, -0.38]); for (const x of [-1.1, 1.1]) m(G.box, c, [0.3, 0.75, 1], [x, 0.55, 0]); for (const x of [-0.5, 0.5]) m(G.box, M(0x7aa6f5), [0.9, 0.15, 0.8], [x, 0.72, 0.05]); }),
  'bed': () => make(m => { m(G.box, wood, [2.2, 0.4, 3], [0, 0.3, 0]); m(G.box, wood, [2.2, 1.3, 0.15], [0, 0.65, -1.5]); m(G.box, white, [2, 0.3, 2.8], [0, 0.6, 0]); m(G.box, M(0xff9ec4), [2.05, 0.32, 1.8], [0, 0.65, 0.5]); m(G.capsule, white, [0.3, 0.2, 0.15], [0, 0.85, -1.1], [0, 0, PI / 2]); }),
  'mirror': () => make(m => { m(G.cyl, gold, [0.7, 0.08, 0.95], [0, 0, 0], [PI / 2, 0, 0]); m(G.cyl, M(0xdff4ff, { metalness: 0.8, roughness: 0.08 }), [0.6, 0.1, 0.85], [0, 0, 0.01], [PI / 2, 0, 0]); }),
  'shoes': () => make(m => { for (const x of [-0.22, 0.22]) { m(G.capsule, M(0xe5484d), [0.15, 0.12, 0.15], [x, 0.15, 0], [PI / 2, 0, 0]); m(G.box, white, [0.3, 0.06, 0.62], [x, 0.03, 0]); } }),
};
// builders that need the group handle (g) to add non-standard meshes
B['kite'] = () => make((m, g) => { const k = new THREE.Mesh(new THREE.CircleGeometry(0.8, 4), M(0x7b61ff, { side: THREE.DoubleSide })); k.scale.set(0.8, 1.2, 1); k.castShadow = true; g.add(k);
  m(G.box, M(0xffd23f), [0.04, 1.9, 0.02], [0, 0, 0.02]); m(G.box, M(0xffd23f), [1.3, 0.04, 0.02], [0, 0.1, 0.02]); for (let i = 0; i < 4; i++) m(G.box, M([0xe5484d, 0x2f80ed][i % 2]), [0.18, 0.1, 0.03], [0.1 * (i % 2), -1.1 - i * 0.28, 0.02], [0, 0, 0.5]); });
B['boat'] = () => make((m, g) => { m(G.half, M(0xffffff), [1.1, 0.5, 0.45], [0, 0.45, 0], [PI, 0, 0]); m(G.box, M(0xd94b3d), [2.2, 0.08, 0.92], [0, 0.45, 0]); m(G.cyl, darkWood, [0.05, 2.2, 0.05], [0, 1.5, 0]);
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0, 1.8); sh.lineTo(1.1, 0); const sail = new THREE.Mesh(new THREE.ShapeGeometry(sh), M(0xffd23f, { side: THREE.DoubleSide })); sail.position.set(0.05, 0.6, 0); sail.castShadow = true; g.add(sail); });

function house(wall, roof, barn) {
  return make((m, g) => {
    m(G.box, M(wall), [2.6, 2, 2.2], [0, 1, 0]);
    const r = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.3, 4), flat(roof)); r.position.y = 2.65; r.rotation.y = PI / 4; r.scale.set(1, 1, 0.85); r.castShadow = true; g.add(r);
    m(G.box, M(barn ? 0xc0392b : 0x8a5a33), [0.6, 1.1, 0.06], [0, 0.55, 1.11]);
    for (const x of [-0.85, 0.85]) { m(G.box, glass, [0.5, 0.5, 0.06], [x, 1.25, 1.11]); m(G.box, white, [0.6, 0.08, 0.1], [x, 0.98, 1.12]); }
    if (!barn) m(G.box, M(0x9c4a3a), [0.3, 0.7, 0.3], [0.7, 3.0, -0.3]);
  });
}

// ---------------- witnesses ----------------
const W = {
  '🐦': () => make(m => { const b = M(0x7fa7c9); m(G.sphere, b, [0.32, 0.28, 0.42], [0, 0.4, 0]); m(G.sphere, b, [0.22, 0.22, 0.22], [0, 0.72, 0.22]); m(G.cone, M(0xffa53a), [0.06, 0.18, 0.06], [0, 0.7, 0.48], [PI / 2, 0, 0]); eyes(m, 0.76, 0.38, 0.11); for (const s of [-1, 1]) m(G.sphere, M(0x5d86a8), [0.06, 0.2, 0.3], [s * 0.3, 0.45, 0], [0, 0, s * 0.5]); m(G.box, b, [0.18, 0.04, 0.3], [0, 0.42, -0.45], [0.4, 0, 0]); }),
  '🦉': () => make(m => { const b = M(0x9a6a3f); m(G.sphere, b, [0.42, 0.55, 0.38], [0, 0.55, 0]); m(G.sphere, M(0xe0c39a), [0.28, 0.35, 0.1], [0, 0.45, 0.3]); for (const s of [-1, 1]) { m(G.cyl, white, [0.15, 0.04, 0.15], [s * 0.15, 0.82, 0.33], [PI / 2, 0, 0]); m(G.sphere, black, [0.07, 0.07, 0.04], [s * 0.15, 0.82, 0.36]); m(G.cone, b, [0.08, 0.22, 0.06], [s * 0.25, 1.1, 0], [0, 0, -s * 0.3]); } m(G.cone, M(0xffa53a), [0.05, 0.12, 0.05], [0, 0.7, 0.4], [PI, 0, 0]); }),
  '🐝': () => make(m => { m(G.sphere, new THREE.MeshStandardMaterial({ map: canvasTex((g, w, h) => { for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#222' : '#ffcf2e'; g.fillRect(i * w / 6, 0, w / 6 + 1, h); } }) }), [0.3, 0.25, 0.4], [0, 0.6, 0], [0, PI / 2, 0]); eyes(m, 0.7, 0.36, 0.1); for (const s of [-1, 1]) m(G.sphere, M(0xffffff, { transparent: true, opacity: 0.7 }), [0.06, 0.25, 0.18], [s * 0.18, 0.9, -0.05], [0, 0, s * 0.6]); }),
  '🦋': () => make(m => { m(G.capsule, black, [0.05, 0.15, 0.05], [0, 0.6, 0], [PI / 2, 0, 0]); for (const s of [-1, 1]) { m(G.sphere, M(0x3fa0ff), [0.32, 0.03, 0.26], [s * 0.3, 0.65, 0.08], [0, 0, s * 0.4]); m(G.sphere, M(0x7ec8ff), [0.22, 0.03, 0.18], [s * 0.22, 0.6, -0.22], [0, 0, s * 0.4]); } }),
  '🐌': () => make(m => { const b = M(0xbfae8a); m(G.capsule, b, [0.18, 0.3, 0.18], [0, 0.18, 0.05], [PI / 2, 0, 0]); m(G.torus, M(0xc8742a), [0.32, 0.32, 0.6], [0, 0.48, -0.05], [0, PI / 2, 0]); m(G.sphere, M(0xe39a4d), [0.18, 0.18, 0.14], [0, 0.48, -0.05]); for (const s of [-1, 1]) { m(G.cyl, b, [0.025, 0.3, 0.025], [s * 0.08, 0.45, 0.55], [-0.3, 0, s * 0.2]); m(G.sphere, black, [0.04, 0.04, 0.04], [s * 0.11, 0.6, 0.6]); } }),
  '🐞': () => make(m => { m(G.half, M(0xe53935, { roughness: 0.3 }), [0.4, 0.32, 0.45], [0, 0.08, 0]); m(G.box, black, [0.02, 0.33, 0.9], [0, 0.08, 0]); for (const [x, z] of [[-0.18, 0.15], [0.18, 0.15], [-0.2, -0.15], [0.2, -0.15], [0.1, -0.3], [-0.1, -0.3]]) m(G.sphere, black, [0.07, 0.03, 0.07], [x, 0.36 - Math.abs(z) * 0.3, z]); m(G.sphere, black, [0.2, 0.17, 0.17], [0, 0.18, 0.45]); for (const s of [-1, 1]) m(G.sphere, white, [0.05, 0.05, 0.03], [s * 0.08, 0.24, 0.6]); }),
  '🐢': () => make(m => { m(G.half, new THREE.MeshStandardMaterial({ map: canvasTex((g, w, h) => { g.fillStyle = '#3f8f45'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2b6b31'; g.lineWidth = 3; for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 8; x < w; x += 16) { g.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * 7, y + Math.sin(a) * 7); } g.closePath(); g.stroke(); } }) }), [0.5, 0.38, 0.6], [0, 0.12, 0]);
    const s = M(0x9ccc65); m(G.sphere, s, [0.2, 0.18, 0.22], [0, 0.25, 0.7]); eyes(m, 0.32, 0.86, 0.08); for (const [x, z] of [[-0.35, 0.35], [0.35, 0.35], [-0.35, -0.35], [0.35, -0.35]]) m(G.sphere, s, [0.12, 0.1, 0.14], [x, 0.08, z]); }),
};
function eyes(m, y, z, dx) { for (const s of [-1, 1]) m(G.sphere, black, [0.04, 0.05, 0.03], [s * dx, y, z]); }

function prop(name) {
  const smooth = P3.buildToyProp(name);   // the Blender-made version, if there is one
  if (smooth) return smooth;
  if (B[name]) return B[name]();
  console.warn('no 3D prop for', name);
  const g = new THREE.Group(); g.add(P3.sprite('❓', 1.2)); g.children[0].position.y = 0.7; return g;
}
const witness = e => (W[e] || W['🐦'])();
return { prop, witness, names: Object.keys(B) };
})();
