const assert = require("node:assert/strict"),
  fs = require("node:fs");
const { single, build, run, plans, engine } = require("./simulate.cjs");
const { design, scripts } = require("./balance.cjs");
const rows = [];
for (const [version, src] of Object.entries({
  before: "/../greed-and-graves-17c",
  after: "",
})) {
  const a = engine(__dirname + src + "/index.html")();
  for (const wave of [14, 15])
    for (const plan of ["tight", "lair", "crown", "tomb", "solitary"]) {
      const total = {
        version,
        wave,
        plan,
        runs: 20,
        wins: 0,
        casts: 0,
        burn: 0,
        dodges: 0,
        screens: 0,
        combos: 0,
      };
      for (let k = 1; k <= total.runs; k++) {
        const e = single(a, wave, Math.imul(2654435761, k) >>> 0);
        if (plan === "tight") design(e, "corridor", scripts.dragon, a);
        else build(a, e, plans[plan]);
        assert(Object.values(e.dungeon.entities).includes("dragon"));
        const b = run(a, e);
        total.wins += +!!b.core.hp;
        for (const [key, id] of Object.entries({
          casts: "breaths",
          burn: "burn",
          dodges: "evades",
          screens: "screens",
          combos: "combos",
        }))
          total[key] += b.skills[id];
      }
      assert(total.casts > 0);
      rows.push(total);
    }
}
const csv =
  [Object.keys(rows[0]), ...rows.map(Object.values)]
    .map((r) => r.join(","))
    .join("\n") + "\n";
const file = __dirname + "/evidence/dragon.csv";
if (process.argv.includes("--record")) fs.writeFileSync(file, csv);
else assert.equal(csv, fs.readFileSync(file, "utf8"));
console.log(csv);
