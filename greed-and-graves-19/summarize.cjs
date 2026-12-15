// Input is the numeric + fixed identifier CSV emitted by balance.cjs.
const fs = require("node:fs");
const read = (name) =>
  fs.readFileSync(__dirname + "/evidence/" + name + ".csv", "utf8");
const out = [],
  report = [];
function rows(name) {
  const [header, ...body] = read(name)
    .trim()
    .split("\n")
    .map((r) => r.split(","));
  return body.map((r) =>
    Object.fromEntries(
      header.map((k, i) => [
        k,
        ["id", "plan", "shape"].includes(k) ? r[i] : Number(r[i]),
      ]),
    ),
  );
}
const data = { before: rows("before"), after: rows("after") };
const sum = (r, k) => r.reduce((s, x) => s + x[k], 0);
const round = (x, n = 2) => +x.toFixed(n);
const pct = (x, d) => (d ? round((100 * x) / d, 1) : "");
function metrics(r) {
  const total = (k) => sum(r, k),
    mean = (k) => round(total(k) / r.length);
  return {
    runs: r.length,
    held: total("won"),
    winPct: pct(total("won"), r.length),
    coreHP: mean("core"),
    damagePerCredit: round(total("damage") / total("spent")),
    guardsUsedPct: pct(total("used"), total("guards")),
    trapsTriggeredPct: pct(total("triggered"), total("traps")),
    trapDamage: mean("trapDamage"),
    casualties: mean("dead"),
    unspent: mean("unused"),
    seconds: mean("seconds"),
  };
}
report.push(
  "# Campaign measurements",
  "",
  "The same 13 build instructions ran on four maps and ten seeds per wave. Every row includes both versions side by side. Each arrow runs from Phase 17C to Phase 18. A win means the core held. All 15 waves produced at least two distinct winning layouts on every tested seed in each version.",
  "",
  "Core HP, trap damage, casualties, credits left and simulated seconds are averages per battle, including losses. Damage per credit divides all damage received by raiders by all credits spent. It includes poison and damage sustained after healing. Guard use counts placed monsters that attacked, took damage or activated a special. Trap use counts the four trap types that triggered at least once. Disarms and unvisited tiles count against use. Web control contributes no direct damage. The door and mire are strategy pieces. An empty rate means the plan placed none of that kind.",
  "",
  "[Grouped CSV](evidence/summary.csv) · [Phase 17C battles](evidence/before.csv) · [Phase 18 battles](evidence/after.csv)",
  "",
);
for (const [key, title] of Object.entries({
  all: "Overall",
  wave: "Campaign wave",
  shape: "Layout",
  plan: "Build plan",
  chapter: "Chapter",
})) {
  const label = (x) =>
    key === "chapter" ? Math.ceil(x.wave / 3) : key === "all" ? "All" : x[key];
  report.push(
    "## " + title,
    "",
    "| Group | Runs each | Wins % | Core HP | Damage / credit | Guards used % | Traps fired % | Trap damage | Dead | Credits left | Seconds |",
    "|---|---:|---|---|---|---|---|---|---|---|---|",
  );
  for (const group of new Set(data.after.map(label))) {
    const pair = Object.entries(data).map(([version, r]) => {
      const m = metrics(r.filter((x) => label(x) === group));
      out.push({ version, grouping: key, group, ...m });
      return m;
    });
    const values = Object.keys(pair[0])
      .slice(2)
      .map((k) =>
        pair[0][k] === pair[1][k]
          ? pair[0][k]
          : pair[0][k] + " → " + pair[1][k],
      );
    report.push("| " + [group, pair[0].runs, ...values].join(" | ") + " |");
  }
  report.push("");
}
report.push(
  "## Individual defenders and devices",
  "",
  "A placement can sit behind an earlier winning post. Damage per placement averages over all placements, including unused pieces. Direct guard totals include any bound Skeleton damage credited to a Necromancer. Spider poison is included. The Dragon’s cone and indirect support such as blocking, weakening and stun are tracked separately from ordinary strikes. These figures mix stages, positions and pairings, so they cannot rank value on their own.",
  "",
  "| Piece | Placed | Used % | Strikes | Damage per placement |",
  "|---|---:|---:|---:|---:|",
);
const pieces = rows("before-usage");
for (const u of rows("after-usage")) {
  const p = pieces.find((x) => x.id === u.id);
  report.push(
    "| " +
      [
        u.id,
        ...[
          (x) => x.placed,
          (x) => pct(x.used, x.placed),
          (x) => x.hits,
          (x) => round((x.direct + x.secondary) / x.placed),
        ].map((f) => f(p) + " → " + f(u)),
      ].join(" | ") +
      " |",
  );
}
report.push(
  "",
  "## Ability totals",
  "",
  "These are counts or damage totals across all 7,800 battles in each version. Prices and budgets can change the number of copies placed.",
  "",
  "| Measure | Phase 17C | Phase 18 |",
  "|---|---:|---:|",
);
for (const [key, label] of Object.entries({
  disarmed: "Mechanical traps disarmed",
  arrows: "Arrows fired",
  bites: "Surprise bites",
  summons: "Skeletons summoned",
  stuns: "Stuns landed",
  cursePrevented: "Damage prevented by curses",
  breathDamage: "Dragon breath damage",
  regen: "Troll HP recovered",
}))
  report.push(
    "| " +
      label +
      " | " +
      sum(data.before, key) +
      " | " +
      sum(data.after, key) +
      " |",
  );
fs.writeFileSync(
  __dirname + "/evidence/summary.csv",
  [Object.keys(out[0]), ...out.map(Object.values)]
    .map((r) => r.join(","))
    .join("\n") + "\n",
);
fs.writeFileSync(__dirname + "/MEASUREMENTS.md", report.join("\n") + "\n");
// Embed aggregates in the report so it also opens from an offline copy.
const grouped = new Map();
for (const [side, results] of Object.values(data).entries())
  for (const r of results) {
    const key = [r.wave, r.plan, r.shape].join("/");
    if (!grouped.has(key))
      grouped.set(key, [
        r.wave,
        r.plan,
        r.shape,
        Array(13).fill(0),
        Array(13).fill(0),
      ]);
    const totals = grouped.get(key)[3 + side];
    [
      1,
      r.won,
      r.core,
      r.damage,
      r.spent,
      r.used,
      r.guards,
      r.triggered,
      r.traps,
      r.trapDamage,
      r.dead,
      r.unused,
      r.seconds,
    ].forEach((val, i) => (totals[i] += val));
  }
const html = __dirname + "/balance.html";
fs.writeFileSync(
  html,
  fs
    .readFileSync(html, "utf8")
    .replace(
      /(<script id="trials" type="application\/json">)[\s\S]*?(<\/script>)/,
      "$1" + JSON.stringify([...grouped.values()]) + "$2",
    ),
);
