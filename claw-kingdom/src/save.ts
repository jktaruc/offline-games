import { prizes } from "./prizes";
export const initial = () => ({
  version: 2,
  tokens: 12,
  attempts: 0,
  counts: {} as Record<string, number>,
  practice: false,
});
export type Save = ReturnType<typeof initial>;
export function migrate(raw: unknown): Save {
  const s = initial();
  if (!raw || typeof raw !== "object") return s;
  const value = raw as Partial<Save> & { won?: string[] };
  if (typeof value.version === "number" && value.version > 2)
    throw Error("Newer save");
  const valid = (n?: number) =>
    typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
  if (valid(value.tokens)) s.tokens = value.tokens!;
  if (valid(value.attempts)) s.attempts = value.attempts!;
  s.practice = value.practice === true || !s.tokens;
  for (const { id } of prizes) {
    const n =
      value.version === 1 && Array.isArray(value.won)
        ? value.won.filter((w) => w === id).length
        : value.counts?.[id];
    if (valid(n) && n) s.counts[id] = n;
  }
  return s;
}
export function settle(s: Save, ids: string[], charge: boolean) {
  if (charge) {
    s.attempts++;
    if (!s.practice && s.tokens) s.tokens--;
  }
  for (const id of ids) s.counts[id] = (s.counts[id] || 0) + 1;
  if (!s.tokens) s.practice = true;
}
// A version tag alone does not make the primary copy usable. Check it
// before migration fills invalid fields with a new player's defaults.
function intact(raw: unknown) {
  if (!raw || typeof raw !== "object") return false;
  const s = raw as Partial<Save>;
  if (s.version === 1) return true;
  const count = (x: unknown) =>
    typeof x === "number" && Number.isSafeInteger(x) && x >= 0;
  return (
    s.version === 2 &&
    count(s.tokens) &&
    count(s.attempts) &&
    typeof s.practice === "boolean" &&
    !!s.counts &&
    typeof s.counts === "object" &&
    !Array.isArray(s.counts) &&
    Object.values(s.counts).every(count)
  );
}
export function restore(raw: unknown, backup: unknown): Save {
  // Never open a newer record for writing in this version.
  for (const copy of [raw, backup])
    if (
      copy &&
      typeof copy === "object" &&
      "version" in copy &&
      typeof copy.version === "number" &&
      copy.version > 2
    )
      throw Error("Newer save");
  return migrate(intact(raw) ? raw : intact(backup) ? backup : (raw ?? backup));
}
export async function storage() {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("ronin.claw-kingdom", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("profile");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const reader = db.transaction("profile").objectStore("profile");
  const read = (key: string) =>
    new Promise<unknown>((resolve, reject) => {
      const req = reader.get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  const [raw, backup, stored] = await Promise.all(
    ["career", "backup", "settings"].map(read),
  );
  const data = restore(raw, backup);
  const prefs = {
    volume: 0.5,
    muted: false,
    speed: 1,
    guide: true,
    haptics: false,
    reduce: matchMedia("(prefers-reduced-motion: reduce)").matches,
    contrast: false,
  };
  if (stored && typeof stored === "object")
    for (const key of Object.keys(prefs) as (keyof typeof prefs)[]) {
      const v = Reflect.get(stored, key);
      if (
        typeof v === typeof prefs[key] &&
        (typeof v !== "number" ||
          (Number.isFinite(v) &&
            (key === "speed" ? v >= 0.45 && v <= 1.7 : v >= 0 && v <= 1)))
      )
        Reflect.set(prefs, key, v);
    }
  let lastCareer = JSON.stringify(raw);
  const write = () =>
    new Promise<void>((resolve, reject) => {
      const tx = db.transaction("profile", "readwrite"),
        store = tx.objectStore("profile");
      // IndexedDB serialises read/write transactions. Refuse stale tab
      // snapshots, including an old tab closing its settings dialog.
      const snapshot = structuredClone(data);
      const settings = { ...prefs };
      const current = store.get("career");
      current.onsuccess = () => {
        if (JSON.stringify(current.result) !== lastCareer) {
          tx.abort();
          return;
        }
        store.put(snapshot, "career");
        store.put(snapshot, "backup");
        store.put(settings, "settings");
      };
      tx.oncomplete = () => {
        lastCareer = JSON.stringify(snapshot);
        resolve();
      };
      tx.onabort = () => reject(tx.error);
    });
  return { data, prefs, write };
}
