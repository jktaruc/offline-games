// Detective Pip 3D — sticker book: every solved mystery puts the caught culprit in the book,
// as a real snapshot of the 3D toy wearing the outfit they were caught in.
window.STICKERS = (() => {
'use strict';
const { $, save, persist, buildPerson, animalByKind, ANIMALS } = P3;
save.stickers = save.stickers || [];

// ---------- add a sticker when a case is solved ----------
function add(s, crime, stars, caseNo, gold) {
  const had = save.stickers.filter(x => x.k === s.a.kind).length;
  save.stickers.push({ k: s.a.kind, n: s.name, hat: s.hat, glasses: s.glasses, scarf: s.scarf, c: crime.e, t: crime.title, s: stars, at: caseNo, g: gold || undefined });
  if (save.stickers.length > 300) save.stickers.splice(0, save.stickers.length - 300);
  persist();
  return { isNew: had === 0, count: had + 1, caught: new Set(save.stickers.map(x => x.k)).size };
}

// ---------- snapshot of a toy, cached ----------
let pr = null, pScene, pCam;
const cache = {};
function setup() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 300;
  pr = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
  pr.outputColorSpace = THREE.SRGBColorSpace; pr.setClearColor(0x000000, 0);
  pScene = new THREE.Scene();
  pScene.add(new THREE.HemisphereLight(0xffffff, 0x998877, 1.5));
  const l = new THREE.DirectionalLight(0xffffff, 1.8); l.position.set(-2, 4, 5); pScene.add(l);
  pCam = new THREE.PerspectiveCamera(30, 256 / 300, 0.1, 50); pCam.position.set(0.6, 1.9, 4.6); pCam.lookAt(0, 1.55, 0);
}
function portrait(look) {
  const key = [look.k, look.hat, look.glasses, look.scarf].join('|');
  if (cache[key]) return cache[key];
  if (!pr) setup();
  const o = buildPerson({ a: animalByKind(look.k), hat: look.hat || 'none', glasses: !!look.glasses, scarf: look.scarf || null });
  o.rotation.y = -0.25;
  if (o.userData.arms) o.userData.arms[1].rotation.z = P3.WAVE();   // waving at the camera
  pScene.add(o); pr.render(pScene, pCam); pScene.remove(o);
  return (cache[key] = pr.domElement.toDataURL('image/png'));
}

// ---------- the book ----------
function render() {
  const all = save.stickers, byKind = {};
  for (const st of all) (byKind[st.k] = byKind[st.k] || []).push(st);
  const caught = Object.keys(byKind).length;
  $('#book-count').textContent = caught === ANIMALS.length ? `You caught all ${ANIMALS.length} sneaky animals! 🏆 Super Sticker Collector!` : `You caught ${caught} of ${ANIMALS.length} sneaky animals`;
  $('#book-grid').innerHTML = ANIMALS.map(a => {
    const list = byKind[a.kind];
    if (!list) return `<div class="sticker locked"><img alt="" src="${portrait({ k: a.kind })}"><div class="st-name">???</div></div>`;
    const last = list[list.length - 1], best = Math.max(...list.map(x => x.s));
    const gold = list.some(x => x.g);
    return `<button class="sticker${gold ? ' gold' : ''}" data-k="${a.kind}">${gold ? '<span class="shadow-badge" title="Caught as the Sneaky Shadow">🦹</span>' : ''}<img alt="${last.n}" src="${portrait(last)}">` +
      `<div class="st-name">${last.n}</div><div class="st-stars">${'⭐'.repeat(best)}</div>` + (list.length > 1 ? `<div class="st-count">×${list.length}</div>` : '') + '</button>';
  }).join('');
  const shadows = all.filter(x => x.g).length;
  if (shadows) $('#book-count').textContent += ` · 🦹 ${shadows} Shadow case${shadows > 1 ? 's' : ''} solved`;
  $('#book-recent').innerHTML = all.length ? all.slice(-12).reverse().map(st => `<span class="crime" title="${st.t}">${st.c} <small>${st.n.split(' ')[0]}</small></span>`).join('') : '<span class="empty">Solve a mystery to get your first sticker!</span>';
  document.querySelectorAll('#book-grid button.sticker').forEach(b => b.onclick = () => {
    const list = byKind[b.dataset.k];
    P3.popup(`<img src="${portrait(list[list.length - 1])}" style="width:150px">`,
      `<b>${list[list.length - 1].n}</b> was caught ${list.length === 1 ? 'once' : list.length + ' times'}!<br>` + list.slice(-6).map(x => `${x.c} ${x.t}`).join('<br>'), 'OK!');
  });
}
// the little "new sticker" picture used in the case-solved popup
const stickerImg = (s, size = 120) => `<img class="win-sticker" style="width:${size}px" src="${portrait({ k: s.a.kind, hat: s.hat, glasses: s.glasses, scarf: s.scarf })}">`;
return { add, portrait, render, stickerImg };
})();
