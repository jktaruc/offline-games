// Compare the two shipped combat engines with identical legal build instructions.
const { engine, single, run, plans } = require("./simulate.cjs");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const before = process.argv.includes("--before");
const game = engine(
  __dirname + (before ? "/../greed-and-graves-17c" : "") + "/index.html",
)();
const tokens = {
  g: "goblin",
  k: "skeleton",
  p: "spider",
  a: "archer",
  o: "orc",
  m: "minotaur",
  t: "troll",
  v: "wraith",
  q: "gargoyle",
  i: "lich",
  b: "mimic",
  n: "necromancer",
  z: "dragon",
  s: "spikes",
  w: "web",
  f: "fire",
  d: "darts",
  r: "mire",
  c: "small",
  l: "large",
};
const scripts = {
  monsters: "gkg pkv omk tvg ogp kgo m p m o t",
  // Placement controls. A dot leaves the centre open and moves the
  // third guard one step ahead, so all three can fight together.
  openPost: ".gkg .pkv .omk .tvg .ogp .kgo m p m o t",
  lowPost: ".ggk .gkg .kpg .gkg .kgp .gpg .gkg k g k g",
  crossfire: ".qkg a a .vpg a .kgt a .gpk a",
  traps: "s s d w f w f w f d d s d f w f s d f r w f d",
  mixed: plans.pockets,
  treasure: "c s d wbgk f l b d wpgk f b wogp f s d f k",
  ranged: plans.sentries,
  elite: "s d wqgk n f i d wtgp f wmvk f d wogp s d k",
  swarm: "ggk gkg kpg gkg kgp gpg gkg k g k g",
  bruisers: "s d wtgk f d wmpg f d wovk f s d wkgp f s d f",
  dragon: plans.lair,
  control: "s s d wvgk f i d wqgp f n d wogp f s d f k",
};
const layouts = {
  corridor: [
    [1, 18],
    [18, 18],
  ],
  long: [
    [1, 4],
    [17, 4],
    [17, 7],
    [1, 7],
    [1, 10],
    [17, 10],
    [17, 13],
    [1, 13],
    [1, 18],
    [18, 18],
  ],
  rooms: [
    [1, 18],
    [18, 18],
  ],
  fork: [
    [1, 18],
    [18, 18],
  ],
};
function carve(d, route, at = 21) {
  const line = [at];
  for (const [x, y] of route) {
    const target = y * 20 + x;
    while (at !== target) {
      at += Math.sign(target - at) * (at % 20 === x ? 20 : 1);
      line.push(at);
      d.tiles[at] = true;
    }
  }
  return line;
}
function design(e, style, pattern, api = game) {
  const d = e.dungeon,
    line = carve(d, layouts[style]);
  if (style === "rooms") {
    for (let y = 5; y <= 11; y++)
      for (let x = 2; x <= 7; x++) d.tiles[20 * y + x] = true;
    for (let y = 14; y <= 17; y++)
      for (let x = 4; x <= 10; x++) d.tiles[20 * y + x] = true;
  }
  if (style === "fork") {
    carve(
      d,
      [
        [7, 6],
        [7, 18],
      ],
      121,
    );
    carve(
      d,
      [
        [11, 13],
        [11, 18],
      ],
      261,
    );
  }
  let pos = 4;
  for (const group of pattern.split(" ")) {
    if (pos >= line.length - 1) break;
    if (
      group.length > 1 &&
      line[pos] - line[pos - 1] !== line[pos + 1] - line[pos]
    )
      pos++;
    if (pos >= line.length - 1) break;
    const at = line[pos],
      side = Math.abs(at - line[pos + 1]) === 1 ? 20 : 1;
    if (group === "z") {
      // Make a bypass for the 2x2 footprint.
      const anchor = side === 1 ? at + 1 : at - 40;
      if (!api.Court.locked(d, "dragon")) {
        for (const t of [anchor, anchor + 1, anchor + 20, anchor + 21])
          api.Ie(d, t, "floor");
        api.Ie(d, anchor, "dragon");
      }
      pos += 3;
      continue;
    }
    for (const [j, key] of [...group].entries()) {
      if (key === ".") continue;
      const tile = [at, at - side, at + side, line[pos + 1]][j];
      if (!d.tiles[tile]) api.Ie(d, tile, "floor");
      if (d.tiles[tile]) api.Ie(d, tile, tokens[key]);
    }
    pos += group.length > 1 ? 3 : 1;
  }
}
module.exports = { design, scripts, layouts };
const api = game;
if (require.main === module) {
  const result = [],
    monitors = {};
  const round = (x) => +x.toFixed(3);
  for (let wave = 1; wave <= 15; wave++) {
    const totals = [];
    for (let seed = 1; seed <= 10; seed++) {
      const rival = Math.imul(seed, 2654435761) >>> 0;
      const base = single(api, wave, rival);
      const wins = new Set();
      for (const shape in layouts)
        for (const [plan, pattern] of Object.entries(scripts)) {
          const e = structuredClone(base),
            d = e.dungeon;
          api.Court.bind(e, d);
          design(e, shape, pattern);
          const q = api.qt(d);
          assert(!q.problem, [wave, shape, plan, q.problem].join(" "));
          const b = run(api, e);
          const won = +!!b.core.hp;
          if (won) wins.add(JSON.stringify([d.tiles, d.entities]));
          let used = 0,
            triggered = 0,
            trapDamage = 0;
          for (const [tile, id] of Object.entries(d.entities)) {
            const guard = api.at[id].combat,
              trap = api.at[id].group === "Traps";
            if (!guard && !trap) continue;
            const u = b.guards.get(+tile);
            const active = +(guard
              ? !!(u?.attacks || u?.received || u?.specialAt)
              : b.tactics.triggers.has(+tile));
            const m = (monitors[id] ??= {
              id,
              placed: 0,
              used: 0,
              hits: 0,
              direct: 0,
              secondary: 0,
            });
            m.placed++;
            m.used += active;
            if (guard) {
              used += active;
              m.hits += u?.attacks || 0;
              m.direct += u?.dealt || 0;
            } else triggered += active;
          }
          for (const [id, damage] of Object.entries(b.tactics.damage)) {
            if (monitors[id]) monitors[id].secondary += damage;
            if (api.at[id]?.group === "Traps") trapDamage += damage;
          }
          const guards = Object.values(d.entities).filter(
            (x) => api.at[x].combat,
          ).length;
          const row = {
            wave,
            seed: rival,
            shape,
            plan,
            won,
            core: b.core.hp,
            damage: b.damageTaken,
            spent: q.spent,
            damagePerCredit: q.spent ? round(b.damageTaken / q.spent) : 0,
            used,
            guards,
            triggered,
            traps: q.traps,
            trapDamage,
            dead: b.party.filter((h) => !h.hp).length,
            unused: q.remaining,
            seconds: b.elapsed / 1000,
            bonus: q.bonus,
            route: q.route.length,
            tiles: q.used,
            disarmed: b.skills.disarms,
            arrows: b.skills.arrows,
            bites: b.skills.bites,
            summons: b.skills.summons,
            stuns: b.skills.stuns,
            cursePrevented: b.skills.weakened,
            breathDamage: b.skills.burn,
            regen: b.skills.regenerated,
          };
          result.push(row);
          totals.push(won);
        }
      assert(
        wins.size >= 2,
        "Fewer than two distinct wins on " + wave + " seed " + seed,
      );
    }
    console.log(wave, totals.reduce((a, b) => a + b) / totals.length);
  }
  function save(rows, file) {
    const name =
      __dirname + "/evidence/" + (before ? "before" : "after") + file + ".csv";
    const csv =
      [Object.keys(rows[0]), ...rows.map((row) => Object.values(row))]
        .map((row) => row.join(","))
        .join("\n") + "\n";
    if (process.argv.includes("--record")) fs.writeFileSync(name, csv);
    else assert(csv === fs.readFileSync(name, "utf8"), name + " changed");
  }
  save(result, "");
  save(Object.values(monitors), "-usage");
  console.log(result.length, "invasions passed");
}
