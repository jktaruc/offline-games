// English / Filipino: T(en, fil) picks the text for the chosen language (the 🌐 switch comes in slice 4)
window.LANG = (() => { try { return localStorage.getItem('pandesal-lang') || 'en'; } catch (e) { return 'en'; } })();
window.T = (en, fil) => (window.LANG === 'fil' ? fil : en);
// fixed page text: selector -> Filipino HTML (the English stays in index.html)
window.LANG_STATIC = {
  '#title .tag': 'Alas-singko ng umaga. Isabit ang mainit na pandesal sa mga gate bago sumikat ang araw.',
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
