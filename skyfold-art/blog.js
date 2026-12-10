// Skyfold battle log: a small chat-style panel (bottom left). Lines per kind and colour, the last 50 kept, fades when idle.
// L toggles it (a small button on touch); the choice is saved. When the game is paused the panel stays open and scrolls.
window.BLOG = (() => {
  const KEY = 'skyfold-blog', MAX = 50, IDLE = 7;
  let on = true; try { on = localStorage.getItem(KEY) !== '0'; } catch (e) { /* private mode */ }
  const el = document.createElement('div'); el.id = 'blog'; el.setAttribute('aria-live', 'off');
  const btn = document.createElement('button'); btn.id = 'tlog'; btn.textContent = 'Log'; btn.setAttribute('aria-label', 'Battle log on or off');
  let idle = 0, pinned = true;
  const add = (kind, text) => {
    const d = document.createElement('div'); d.className = 'bl ' + kind; d.textContent = text; el.appendChild(d);
    while (el.children.length > MAX) el.removeChild(el.firstChild);
    if (pinned) el.scrollTop = el.scrollHeight; idle = 0; el.classList.remove('idle');
  };
  const sync = () => { el.hidden = !on; btn.classList.toggle('off', !on); };
  const set = v => { on = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { /* ignore */ } sync(); };
  el.addEventListener('scroll', () => { pinned = el.scrollTop + el.clientHeight >= el.scrollHeight - 6; idle = 0; el.classList.remove('idle'); });
  btn.addEventListener('click', e => { e.stopPropagation(); set(!on); });
  btn.addEventListener('pointerdown', e => e.stopPropagation());
  addEventListener('keydown', e => { if (e.code === 'KeyL' && !e.repeat && !e.ctrlKey && !e.metaKey && !/INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) set(!on); });
  const mount = () => { document.body.appendChild(el); document.body.appendChild(btn); sync(); };
  if (document.body) mount(); else addEventListener('DOMContentLoaded', mount);
  // every frame: fade after a few quiet seconds (never while paused, so it can be read and scrolled)
  const tick = (dt, paused) => { idle += dt; el.classList.toggle('idle', !paused && idle > IDLE); el.classList.toggle('open', !!paused); };
  const nm = m => (m && m.T && m.T.name) || 'Monster';
  const ev = e => {
    switch (e.type) {
      case 'hit': {
        const mod = e.mod === 'weak' ? ' - weak!' : e.mod === 'resist' ? ' - resisted' : '';
        add(e.mod === 'weak' ? 'weak' : e.mod === 'resist' ? 'resist' : e.crit ? 'crit' : 'dealt', `${e.crit ? 'Crit! ' : ''}You hit ${nm(e.m)} for ${e.dmg}${mod}`); break;
      }
      case 'kill': add('kill', `${nm(e.m)} defeated. +${e.exp} EXP, +${e.jexp} Job EXP`); break;
      case 'hurt': add('hurt', `${nm(e.m)} hits you for ${e.dmg}`); break;
      case 'fallHurt': add('hurt', `You took ${e.dmg} fall damage${e.ko ? ' and were knocked down' : ''}`); break;
      case 'dodged': add('dodge', `You dodged ${nm(e.m)}`); break;
      case 'miss': add('resist', `Miss! ${nm(e.m)} evaded your ${e.sk.name}`); break;
      case 'mobMiss': add('dodge', `${nm(e.m)} misses you`); break;
      case 'cast': add('skill', `You used ${e.sk.name}`); break;
      case 'levelUp': add('level', `Level up! Base level ${e.lv}`); break;
      case 'jobUp': add('level', `Job level ${e.jlv}${e.skills && e.skills.length ? '. New skill: ' + e.skills.join(', ') : ''}`); break;
      case 'faint': add('hurt', 'You fainted...'); break;
      case 'wake': { const l = e.lost || {}; add('status', `You wake up. Lost ${l.exp || 0} EXP and ${l.glints || 0} Glints. Weakened for a few seconds (damage -25%)`); break; }
      case 'potion': add('item', `Potion: +${e.n} ${e.hp ? 'HP' : 'SP'}`); break;
      case 'sit': add('status', 'Resting: HP and SP recover faster'); break;
      case 'rareDrop': add('rare', 'Something rare dropped!'); break;
    }
  };
  return { add, ev, tick, set, isOn: () => on };
})();
