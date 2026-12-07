// English / Filipino: T(en, fil) picks the text for the chosen language; the garage switch flips window.LANG
window.LANG = (() => { try { return localStorage.getItem('jeepcity-lang') || 'en'; } catch (e) { return 'en'; } })();
window.T = (en, fil) => (window.LANG === 'fil' ? fil : en);
// fixed page text: selector -> Filipino HTML (the English stays in index.html)
window.LANG_STATIC = {
  '#garage .tag': 'Ipasada ang ruta mo mula 5 AM hanggang 9 PM. Isakay ang mga pasahero sa loading zone, ibigay ang tamang sukli, bayaran ang boundary, iuwi ang matitira.',
  '#garage .appeal': 'Ganda ng jeep: <b id="g-appeal"></b>',
  '#g-thanks': '⭐ Salamat po sa pagbili ng full version! Kayo ang nagpapatuloy sa larong ito.',
  '#h-shift': 'Biyahe', '#h-route': 'Ruta', '#h-signs': 'Pintura ng karatula', '#h-design': 'Disenyo ng jeep', '#h-garahe': 'Garahe', '#h-ach': 'Mga tagumpay',
  '#l-sign-side': 'Gilid', '#l-sign-back': 'Likod', '#g-sign-save': 'Ipinta',
  '#h-diesel-t': 'Krudo',
  '#g-full': '🔒 <b>Full version</b> ($5 na download sa itch): ang <b>Probinsya</b> expansion (2.7 km na highway sa palayan papunta sa dagat at sa terminal ng barangay, pamasahe ×1.8), Terminal Express na ruta, panggabing biyahe, sandbox, 6 na disenyo ng jeep, hanggang 5 jeep sa fleet, photo mode, 3 save slot at save backup.',
  '#g-backup-t': '💾 Kusang nagse-save sa browser na ito.', '#g-slots': 'Mga save slot',
  '#start': 'Arangkada!', '#g-reset': '🔄 Bagong laro',
  '#keys-help': '<kbd>W</kbd>/<kbd>↑</kbd> gas · <kbd>S</kbd>/<kbd>↓</kbd> preno at atras · <kbd>A</kbd><kbd>D</kbd>/<kbd>←</kbd><kbd>→</kbd> manibela · <kbd>H</kbd> busina · <kbd>K</kbd> konduktor<br>Sukli: i-click ang barya, o <kbd>1</kbd>–<kbd>5</kbd> tapos <kbd>Enter</kbd>',
  '#ph-hint': '📷 I-drag para tumingin sa paligid', '#ph-save': '💾 I-save ang litrato', '#ph-close': '✕ Isara',
  '#sum-title': 'Tapos na ang araw!',
  '#p-title': '⏸ Pahinga muna', '#p-resume': '▶ Tuloy', '#p-home': '🏠 Uwi na: tapusin na ang biyahe (iuwi ang kita, bayaran ang boundary)', '#p-slots': '💾 Mga save slot',
  '#slots-title': '💾 Mga save slot',
  '#slots-help': 'Kusa ring nagse-save ang laro. Mag-save sa slot para may kopya; mag-load ng kahit anong slot kahit kailan. Kapag nag-load sa gitna ng biyahe, uulitin ang araw na iyon.',
  '#g-export': 'I-backup sa file', '#g-import-t': 'Mag-load ng backup file', '#slots-close': 'Isara',
  '#k-text': 'Sumasabit sa likod at nagbibigay ng tamang sukli sa bawat pasahero para sa iyo.',
  '#k-terms': 'Upa: <b id="k-cost">₱300</b> · Sweldo: <b id="k-wage">₱20 kada minuto</b> ng pagmamaneho. Walang pang-sweldo? Aalis siya.',
  '#k-close': 'Isara',
  '#ch-say': '“Bayad po!”', '#ch-fare-l': 'Pamasahe', '#ch-paid-l': 'bayad', '#ch-reset': 'Ulitin', '#ch-give': 'Ibigay ✓',
  '#tut-skip': 'Laktawan', '#sum-next': 'Sa garahe', '#nextturn': '↑ Diretso', '#kond': '👤 Konduktor', '#k-title': '👤 Konduktor', '#ch-sukli-l': 'Sukli:', '#pad-brake': 'PRENO', '#g-sav-l': 'Ipon',
};
window.applyLang = () => {
  const orig = window.LANG_ORIG || (window.LANG_ORIG = {});
  for (const [sel, fil] of Object.entries(window.LANG_STATIC)) {
    const el = document.querySelector(sel); if (!el) continue;
    if (!(sel in orig)) orig[sel] = el.innerHTML;
    // keep live values (ids inside) by only swapping when the text really differs
    const want = window.LANG === 'fil' ? fil : orig[sel];
    if (el.innerHTML !== want) {
      const keep = {}; el.querySelectorAll('[id]').forEach(c => { keep[c.id] = c.innerHTML; });
      el.innerHTML = want;
      for (const [id, h] of Object.entries(keep)) { const c = el.querySelector('#' + id); if (c) c.innerHTML = h; }
    }
  }
  document.documentElement.lang = window.LANG === 'fil' ? 'fil' : 'en';
};
window.applyLang();
// landmark names stay Filipino inside the game (the voice lines use them); this shows them in English when needed
window.LM = name => (window.LANG === 'fil' ? name : ({ Palengke: 'Market', Simbahan: 'Church', Paaralan: 'School', Basketbolan: 'Basketball court', Palayan: 'Rice fields', Dalampasigan: 'Beach' })[name] || name);
