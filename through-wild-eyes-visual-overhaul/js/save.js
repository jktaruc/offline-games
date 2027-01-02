// Local save with schema versioning. Key 'twe-visual-overhaul-save'. Explorer saves ('ppark-stamps', 'ppark-v3*') are never touched.
// Each species keeps its own progress record.
// Capture the storage boundary once. A stale pagehide from a guest document
// must never start writing to the personal profile during navigation.
const guest = globalThis.TWE?.exhibit === true;
let session = null;
export const SAVE_KEY = 'twe-visual-overhaul-save', SCHEMA = 5;
const blank = () => ({
  schema: SCHEMA, created: Date.now(), current: 'cockatoo', mode: 'free',
  settings: { preset: null, time: null, weather: 'changing', assist: true, freeNeeds: false, timeFlow: false, intensity: 'normal', sens: 1, lefty: false, updown: false, reduced: false, subtitles: true,
    narrate: true, audio: { master: 0.8, music: 0.65, narration: 0.95, ambience: 0.7, effects: 0.8, calls: 0.8 } },
  species: {},                      // id -> { pos:[x,y,z], yaw, state, site, stage, skills:{}, discoveries:[], records:{}, flights, distance }
  achievements: [], encyclopedia: [], codex: [], photos: 0, tutorials: {},
});
// migrations[n] upgrades a save from schema n to n+1
const migrations = {
  0: s => ({ ...blank(), ...s, schema: 1 }),                                  // pre-release drafts had no schema field
  1: s => { s.settings = { ...blank().settings, ...s.settings }; for (const v of Object.values(s.species || {})) { v.records ||= {}; v.skills ||= {}; } s.schema = 2; return s; },
  // 2 → 3: the "show energy" switch becomes Free Roam needs; per-species stats and story progress
  2: s => { const st = s.settings || {}; st.freeNeeds = !!st.meters; delete st.meters; st.timeFlow ??= false; st.intensity ??= 'normal'; s.settings = { ...blank().settings, ...st };
    for (const v of Object.values(s.species || {})) { v.stats ||= { feeds: 0, drinks: 0, pollinated: 0, closeCalls: 0 }; v.story ||= {}; v.food ||= []; }
    s.schema = 3; return s; },
  // 3 → 4: Life Story progress, field notes, mastery stats
  3: s => { s.codex ||= []; for (const v of Object.values(s.species || {})) { v.life ||= { gen: 1, chapter: 0, done: [] }; v.stats ||= {}; v.stats.perches ||= 0; v.stats.roofs ||= []; v.stats.dawnHome ||= 0; v.kmXP ||= Math.floor((v.distance || 0) / 1000); } s.schema = 4; return s; },
  // 4 → 5: Phase 5 weather. "Calm" was the old default, so it becomes the new default "Changing" (storms roll in);
  // a player who chose Breezy or Windy keeps it. Camp disturbance count.
  4: s => { s.settings ||= {}; if (!s.settings.weather || s.settings.weather === 'calm') s.settings.weather = 'changing'; for (const v of Object.values(s.species || {})) { v.stats ||= {}; v.stats.campLifts ||= 0; } s.schema = 5; return s; },
};
export function migrate(s) {
  if (!s || typeof s !== 'object') return blank();
  let v = Number.isInteger(s.schema) ? s.schema : 0;
  while (v < SCHEMA) { const m = migrations[v]; if (!m) return blank(); s = m(s); v = s.schema; }
  if (v > SCHEMA) return s;                                                   // from a newer build: keep as is
  // fill in any settings a save is missing (a hand-edited or partly written save must not stop the game starting)
  // Respect an explicit opt-out from the previous station's dusk cue.
  // An existing mixer preference always wins, including a level of zero.
  if (s.settings?.riverMusic===false && s.settings.audio?.music==null)
    s.settings.audio={...s.settings.audio,music:0};
  const d = blank().settings; s.settings = { ...d, ...(s.settings || {}) }; s.settings.audio = { ...d.audio, ...(s.settings.audio || {}) };
  for (const key of Object.keys(d.audio)) {
    const value = s.settings.audio[key];
    s.settings.audio[key] = Number.isFinite(value) ? Math.max(0,Math.min(1,value)) : d.audio[key];
  }
  s.species ||= {}; s.tutorials ||= {}; s.codex ||= [];
  return s;
}
export function loadSave() {
  if (guest) {
    if (session !== null) return migrate(JSON.parse(session));
    const fresh = blank();
    fresh.current = 'flyingfox';
    fresh.settings.tips = false;
    return fresh;
  }
  try { return migrate(JSON.parse(localStorage.getItem(SAVE_KEY) || 'null')); } catch { return blank(); } }
export function writeSave(s) {
  if (guest) { session = JSON.stringify(s); return true; }
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); return true; } catch { return false; } }
export function speciesRecord(s, id) {          // always returns a complete record, whatever an older or imported save held
  const r = (s.species[id] ||= {}); r.stage ||= 'Adult'; r.skills ||= {}; r.discoveries ||= []; r.records ||= {}; r.flights ||= 0; r.distance ||= 0;
  r.stats ||= {}; for (const k of ['feeds', 'drinks', 'pollinated', 'closeCalls', 'perches', 'dawnHome', 'campLifts']) r.stats[k] ||= 0; r.stats.roofs ||= []; r.story ||= {}; r.food ||= [];
  if (!r.life || typeof r.life!=='object' || Array.isArray(r.life)) r.life={};
  if (!Number.isSafeInteger(r.life.gen) || r.life.gen<1) r.life.gen=1;
  if (!Number.isSafeInteger(r.life.chapter) || r.life.chapter<0) r.life.chapter=0;
  if (!Array.isArray(r.life.done)) r.life.done=[];
  if (r.life.lines!=null && (!Number.isSafeInteger(r.life.lines)||r.life.lines<0)) r.life.lines=0;
  r.kmXP ||= 0; s.codex ||= []; return r;
}
export function exportSave(s) {
  if (guest) return;
  const blob = new Blob([JSON.stringify(s, null, 1)], { type: 'application/json' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `twe-visual-overhaul-save-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export async function importSave(file) {
  if (guest) throw Error('Imports are unavailable during guest play');
  const data = JSON.parse(await file.text());
  if (!data || !data.species || Array.isArray(data.species) || typeof data.species !== 'object'
      || !data.settings || !Number.isInteger(data.schema) || data.schema < 0 || data.schema > SCHEMA) {
    throw Error('Choose a V3 or Visual Overhaul Preview save');
  }
  const s = migrate(data);
  if (!writeSave(s)) throw Error('Storage is full or disabled');
  return s;
}
export function resetSave() { if (guest) { session = null; return; } try { localStorage.removeItem(SAVE_KEY); } catch { } }
