// Objectives observe the same branch, movement and meal events as Living World.
// Each animal has a private copy of the world so replay never resets free play.
const journeys = {
  cockatoo: {
    title: "Morning chorus",
    intro:
      "You hear a flock across the water. Find breakfast, answer their calls and lead the others to a sheltered tree.",
    closing:
      "Two voices answer your call. You’ve brought the flock together and found a place to rest.",
    steps(alternate) {
      return [
        [
          "meal",
          3,
          "Find wild berries",
          "Take off and release to glide. Tap Perch, then Eat berries.",
        ],
        [
          "meal",
          alternate ? 5 : 2,
          "Crack seed pods",
          "Face the grove and fly towards the gates. Crack the pods on the gold branch.",
        ],
        [
          "call",
          alternate ? 21 : 14,
          "Call the flock",
          "Follow the river trail. Perch at the meeting tree and call to the other birds.",
        ],
        [
          "glide",
          alternate ? 15 : 8,
          "Glide together",
          "Release Flap and glide with the flock for eight seconds. Short glides count too.",
        ],
        [
          "land",
          alternate ? 15 : 8,
          "Scout a lookout",
          "Lead the flock to the high branch overlooking the gates.",
        ],
        [
          "drink",
          null,
          "Drink at the bank",
          "Fly back towards the water. Tap Land & drink when you reach the bank.",
        ],
        [
          "home",
          alternate ? 2 : 5,
          "Settle with the flock",
          "Find the shelter tree. Perch and rest to end the morning flight.",
        ],
      ];
    },
  },
  fox: {
    title: "Before dawn",
    intro:
      "Dusk falls over the river. Leave your roost, carry pollen between flowering gums and find your way home.",
    closing:
      "You’re back under your home branch. Pollen from your night flight has reached another flowering gum.",
    steps(alternate) {
      return [
        [
          "meal",
          alternate ? 13 : 11,
          "Taste the nectar",
          "Drop to fly, then release to glide. Hang at the blossom and sip nectar.",
        ],
        [
          "meal",
          alternate ? 18 : 7,
          "Carry pollen",
          "Glide between wingbeats to save energy. Sip from the flowering gum near the gates.",
        ],
        [
          "meal",
          alternate ? 6 : 17,
          "Find ripe figs",
          "Hang below the fig branch and eat to restore food and water.",
        ],
        [
          "rest",
          alternate ? 6 : 17,
          "Recover your energy",
          "Rest upside down in the fig tree before crossing the ridge.",
        ],
        [
          "drink",
          null,
          "Skim the river",
          "Approach the blue diamond. Tap Skim & drink to touch the water in flight.",
        ],
        [
          "meal",
          alternate ? 11 : 13,
          "Visit the far bank",
          "Cross the river and sip from another flowering gum. Wait on the branch if the flowers have closed.",
        ],
        [
          "home",
          1,
          "Return to the roost",
          "Hang from your starting branch and settle in for the day.",
        ],
      ];
    },
  },
};

class Adventure {
  constructor(profile, World, data, routes = journeys) {
    const id = profile.id;
    this.route = routes[id];
    this.id = id;
    const valid = (v) => (Number.isFinite(v) && v >= 0 && v < 1e9 ? v : 0);
    this.round = Math.floor(valid(data?.round));
    // A v2 checkpoint without a variation was authored on the two-route cycle.
    // Keep that exact route until the player starts another generation.
    this.variant = data?.index != null
      ? ([0,1,2].includes(data.variant) ? data.variant : this.round % 2)
      : this.round % 3;
    this.steps = this.route
      .steps(this.variant === 1)
      .map(([event, site, title, tip]) => ({ event, site, title, tip }));
    if (this.variant === 2) {
      const life = routes === lifeRoutes;
      const bird = id === "cockatoo";
      const stops = life ? (bird ? [14,14,3,null,5,19,5,16,16,5] : [7,7,1,null,23,12,23,4,4,23])
        : (bird ? [8,16,3,10,10,null,15] : [4,22,9,9,null,7,1]);
      this.steps.forEach((s, i) => { s.site = stops[i]; });
      if (!life) {
        // Lead the flock to water before the long glide. For the bat, drink
        // between the first two flowers, retaining the pollen transfer.
        const [drink] = this.steps.splice(bird ? 5 : 4, 1);
        this.steps.splice(bird ? 3 : 1,0,drink);
        this.route = {...this.route, intro:bird ?
          "The flock is thirsty. Gather at the berry tree and lead the birds to water before gliding to the high lawn." :
          "Visit a flowering gum, skim the river and follow the far bank to spread pollen before you rest."};
        this.steps[bird ? 1 : 2].tip = bird ? "Follow the uphill arrow and crack the pods." :
          "Find a second flowering gum and transfer pollen.";
        if (bird) this.steps[5].tip = "Set down on the high lawn lookout.";
      }
    }
    const resume =
      data?.world?.slots?.[id] &&
      Number.isInteger(data.index) &&
      data.index >= 0 &&
      data.index < this.steps.length;
    this.index = resume ? data.index : 0;
    this.seconds = resume ? valid(data.seconds) : 0;
    this.distance = resume ? valid(data.distance) : 0;
    this.gliding = resume ? Math.min(8, valid(data.gliding)) : 0;
    this.world = new World(resume ? data.world : undefined);
    this.world.select(profile);
    if (!resume && id === "fox") this.world.animal.energy = 58;
  }
  get goal() {
    return this.steps[this.index];
  }
  get flock() {
    return this.id === "cockatoo" && this.index >= 3 && !!this.goal;
  }
  get label() {
    const g = this.goal;
    if (!g) return "Complete";
    return g.event === "glide" ? "Glide together · " + Math.floor(this.gliding) + "/8 s" : g.title;
  }
  advance(event, site) {
    const g = this.goal;
    if (!g || g.event !== event || (g.site !== null && g.site !== site)) return false;
    if (event === "glide" && this.gliding < 8) return false;
    this.index++;
    return true;
  }
  tick(dt, rest, powered, assisted, speed) {
    if (!this.goal) return false;
    this.seconds += dt;
    if (!rest) this.distance += Math.max(0, speed) * dt;
    if (this.goal.event !== "glide" || rest || assisted || powered) return false;
    this.gliding = Math.min(8, this.gliding + dt);
    return this.advance("glide", this.goal.site);
  }
  snapshot() {
    if (!this.goal) return { round: this.round + 1 };
    return {
      round: this.round,
      index: this.index,
      variant: this.variant,
      seconds: this.seconds,
      distance: this.distance,
      gliding: this.gliding,
      world: this.world.snapshot(),
    };
  }
}

// Stage changes represent the passage of time, not literal biological ages.
const lifeRoutes = {
  cockatoo: {
    title: "A place in the flock",
    intro:
      "From your first short hop to your chick’s first glide, learn where to feed, who to call and how to bring a young bird home.",
    closing:
      "Your young bird has made the flight home. Start the next generation with a different family branch.",
    steps(alt) {
      const nest = alt ? 23 : 15,
        grove = alt ? 10 : 2,
        hill = alt ? 8 : 21;
      return [
        ["land", 3, "First landing", "Take off, release to glide and perch on the berry branch."],
        ["meal", 3, "Feed yourself", "Eat the berries at your feet to start foraging on your own."],
        [
          "call",
          alt ? 21 : 14,
          "Find your flock",
          "Perch at the meeting tree and answer the flock.",
        ],
        ["drink", null, "Visit the river", "Land on the bank to drink with the flock."],
        [
          "nest",
          nest,
          "Choose a home",
          "Perch on the marked branch and claim this sheltered family tree.",
        ],
        [
          "meal",
          grove,
          "Gather seeds",
          "Visit a seed tree. Crack pods and carry a share back to the family.",
        ],
        [
          "care",
          nest,
          "Feed your chick",
          "Return to the family branch. Feed the waiting chick before its first flight.",
        ],
        [
          "glide",
          hill,
          "Lead your chick",
          "Launch together and glide for eight seconds. Short glides add up.",
        ],
        ["land", hill, "Land together", "Show the young bird how to land on the lookout branch."],
        [
          "home",
          nest,
          "Return as a family",
          "Guide your young bird home and settle on the family branch.",
        ],
      ];
    },
  },
  fox: {
    title: "Wings after dark",
    intro:
      "Leave the roost on your first evening flight. Follow the blossom trail, join a colony and raise a pup that can fly beside you.",
    closing:
      "Your pup has found its own feeding tree and returned to the roost. Its first independent journey can begin.",
    steps(alt) {
      const roost = alt ? 11 : 13,
        first = alt ? 13 : 11,
        flower = alt ? 4 : 18;
      return [
        [
          "land",
          first,
          "First night flight",
          "Drop from the branch. Fly across the river and hang under the marked tree.",
        ],
        ["meal", first, "Find blossom", "Sip nectar to begin carrying pollen."],
        [
          "meal",
          flower,
          "Spread pollen",
          "Fly to the next flowering tree. Sip again to leave pollen behind.",
        ],
        [
          "drink",
          null,
          "Skim the water",
          "Use the gold Skim & drink prompt when close to the river.",
        ],
        [
          "nest",
          roost,
          "Join the colony",
          "Hang beneath the marked branch and join the family roost.",
        ],
        [
          "meal",
          alt ? 20 : 17,
          "Forage for energy",
          "Eat ripe figs to replenish your energy before nursing.",
        ],
        ["care", roost, "Nurse your pup", "Return to the family roost and nurse your pup."],
        [
          "glide",
          22,
          "Lead your pup",
          "Time passes. Launch with your newly flying pup and glide for eight seconds.",
        ],
        [
          "meal",
          22,
          "Share the blossom trail",
          "Hang and sip at a flowering gum to show your pup where to forage.",
        ],
        [
          "home",
          roost,
          "Guide your pup home",
          "Find the family roost and hang there together to settle in.",
        ],
      ];
    },
  },
};
class LifeStory extends Adventure {
  constructor(profile, World, data) {
    super(profile, World, data, lifeRoutes);
    this.kind = "life";
  }
  get stage() {
    if (this.index < 2) return "Juvenile";
    if (this.index < 3) return "Independent";
    if (this.index < 4) return this.id === "fox" ? "Forager" : "Flock member";
    if (this.index < 5) return "Adult";
    return "Parent";
  }
  get label() {
    if (this.goal?.event === "glide")
      return this.goal.title + " · " + Math.floor(this.gliding) + "/8 s";
    return super.label;
  }
  get flock() {
    return super.flock && this.index < 5;
  }
  get familySite() {
    return this.steps[4].site;
  }
  get child() {
    return this.index >= 5 && !!this.goal;
  }
  get flyingYoung() {
    return this.index >= 7;
  }
  advance(event, site) {
    const before = this.stage;
    if (!super.advance(event, site)) return false;
    if (before !== this.stage || event === "care") {
      // Skip a season of learning while retaining the active feeding window.
      const w = this.world;
      w.minutes += 24 * 60;
      if (!w.active) w.sleep();
      w.animal.energy = 100;
    }
    return true;
  }
}
if (typeof module !== "undefined") module.exports = { journeys, Adventure, LifeStory };
