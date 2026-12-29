// River journeys share the route HUD and journal, but use wet positions and
// the player's real paddle trail. Patches, hazards and age changes are fiction.
const riverNames = ["Bend", "Pool", "Inlet", "Far bank", "Reed bed"];
const waterTask = {
  meal: ["Dabble", "Dip your bill to reach underwater plants."],
  paddle: ["Paddle", "Follow the arrow or tap to paddle. Steer to take over."],
  fly: ["Splash down", "Take off on open water. Tap the arrow in flight to land at the patch."],
  nest: ["Gather your two", "Call the ducklings out of cover. They will swim in your wake."],
  guide: ["Lead both", "Stay on the water. Let both ducklings catch up."],
  share: ["Feed both", "Dabble to show the young where to feed."],
  rest: ["Rest", "Float in sheltered water and settle down."],
  drink: ["Drink", "Take a sip on the river."],
};
function riverRoute(life, round) {
  const alt = round % 2;
  const [start, pool, nest, lunch, home] = alt ? [3, 0, 2, 0, 3] : [0, 3, 1, 4, 1];
  const route = life
    ? [
        "In your wake",
        "Start small in the shallows. Learn where to feed and fly, then bring two little ones home.",
        "Both ducklings are tucked in beside you. One knows the way back to the shallows.",
        [
          ["meal", start],
          ["paddle", pool],
          ["rest", pool],
          ["fly", nest],
          ["meal", nest],
          ["nest", nest],
          ["guide", lunch],
          ["share", lunch],
          ["guide", home],
          ["rest", home],
        ],
      ]
    : [
        [
          "River Explorer",
          "Trace the bend by water, then cross the bridge by air.",
          "You know a second way home.",
          [
            ["paddle", 3],
            ["fly", 1],
            ["meal", 1],
            ["rest", 4],
          ],
        ],
        [
          "Finding Breakfast",
          "Search both sides of the bend for plants beneath the surface.",
          "A full crop and a quiet place to float.",
          [
            ["meal", 0],
            ["paddle", 3],
            ["meal", 3],
            ["rest", 2],
          ],
        ],
        [
          "Family Crossing",
          "Two small voices call from the bank. Bring both to food and cover.",
          "Two heads tuck under two tiny wings.",
          [
            ["nest", 0],
            ["guide", 3],
            ["share", 3],
            ["guide", 0],
            ["rest", 0],
          ],
        ],
        [
          "Safe Waters",
          "Leave the busy crossing and look for still water downstream.",
          "The sound of footsteps fades.",
          [
            ["drink", 0],
            ["fly", 4],
            ["meal", 4],
            ["paddle", 1],
            ["rest", 1],
          ],
        ],
      ][round % 4];
  const [title, intro, closing, items] = route;
  return {
    title,
    intro,
    closing,
    start: life ? start : 0,
    steps: items.map(([event, site]) => ({
      event,
      site,
      title: waterTask[event][0] + " · " + riverNames[site],
      tip: waterTask[event][1],
    })),
  };
}
class RiverJourney {
  constructor(profile, World, data, life) {
    this.id = "duck";
    this.kind = life ? "life" : "adventure";
    this.round = Math.floor(validNumber(data?.round, 0));
    this.route = riverRoute(life, this.round);
    this.steps = this.route.steps;
    this.index = Number.isInteger(data?.index) && this.steps[data.index] ? data.index : 0;
    this.seconds = validNumber(data?.seconds, 0);
    this.distance = validNumber(data?.distance, 0);
    this.world = new World(data?.world);
    this.world.select(profile);
    if (!data?.world) this.world.animal.branch = this.route.start;
  }
  get goal() {
    return this.steps[this.index];
  }
  get family() {
    return this.steps.slice(0, this.index).some((s) => s.event === "nest");
  }
  get stage() {
    return this.kind !== "life"
      ? "Adult"
      : this.index < 3
        ? "Duckling"
        : this.index < 4
          ? "Fledgling"
          : this.index < 5
            ? "Independent"
            : this.family
              ? "Parent"
              : "Adult";
  }
  advance(event, site) {
    if (!this.goal || event !== this.goal.event || site !== this.goal.site) return false;
    this.index++;
    return true;
  }
  snapshot() {
    if (!this.goal) return { round: this.round + 1 };
    return {
      round: this.round,
      index: this.index,
      seconds: this.seconds,
      distance: this.distance,
      gliding: 0,
      world: this.world.snapshot(),
    };
  }
}

// Survival uses the same need rates, difficulty multipliers and rescue panel as
// the fliers. Only bank disturbance, foraging and the day objective differ.
class RiverSurvival {
  constructor(profile, World, data, difficulty) {
    this.id = "duck";
    this.kind = "survival";
    this.difficulty = difficulty;
    this.world = new World(data?.world);
    this.world.select(profile);
    for (const key of ["days", "best", "seconds", "distance"])
      this[key] = validNumber(data?.[key], 0);
    for (const key of ["security", "health"]) this[key] = validNumber(data?.[key], 100, 100);
    this.camp = validNumber(data?.camp, 0, 4);
    this.fed = data?.fed === true;
    this.drank = data?.drank === true;
    this.assign();
  }
  get weather() {
    if (!this.world.active) return "Nightfall";
    return windWindow(this.world.minutes)
      ? "Gusts"
      : this.world.hour >= 11 && this.world.hour < 15
        ? "Heat"
        : "Calm";
  }
  get family() {
    return this.fed && this.days % 2 === 1;
  }
  get shelter() {
    return [3, 1, 2, 4, 0][this.days % 5];
  }
  assign() {
    const a = this.world.animal;
    const sites = [0, 1, 2, 3, 4].map((i) => (i + this.days * 3) % 5);
    const food =
      sites.find((i) => i !== this.shelter && !(a.beds?.[i] > this.world.minutes)) ?? sites[0];
    const event =
      !this.fed || a.food < 24 ? "meal" : !this.drank || a.water < 24 ? "drink" : "rest";
    const site = event === "meal" ? food : event === "drink" ? a.branch : this.shelter;
    this.goal = {
      event,
      site,
      title:
        (event === "rest" && this.family ? "Shelter both" : waterTask[event][0]) +
        " · " +
        riverNames[site],
      tip: waterTask[event][1],
    };
  }
  advance(event, site) {
    if (event !== this.goal.event || site !== this.goal.site) return false;
    if (event === "meal") this.fed = true;
    if (event === "drink") this.drank = true;
    if (event === "rest") {
      const a = this.world.animal;
      if (Math.min(a.food, a.water) < 24) {
        this.assign();
        return false;
      }
      this.best = Math.max(this.best, ++this.days);
      this.camp = site;
      this.fed = this.drank = false;
      this.world.minutes += (1860 - (this.world.minutes % 1440)) % 1440 || 1440;
      this.security = a.energy = 100;
      this.health = Math.min(100, this.health + 24);
      a.food = Math.max(24, a.food - 26);
      a.water = Math.max(24, a.water - 32);
    }
    this.assign();
    return true;
  }
  minute(rest, powered, site, busy, efficiency) {
    const w = this.world,
      rate = pressure[this.difficulty];
    const calm = rest && (site === this.camp || site === this.shelter) && !busy;
    w.step(rest, powered, rate * (powered ? 1 : 0.74), efficiency);
    const a = w.animal;
    if (this.weather === "Heat" && !calm) a.water = Math.max(0, a.water - rate * 0.16);
    const risk = busy ? 2 : this.weather === "Calm" ? 0 : 0.65;
    this.security = limit(this.security + (calm ? 2 : risk ? -rate * risk : 0.3), 0, 100);
    const danger = !Math.min(a.food, a.water, a.energy, this.security);
    this.health = limit(
      this.health + (danger && this.difficulty !== "relaxed" ? -1.8 * rate : calm ? 0.7 : 0),
      0,
      100,
    );
    if (this.goal.event === "rest" && Math.min(a.food, a.water) < 24) this.assign();
    return !this.health;
  }
  recover() {
    this.days = this.seconds = this.distance = this.camp = 0;
    this.security = this.health = 100;
    this.fed = this.drank = false;
    this.world.visit(0);
    if (!this.world.active) this.world.sleep();
    Object.assign(this.world.animal, { food: 60, water: 75, energy: 100, beds: {} });
    delete this.world.animal.pond;
    this.assign();
  }
  snapshot() {
    const { days, best, seconds, distance, camp, health, security, fed, drank } = this;
    return {
      days,
      best,
      seconds,
      distance,
      camp,
      health,
      security,
      fed,
      drank,
      world: this.world.snapshot(),
    };
  }
}
