// World costs per simulated minute. These are game settings, not measured physiology.
const pressure = { relaxed: 0.55, normal: 1, challenging: 1.45, realistic: 1.9 };
class Survival {
  constructor(profile, World, data, difficulty, park) {
    this.kind = "survival";
    this.id = profile.id;
    this.difficulty = difficulty;
    this.park = park;
    this.world = new World(data?.world);
    this.world.select(profile);
    this.health = validNumber(data?.health, 100, 100);
    this.security = validNumber(data?.security, 100, 100);
    this.days = Math.floor(validNumber(data?.days, 0));
    this.best = Math.max(this.days, Math.floor(validNumber(data?.best, 0)));
    this.seconds = validNumber(data?.seconds, 0);
    this.distance = validNumber(data?.distance, 0);
    this.camp = validBranch(data?.camp, profile.start);
    this.fed = data?.fed === true;
    this.drank = data?.drank === true;
    this.assign();
  }
  get name() {
    return difficulties[this.difficulty][0];
  }
  get label() {
    return this.goal.title;
  }
  get shelters() {
    return this.id === "fox" ? [1, 23, 13] : [15, 10, 5];
  }
  get shelter() {
    return this.shelters[this.days % this.shelters.length];
  }
  get weather() {
    const hour = this.world.hour;
    if (!this.world.active) return "Resting hours";
    if (this.days % 3 === 1)
      return this.id === "cockatoo" && hour < 10 ? "Dry heat" :
        this.id === "fox" && hour >= 18 ? "Headwinds" : this.id === "fox" ? "Calm" : "Clear";
    if (this.id === "cockatoo") return hour >= 10 && hour < 15 ? "Dry heat" : "Clear";
    return hour >= 20 || hour < 2 ? "Headwinds" : "Calm";
  }
  get conditions() {
    return (
      {
        "Dry heat": "Water drains faster. Drink at the bank or pause in shelter.",
        Headwinds: "Wingbeats cost more. Glide to conserve energy.",
        "Resting hours": "Return to shelter or sleep on a branch until your active hours.",
      }[this.weather] ||
      "Find food and water, then settle at the marked shelter to start a new day."
    );
  }
  tick(dt, rest, powered, approach, speed) {
    this.seconds += dt;
    if (!rest) this.distance += Math.max(0, speed) * dt;
    return false;
  }
  // Assign the nearest suitable feeding branch when needs or availability change.
  assign() {
    const a = this.world.animal;
    const hungry = !this.fed || a.food < 24,
      thirsty = !this.drank || a.water < 24;
    let site = null,
      event,
      title,
      tip;
    if (thirsty && (!hungry || a.water < a.food || (this.days % 3 === 1 && a.food >= 24 && !this.drank))) {
      event = "drink";
      title = this.id === "fox" ? "Skim the river" : "Drink at the bank";
      tip = "Tap the gold prompt near the blue diamond to drink.";
    } else if (hungry) {
      const start = this.park.perches[a.branch].pos;
      const diet = forageSites.filter((f) => this.world.species.diet.includes(f.kind));
      const open = diet.filter((f) => this.world.available(f));
      const distance = (f) => start.distanceToSquared(this.park.perches[f.id].pos);
      // On the third day a crop is in season. Ordinary alternatives still
      // count, so players can trade a shorter trip for a more useful meal.
      const crop = this.id === "fox" ? "nectar" : "berries";
      const seasonal = this.days % 3 === 2 ? open.filter(s => s.kind === crop) : [];
      const f = (seasonal.length ? seasonal : open.length ? open : diet).sort((a, b) => distance(a) - distance(b))[0];
      site = f.id;
      event = "meal";
      title = "Find " + foodTypes[f.kind].name.toLowerCase();
      tip = seasonal.length ? "A fresh crop also restores water. Other meals still count." : "Follow the arrow to a feeding tree. Eat when you land.";
    } else {
      site = this.shelter;
      event = "home";
      title = "Reach shelter";
      tip = "Rest on the marked branch with food and water above 23 to finish the day.";
    }
    if (this.goal && event === this.goal.event && site === this.goal.site) return false;
    this.goal = { event, site, title, tip };
    return true;
  }
  advance(event, site) {
    if (event === "meal") this.fed = true;
    if (event === "drink") this.drank = true;
    if (event === "home" && this.goal.event === "home" && site === this.shelter) {
      const w = this.world;
      if (Math.min(w.animal.food, w.animal.water) >= 24) {
        this.camp = site;
        this.best = Math.max(this.best, ++this.days);
        this.fed = this.drank = false;
        this.health = Math.min(100, this.health + 25);
        this.security = 100;
        const wake = this.id === "fox" ? 18 * 60 : 7 * 60;
        w.minutes += (wake - (w.minutes % 1440) + 1440) % 1440 || 1440;
        w.animal.energy = 100;
        w.animal.food = Math.max(24, w.animal.food - 25);
        w.animal.water = Math.max(24, w.animal.water - 28);
      }
    }
    return this.assign();
  }
  minute(rest, powered, branch, efficiency) {
    const w = this.world;
    const sheltered = rest && (branch === this.camp || this.shelters.includes(branch));
    const rate = pressure[this.difficulty];
    const risk =
      (this.weather === "Resting hours" ? 1.25 : 0) +
      (this.weather === "Headwinds" || this.weather === "Dry heat" ? 0.65 : 0);
    w.step(rest, powered, rate, efficiency);
    const a = w.animal;
    if (!sheltered) {
      if (this.weather === "Dry heat") a.water = Math.max(0, a.water - 0.18 * rate);
      if (this.weather === "Headwinds" && powered) a.energy = Math.max(0, a.energy - 0.18 * rate);
    }
    this.security = limit(
      this.security + (sheltered ? 2 : rest ? 0.45 : risk > 0 ? -risk * rate : 0.2),
      0,
      100,
    );
    const danger = Math.min(a.food, a.water, a.energy) <= 0 || this.security <= 0;
    this.health = limit(
      this.health + (danger && this.difficulty !== "relaxed" ? -1.8 * rate : sheltered ? 0.75 : 0),
      0,
      100,
    );
    if (!this.health) return "rescue";
    if (
      (this.goal.event === "meal" &&
        !w.available(forageSites.find((f) => f.id === this.goal.site))) ||
      (this.goal.event === "home" && Math.min(a.food, a.water) < 24) ||
      (this.goal.event === "meal" && a.water < 20 && a.water < a.food) ||
      (this.goal.event === "drink" && a.food < 20 && a.food <= a.water)
    )
      return this.assign() ? "redirect" : null;
  }
  recover() {
    const w = this.world;
    this.fed = this.drank = false;
    this.days = this.seconds = this.distance = 0;
    this.camp = w.species.start;
    w.visit(this.camp);
    if (!w.active) w.sleep();
    Object.assign(w.animal, { food: 60, water: 75, energy: 100 });
    this.health = this.security = 100;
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
if (typeof module !== "undefined") module.exports = Survival;
