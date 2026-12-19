// Simulation time is measured in game minutes. The world advances only while
// playing a mode with needs, one game minute per half-second. All rates are tuning.
const foodTypes = {
  seed: {
    name: "Seed pods",
    action: "Crack seeds",
    food: 46,
    water: 2,
    renewal: 240,
    hours: "day",
    color: 0xffc35a,
  },
  berries: {
    name: "Wild berries",
    action: "Eat berries",
    food: 28,
    water: 26,
    renewal: 300,
    color: 0xed6044,
  },
  nectar: {
    name: "Gum blossom",
    action: "Sip nectar",
    food: 36,
    water: 32,
    renewal: 180,
    hours: "night",
    color: 0xffb9cb,
  },
  fruit: {
    name: "Ripe figs",
    action: "Eat figs",
    food: 43,
    water: 21,
    renewal: 300,
    color: 0xa56992,
  },
};
// Fictional resources anchored to the 24 authored branches, never inferred
// botanical identifications. The playable season is fixed for this benchmark.
const forageSites = [
  ...[0, 2, 5, 10, 16, 19].map((id) => ({ id, kind: "seed" })),
  ...[3, 8, 14, 21].map((id) => ({ id, kind: "berries" })),
  ...[1, 4, 7, 11, 13, 18, 22].map((id) => ({ id, kind: "nectar" })),
  ...[6, 9, 12, 17, 20].map((id) => ({ id, kind: "fruit" })),
];
const limit = (value, min, max) => Math.max(min, Math.min(value, max));
function validNumber(n, fallback, max = 1e8) {
  return Number.isFinite(n) && n >= 0 && n <= max ? n : fallback;
}
function validBranch(n, fallback) {
  return Number.isInteger(n) && n >= 0 && n < 24 ? n : fallback;
}
class LivingWorld {
  constructor(data) {
    this.minutes = Math.floor(validNumber(data?.minutes, 0));
    this.slots = {};
    this.ready = {};
    for (const site of forageSites) {
      const until = validNumber(
        data?.ready?.[site.id],
        0,
        this.minutes + foodTypes[site.kind].renewal,
      );
      if (until > this.minutes) this.ready[site.id] = until;
    }
    for (const id of ["cockatoo", "fox", "duck"]) {
      const s = data?.slots?.[id];
      if (!s || typeof s !== "object") continue;
      const seen = Array.isArray(s.seen) ? s.seen.filter((n) => validBranch(n, null) !== null) : [];
      this.slots[id] = {
        branch: id === "duck" && s.branch > 4 ? 0 : validBranch(s.branch, id === "fox" ? 1 : 0),
        food: validNumber(s.food, 54, 100),
        water: validNumber(s.water, 72, 100),
        energy: validNumber(s.energy, 87, 100),
        pollen:
          id === "fox" && forageSites.some((f) => f.id === s.pollen && f.kind === "nectar")
            ? s.pollen
            : null,
        pollinated: Math.floor(validNumber(s.pollinated, 0)),
        seen: [...new Set(seen)],
        meals: Math.floor(validNumber(s.meals, 0)),
      };
      if (id === "duck") {
        const slot = this.slots[id];
        if (
          Array.isArray(s.pond) &&
          s.pond.length === 3 &&
          s.pond.every(Number.isFinite) &&
          Math.abs(s.pond[2]) <= Math.PI
        )
          slot.pond = s.pond.slice();
        slot.beds = {};
        for (let i = 0; i < 5; i++) {
          const until = Math.floor(validNumber(s.beds?.[i], 0, this.minutes + 120));
          if (until > this.minutes) slot.beds[i] = until;
        }
      }
    }
  }
  snapshot() {
    return { minutes: this.minutes, slots: this.slots, ready: this.ready };
  }
  get hour() {
    return Math.floor(this.minutes / 60) % 24;
  }
  get light() {
    return this.hour >= 6 && this.hour < 18
      ? "day"
      : this.hour >= 18 && this.hour < 20
        ? "dusk"
        : "night";
  }
  get active() {
    return this.species.schedule === (this.light === "day" ? "day" : "night");
  }
  get time() {
    return [this.hour, this.minutes % 60].map((x) => String(x).padStart(2, "0")).join(":");
  }
  select(species) {
    this.species = species;
    if (!this.slots[species.id]) {
      // Introduce a new animal at the start of a suitable activity window.
      const wake = species.schedule === "night" ? 18 * 60 : 7 * 60;
      this.minutes += (wake - (this.minutes % 1440) + 1440) % 1440;
      this.slots[species.id] = {
        branch: species.start,
        food: 54,
        water: 72,
        energy: 87,
        pollen: null,
        seen: [],
        meals: 0,
        pollinated: 0,
      };
    }
    this.animal = this.slots[species.id];
    return this.animal.branch;
  }
  available(site, profile = this.species) {
    const type = foodTypes[site.kind];
    return (
      profile.diet.includes(site.kind) &&
      !(this.ready[site.id] > this.minutes) &&
      (!type.hours || type.hours === (this.light === "day" ? "day" : "night"))
    );
  }
  visit(branch) {
    this.animal.branch = branch;
    if (!this.animal.seen.includes(branch)) this.animal.seen.push(branch);
  }
  step(rest, powered, pressure = 1, efficiency = 1) {
    this.minutes++;
    const s = this.animal,
      rates = this.species.needs;
    const cost = powered ? 1.45 : rest ? 0.28 : 0.78;
    s.food = Math.max(0, s.food - cost * rates.food * pressure);
    s.water = Math.max(0, s.water - cost * rates.water * pressure);
    const fatigue = (this.active ? 1 : 1.28) * (Math.min(s.food, s.water) < 20 ? 1.35 : 1);
    s.energy = limit(
      s.energy +
        (rest ? 0.58 : -(powered ? rates.flap : rates.glide * efficiency) * fatigue * pressure),
      0,
      100,
    );
  }
  feed(branch, rich = false) {
    if (branch !== this.animal.branch) return null;
    const site = forageSites.find((f) => f.id === branch);
    if (!site || !this.available(site)) return null;
    const type = foodTypes[site.kind],
      s = this.animal;
    this.ready[branch] = this.minutes + type.renewal / (rich ? 2 : 1);
    s.food = Math.min(100, s.food + type.food + (rich ? 14 : 0));
    s.water = Math.min(100, s.water + type.water);
    s.energy = Math.min(100, s.energy + 12);
    s.meals++;
    if (site.kind === "nectar") {
      const carried = s.pollen !== null && s.pollen !== branch;
      s.pollen = branch;
      if (carried) s.pollinated++;
      return carried ? "Blossom pollinated · Nectar sipped" : "Nectar sipped · Carrying pollen";
    }
    return type.name + " · Fed and refreshed";
  }
  drink() {
    this.animal.water = 100;
  }
  sleep() {
    // Deliberate time skip, never charge a player for closing the page.
    const wake = this.species.schedule === "night" ? 18 * 60 : 6 * 60;
    this.minutes += this.active ? 30 : (wake - (this.minutes % 1440) + 1440) % 1440;
    this.animal.energy = 100;
  }
}
if (typeof module !== "undefined") module.exports = { LivingWorld, forageSites, foodTypes };
