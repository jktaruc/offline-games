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
  constructor(profile, World, data) {
    const id = profile.id;
    this.route = journeys[id];
    this.id = id;
    const valid = (v) => (Number.isFinite(v) && v >= 0 && v < 1e9 ? v : 0);
    this.round = Math.floor(valid(data?.round));
    this.steps = this.route
      .steps(this.round % 2 === 1)
      .map(([event, site, title, tip]) => ({ event, site, title, tip }));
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
      seconds: this.seconds,
      distance: this.distance,
      gliding: this.gliding,
      world: this.world.snapshot(),
    };
  }
}
if (typeof module !== "undefined") module.exports = { journeys, Adventure };
