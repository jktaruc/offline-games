// Detective Pip 3D — title screen and switching between the two modes.
(() => {
'use strict';
const { $, save } = P3;
const screens = ['s-title', 's-myst', 's-find', 's-book'];
function show(id) {
  screens.forEach(s => { $('#' + s).hidden = s !== id; });
  $('#home').hidden = id === 's-title';
  $('#toast').hidden = true;
}
// the title floats over the park island, slowly turning
const titleMode = { scene: FIND3.scene, update: dt => { P3.cam.az += dt * 0.08; } };
function showTitle() {
  show('s-title');
  if (window.speechSynthesis) speechSynthesis.cancel();
  $('#pop').hidden = true;
  const r = D2.rankFor(save.solved);
  $('#rank').textContent = `${r[2]} ${r[1]} · ⭐ ${save.stars}`;
  $('#myst-sub').textContent = save.solved ? `Case #${save.level}` : 'Solve a case!';
  $('#book-sub').textContent = `${new Set((save.stickers || []).map(x => x.k)).size} of 10 caught`;
  $('#find-sub').textContent = save.findLevel > 1 ? `Level ${save.findLevel}` : 'Spot the sneaky one!';
  P3.cam.lim = { az: [-Infinity, Infinity], pol: [0.35, 1.3], r: [9, 75] };
  P3.setRig({ az: 0.6, pol: 0.95, r: 58, focus: new THREE.Vector3(0, 0, 0) });
  P3.onTap(() => {}); P3.onHover(null); P3.setMode(titleMode); Music.play('myst');
}
$('#go-myst').onclick = () => { P3.sfx(520, 0.08); show('s-myst'); MYST3.enter(); };
$('#go-find').onclick = () => { P3.sfx(520, 0.08); show('s-find'); FIND3.enter(); };
$('#home').onclick = () => { P3.sfx(520, 0.08); showTitle(); };
$('#go-book').onclick = () => { P3.sfx(520, 0.08); show('s-book'); STICKERS.render(); };
$('#zi').onclick = () => P3.zoom(0.75); $('#zo').onclick = () => P3.zoom(1.33);
$('#rl').onclick = () => P3.spin(0.6); $('#rr').onclick = () => P3.spin(-0.6);
const soundBtn = () => { $('#sound').textContent = save.sound ? '🔊' : '🔇'; $('#voice').classList.toggle('off', !save.voice); };
$('#voice').onclick = () => { save.voice = !save.voice; P3.persist(); soundBtn(); if (save.voice) P3.say('Okay! I will read everything out loud.'); else if (window.speechSynthesis) speechSynthesis.cancel(); };
$('#sound').onclick = () => { save.sound = !save.sound; P3.persist(); soundBtn(); save.sound ? Music.start() : Music.stop(); };
addEventListener('pointerdown', () => { if (save.sound && !P3.QA) Music.start(); }, true);   // music starts on the first tap
soundBtn();
// Pip, the detective dog (modelled in Blender), on the title and next to his hints
const pipPic = STICKERS.portrait({ k: 'Pip' });
$('#pip-img').src = pipPic; document.querySelectorAll('.pip-face').forEach(i => { i.src = pipPic; });
P3.resize(); showTitle(); P3.frame();
window.MAIN3 = { show, showTitle };
})();
