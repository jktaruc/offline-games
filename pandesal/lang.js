// English / Filipino: T(en, fil) picks the text for the chosen language (the 🌐 switch comes in slice 4)
window.LANG = (() => { try { return localStorage.getItem('pandesal-lang') || 'en'; } catch (e) { return 'en'; } })();
window.T = (en, fil) => (window.LANG === 'fil' ? fil : en);
// fixed page text: selector -> Filipino HTML (the English stays in index.html)
window.LANG_STATIC = {
  '#title .tag': 'Alas-singko ng umaga. Isabit ang mainit na pandesal sa mga gate bago sumikat ang araw.',
  '#t-sav-l': 'Ipon', '#h-sav-l': 'Ipon',
  '#gentle-l': 'Banayad: hihinto ang orasan sa 5:45, mainit pa rin ang tinapay, may arrow na tuturo ng daan',
  '#load-title': '🥖 Sa panaderya', '#load-go': 'Ikarga at padyak na!', '#shop-title': '🛒 Tindahan', '#p-quit-l': 'Balik sa simula (uulitin ang araw)',
  '#title .help.keys-only': '<kbd>W</kbd>/<kbd>↑</kbd> padyak · <kbd>S</kbd>/<kbd>↓</kbd> preno · <kbd>A</kbd><kbd>D</kbd>/<kbd>←</kbd><kbd>→</kbd> liko · <kbd>P</kbd> pahinga<br><kbd>Space</kbd> sigaw ng “Pandesaaal!” · Dahan-dahan sa gate na may karatula at kusang maisasabit ang supot.',
  '#title .help.touch-only': 'Kaliwang hinlalaki: itulak pataas para pumadyak, kaliwa/kanan para lumiko, hilahin pababa o bitawan para magpreno. 🔔 para sumigaw ng “Pandesaaal!”. Dahan-dahan sa gate na may karatula at kusang maisasabit ang supot.',
  '#start': 'Tara, padyak!', '#sum-next': 'Sunod na araw', '#p-title': '⏸ Pahinga muna', '#p-resume': '▶ Tuloy',
};
window.applyLang = () => {
  const orig = window.LANG_ORIG || (window.LANG_ORIG = {});
  for (const [sel, fil] of Object.entries(window.LANG_STATIC)) {
    const el = document.querySelector(sel); if (!el) continue;
    if (!(sel in orig)) orig[sel] = el.innerHTML;
    el.innerHTML = window.LANG === 'fil' ? fil : orig[sel];
  }
  document.documentElement.lang = window.LANG === 'fil' ? 'fil' : 'en';
};
