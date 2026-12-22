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
export async function storage() {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("ronin.claw-kingdom", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("profile");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const read = (key: string) =>
    new Promise<unknown>((resolve, reject) => {
      const req = db.transaction("profile").objectStore("profile").get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  const raw = await read("career");
  const data = migrate(
    raw && typeof raw === "object" && "version" in raw
      ? raw
      : await read("backup"),
  );
  const prefs = {
    volume: 0.5,
    muted: false,
    speed: 1,
    guide: true,
    haptics: false,
    reduce: matchMedia("(prefers-reduced-motion: reduce)").matches,
    contrast: false,
  };
  const stored = await read("settings");
  if (stored && typeof stored === "object")
    for (const key of Object.keys(prefs) as (keyof typeof prefs)[]) {
      const v = Reflect.get(stored, key);
      if (
        typeof v === typeof prefs[key] &&
        (typeof v !== "number" || (Number.isFinite(v) && v >= 0 && v < 2))
      )
        Reflect.set(prefs, key, v);
    }
  const write = () =>
    new Promise<void>((resolve, reject) => {
      const tx = db.transaction("profile", "readwrite"),
        store = tx.objectStore("profile");
      store.put(data, "career");
      store.put(data, "backup");
      store.put(prefs, "settings");
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
  return { data, prefs, write };
}
