// Local save with schema versioning. Key 'twe-save'. Explorer saves ('ppark-stamps', 'ppark-v3*') are never touched.
// Each species keeps its own progress record.
export const SAVE_KEY = 'twe-save', SCHEMA = 2;
const blank = () => ({
  schema: SCHEMA, created: Date.now(), current: 'cockatoo', mode: 'free',
  settings: { preset: null, time: null, weather: 'calm', assist: true, meters: false, sens: 1, lefty: false, updown: false, reduced: false, subtitles: true,
    audio: { master: 0.8, ambience: 0.7, effects: 0.8, calls: 0.8 } },
  species: {},                      // id -> { pos:[x,y,z], yaw, state, site, stage, skills:{}, discoveries:[], records:{}, flights, distance }
  achievements: [], encyclopedia: [], photos: 0, tutorials: {},
});
// migrations[n] upgrades a save from schema n to n+1
const migrations = {
  0: s => ({ ...blank(), ...s, schema: 1 }),                                  // pre-release drafts had no schema field
  1: s => { s.settings = { ...blank().settings, ...s.settings }; for (const v of Object.values(s.species || {})) { v.records ||= {}; v.skills ||= {}; } s.schema = 2; return s; },
};
export function migrate(s) {
  if (!s || typeof s !== 'object') return blank();
  let v = Number.isInteger(s.schema) ? s.schema : 0;
  while (v < SCHEMA) { const m = migrations[v]; if (!m) return blank(); s = m(s); v = s.schema; }
  if (v > SCHEMA) return s;                                                   // from a newer build: keep as is
  return s;
}
export function loadSave() { try { return migrate(JSON.parse(localStorage.getItem(SAVE_KEY) || 'null')); } catch { return blank(); } }
export function writeSave(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); return true; } catch { return false; } }
export function speciesRecord(s, id) { return (s.species[id] ||= { stage: 'Adult', skills: {}, discoveries: [], records: {}, flights: 0, distance: 0 }); }
export function exportSave(s) {
  const blob = new Blob([JSON.stringify(s, null, 1)], { type: 'application/json' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `through-wild-eyes-save-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function importSave(file) {
  return file.text().then(t => { const s = migrate(JSON.parse(t)); if (!s.species || !s.settings) throw new Error('Not a Through Wild Eyes save'); writeSave(s); return s; });
}
export function resetSave() { try { localStorage.removeItem(SAVE_KEY); } catch { } }
