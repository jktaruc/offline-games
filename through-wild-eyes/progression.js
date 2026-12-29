// The field journal is available on the title screen, before WebGL or world data.
const difficulties = {
  relaxed: ["Relaxed", "Gentle needs. No health loss or forced return."],
  normal: ["Normal", "Watch the weather. A long shortage costs health."],
  challenging: ["Challenging", "Faster depletion and more exposure outside shelter."],
  realistic: ["Realistic", "Strongest activity and weather costs. Game estimates only."],
};
const habitatAreas = [
  ["Hillside", [0, 3, 16, 20]],
  ["Riverbank", [1, 14, 22]],
  ["Far shore", [11, 12, 13, 23]],
  ["High lawn", [4, 10, 18, 19, 21]],
  ["Eastern grove", [5, 6, 8, 17]],
  ["Gate gardens", [2, 7, 9, 15]],
];
// Tree routes share LifeStory. Duck uses RiverJourney.
const storySpecies = ["cockatoo", "fox"];
const fieldSpecies = [...storySpecies, "duck"];
const countOf = (n) => (Number.isFinite(n) && n >= 0 && n <= 1e9 ? n : 0);

class FieldJournal {
  constructor(data, world, adventures) {
    this.version = 1;
    for (const id of fieldSpecies) {
      const prior = data?.[id],
        legacy = world?.slots?.[id];
      const known = prior?.sites ?? legacy?.seen;
      this[id] = {
        sites: Array.isArray(known)
          ? [...new Set(known.filter((x) => Number.isInteger(x) && x >= 0 && x < 24))]
          : [],
        glide: countOf(prior?.glide),
        ...(id === "duck" ? { swim: countOf(prior?.swim), family: prior?.family === true } : {}),
        flights: countOf(prior?.flights),
        meals: countOf(prior?.meals ?? legacy?.meals),
        drinks: countOf(prior?.drinks),
        calls: countOf(prior?.calls),
        pollen: countOf(prior?.pollen ?? legacy?.pollinated),
        adventures: countOf(prior?.adventures ?? adventures?.[id]?.round),
        life: prior?.life ?? null,
        survival: Object.fromEntries(
          Object.keys(difficulties).map((key) => [key, prior?.survival?.[key] ?? null]),
        ),
      };
    }
  }
  visit(id, site, landing) {
    const a = this[id];
    if (!a.sites.includes(site)) a.sites.push(site);
    if (landing) a.flights++;
  }
  skills(id) {
    const a = this[id];
    if (id === "duck")
      return [
        ["Paddle", Math.floor(a.swim), 250, "m"],
        ["Water landing", a.flights, 5, "splashdowns"],
        ["Dabble", a.meals, 5, "meals"],
      ];
    return [
      ["Glide", Math.floor(a.glide), 800, "m"],
      [id === "fox" ? "Branch grip" : "Perching", a.flights, 12, "landings"],
      ["Foraging", a.meals, 8, "meals"],
      id === "fox"
        ? ["Pollination", a.pollen, 4, "transfers"]
        : ["Flock calls", a.calls, 2, "calls"],
    ];
  }
  // Learning to glide saves at most 6% of gliding energy in progression modes.
  efficiency(id) {
    return 1 - 0.06 * Math.min(1, this[id].glide / 800);
  }
  areas(id) {
    return habitatAreas
      .filter(([, sites]) => sites.some((n) => this[id].sites.includes(n)))
      .map(([title]) => title);
  }
  achievements(id) {
    const a = this[id];
    if (id === "duck")
      return [
        ["First splashdown", a.flights >= 1],
        ["First dabble", a.meals >= 1],
        ["Family fed", a.family],
        ["First crossing", a.adventures >= 1],
        ["Four river trails", a.adventures >= 4],
        ["Safe waters", Object.values(a.survival).some(s => s?.best >= 1)],
        ["In your wake", a.life?.round >= 1],
        ["River explorer", a.sites.length === 5],
        ["Species mastery", this.skills(id).every(([, n, goal]) => n >= goal)],
      ];
    return [
      ["First landing", a.flights >= 1],
      [id === "fox" ? "River skim" : "Bank visit", a.drinks >= 1],
      ["Trail finisher", a.adventures >= 1],
      ["All six habitats", this.areas(id).length === habitatAreas.length],
      ["Safe return", Object.values(a.survival).some((s) => s?.best >= 1)],
      ["Next generation", a.life?.round >= 1],
      ["Species mastery", this.skills(id).every(([, n, target]) => n >= target)],
    ];
  }
}

// Accept only the project's complete v2 exports. Validate embedded world and
// route state before asking whether to replace a local record.
function readBackup(text) {
  const invalid = () => {
    throw new Error("Invalid Through Wild Eyes backup");
  };
  if (typeof text !== "string" || text.length > 131072) invalid();
  const obj = JSON.parse(text);
  const record = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  const integer = (v, max = 1e8) => Number.isInteger(v) && v >= 0 && v <= max;
  const sites = (a) => Array.isArray(a) && a.length <= 24 && a.every((n) => integer(n, 23));
  const numeric = (n) => Number.isFinite(n) && n >= 0 && n <= 1e9;
  const p = obj?.prefs;
  if (
    obj?.game !== "through-wild-eyes" ||
    obj.version !== 2 ||
    !record(p) ||
    !fieldSpecies.includes(p.animal) ||
    !integer(p.quality, 3) ||
    (p.lessons !== undefined && !integer(p.lessons,7)) ||
    (p.simple !== undefined && typeof p.simple !== "boolean") ||
    !numeric(p.sensitivity) ||
    p.sensitivity < 0.5 ||
    p.sensitivity > 1.6 ||
    !["sound", "left", "reduced", "living", "adventure"].every((k) => typeof p[k] === "boolean") ||
    !["", "life", "survival"].includes(p.extraMode) ||
    !Object.hasOwnProperty.call(difficulties, p.difficulty) ||
    obj.adventures?.version !== 1 ||
    obj.progression?.version !== 1
  )
    invalid();
  function checkWorld(w, id) {
    if (
      !record(w) ||
      !integer(w.minutes) ||
      !record(w.slots) ||
      !record(w.ready) ||
      (id && !w.slots[id])
    )
      invalid();
    for (const key of Object.keys(w.ready))
      if (!integer(Number(key), 23) || !integer(w.ready[key], 1e8 + 300)) invalid();
    for (const [key, s] of Object.entries(w.slots)) {
      if (key === "duck" && record(s)) {
        if (!integer(s.branch, 4) || !Array.isArray(s.seen) || !s.seen.every((x) => integer(x, 4)))
          invalid();
        if (
          s.beds !== undefined &&
          (!record(s.beds) ||
            Object.entries(s.beds).some(
              ([i, n]) => !integer(Number(i), 4) || !integer(n, 1e8 + 120),
            ))
        )
          invalid();
        if (
          s.pond !== undefined &&
          (!Array.isArray(s.pond) ||
            s.pond.length !== 3 ||
            !s.pond.every(Number.isFinite) ||
            s.pond[0] < 121 || s.pond[0] > 517 || s.pond[1] < 31 || s.pond[1] > 351 ||
            Math.abs(s.pond[2]) > Math.PI)
        )
          invalid();
      }
      if (
        !fieldSpecies.includes(key) ||
        !record(s) ||
        !integer(s.branch, 23) ||
        !sites(s.seen) ||
        ![s.food, s.water, s.energy].every((v) => numeric(v) && v <= 100) ||
        !integer(s.meals) ||
        !integer(s.pollinated) ||
        !(s.pollen === null || integer(s.pollen, 23))
      )
        invalid();
    }
  }
  function route(r, id, max) {
    if (r == null) return;
    if (!record(r) || !integer(r.round)) invalid();
    if (r.index === undefined) {
      if (Object.keys(r).length !== 1) invalid();
      return;
    }
    if (r.variant !== undefined && !integer(r.variant, 2)) invalid();
    if (!integer(r.index, max) || ![r.seconds, r.distance, r.gliding].every(numeric)) invalid();
    checkWorld(r.world, id);
  }
  if (obj.world !== undefined) checkWorld(obj.world);
  for (const id of fieldSpecies) {
    const a = obj.progression[id];
    // Older v2 exports predate the optional duck record.
    if (id === "duck") {
      if (a === undefined && p.animal !== "duck" && !obj.world?.slots?.duck && obj.adventures.duck == null) continue;
      if (a?.family !== undefined && typeof a.family !== "boolean") invalid();
      if (!numeric(a?.swim) || !Array.isArray(a.sites) || !a.sites.every((x) => integer(x, 4)))
        invalid();
    }
    if (
      !record(a) ||
      !sites(a.sites) ||
      !record(a.survival) ||
      ![a.flights, a.meals, a.drinks, a.calls, a.pollen, a.adventures].every((n) =>
        integer(n, 1e9),
      ) ||
      !numeric(a.glide)
    )
      invalid();
    route(obj.adventures[id], id, id === "duck" ?
      [3,3,4,4][(obj.adventures.duck?.round || 0) % 4] : 6);
    route(a.life, id, 9);
    for (const key of Object.keys(difficulties)) {
      const s = a.survival[key];
      if (s === null) continue;
      if (
        !record(s) ||
        !integer(s.days) ||
        !integer(s.best) ||
        s.best < s.days ||
        !integer(s.camp, id === "duck" ? 4 : 23) ||
        ![s.seconds, s.distance, s.health, s.security].every(numeric) ||
        s.health > 100 ||
        s.security > 100 ||
        ![s.fed, s.drank].every((v) => typeof v === "boolean")
      )
        invalid();
      checkWorld(s.world, id);
    }
  }
  return obj;
}
if (typeof module !== "undefined") module.exports = { FieldJournal, readBackup, difficulties };
