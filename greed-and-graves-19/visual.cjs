// Trace the painted poses sent to the canvas during live invasions. The hook
// exists only in this local test response, never in the published game.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
const source = fs
  .readFileSync(__dirname + "/index.html", "utf8")
  .replace(
    "if (state.ready) frame = 3;",
    'if (state.ready) frame = 3;window.framesSeen?.add(id+":"+frame);',
  )
  .replace(
    "if (!to || age < 0 || age > 410) return;",
    "if (!to || age < 0 || age > 410) return;window.effectsSeen?.add(id);",
  )
  .replace(
    "let H = e.battle;",
    "let H = e.battle;window.drawCount=(window.drawCount||0)+1;",
  )
  .replace(
    "function Vt() {\n    if (!q) return;",
    "function Vt() {\n    if (!q) return;window.testBattle=q;",
  );
const ids = ["mimic", "necromancer", "gargoyle", "lich", "dragon"];
async function play(browser, width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: width < 600,
    hasTouch: width < 600,
    serviceWorkers: "block",
  });
  const errors = [];
  page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => {
    if (!errors.length) console.log(e.stack.slice(0, 520));
    errors.push(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "warning" && m.text().includes("unavailable"))
      console.log(m.text().slice(0, 300));
  });
  page.on("dialog", (d) => d.accept());
  await page.route("https://game.test/**", (r) =>
    r.fulfill({ body: source, contentType: "text/html" }),
  );
  await page.goto("https://game.test/greed-and-graves-19/?dev=lab");
  const click = (id) => page.locator("#" + id).click();
  const snap = async (name) => {
    if (process.env.CAPTURES)
      await page.screenshot({
        path: process.env.CAPTURES + "/c" + width + name + ".png",
      });
  };
  await page.waitForSelector('body[data-graphics="ready"]');
  await click("allModes");
  await click("enterClassic");
  await click("modes");
  await click("openLab");
  for (const id of ids) {
    await page.click('[data-role-id="' + id + '"]');
    for (const [clip, ms] of Object.entries({
      idle: 375,
      walk: 260,
      attack: 791,
      special: id === "gargoyle" ? 1140 : id === "lich" ? 1060 : 1240,
      hurt: 633,
      death: 1591,
    })) {
      await page.selectOption("#lab-clip", clip);
      await page.evaluate(() => (window.framesSeen = new Set()));
      await page.locator("#lab-time").evaluate((e, t) => {
        e.value = t;
        e.dispatchEvent(new Event("input"));
      }, ms);
      const expected = {
        idle: 0,
        walk: 1,
        attack: id === "archer" ? 4 : 3,
        special: id === "gargoyle" ? 3 : 5,
        hurt: 6,
        death: 8,
      };
      assert(
        (await page.evaluate(() => [...framesSeen])).includes(
          id + ":" + expected[clip],
        ),
        id + " lab " + clip,
      );
      if (clip === "special" || (clip === "attack" && id === "archer"))
        await snap(id + clip);
    }
  }
  await click("lab-close");
  await click("presets");
  await page
    .locator("article")
    .filter({ hasText: "Elite Encounters" })
    .getByText("Load", { exact: true })
    .click();
  await page.waitForTimeout(250);
  await snap("preset");
  await click("Monsters");
  await page.locator("#dragon").scrollIntoViewIfNeeded();
  await snap("arsenal");
  await click("dragon");
  await page.waitForTimeout(480);
  await snap("range");
  const stats = async () =>
    page.evaluate(() => ({
      poses: [...framesSeen].sort(),
      fx: [...effectsSeen],
      clock: window.testBattle?.elapsed,
      paintsPerSecond:
        Math.round((10000 * drawCount) / (performance.now() - frameStart)) / 10,
      fps:
        Math.round((10000 * frameCount) / (performance.now() - frameStart)) /
        10,
      skills: window.testBattle?.skills,
    }));
  const measure = () =>
    page.evaluate(() => {
      window.framesSeen = new Set();
      window.effectsSeen = new Set();
      window.drawCount = 0;
      window.frameStart = performance.now();
      window.frameCount = 0;
      function draw() {
        window.frameCount++;
        if (!document.body.classList.contains("resolved"))
          requestAnimationFrame(draw);
      }
      draw();
    });
  await click("invade");
  await measure();

  for (const [ms, id] of [
    [2580, "necromancer"],
    [5200, "gargoyle"],
    [10920, "lich"],
    [15010, "warning"],
    [16040, "dragon"],
  ]) {
    await page.waitForFunction(
      (time) => window.testBattle?.elapsed >= time,
      ms,
      { timeout: 25000 },
    );
    await snap("battle" + id);
  }
  await page.waitForSelector("body.resolved", { timeout: 52000 });
  const first = await stats();
  console.log(width, height, JSON.stringify(first));
  assert.equal(errors.length, 0);
  assert(first.paintsPerSecond > 0);
  await click("analysis");
  await page
    .locator("#sheetBody summary")
    .filter({ hasText: "Class abilities" })
    .click();
  const report = await page.innerText("#sheetBody");
  for (const detail of [
    "Skeletons called",
    "Statues awakened",
    "Curses",
    "Breaths",
  ])
    assert(report.includes(detail), detail);
  await click("close");
  await click("back");
  await page.evaluate(() => {
    const key = "ronin.greeds-19.v1.auto",
      d = JSON.parse(localStorage.getItem(key));
    d.orders = { 70: "patrol", 75: "patrol", 80: "patrol", 87: "patrol" };
    localStorage.setItem(key, JSON.stringify(d));
  });
  await page.reload();
  await page.waitForSelector('body[data-graphics="ready"]');
  await click("allModes");
  await click("enterClassic");
  await click("invade");
  await measure();
  await click("fit");
  await page.waitForTimeout(8200);
  const moving = await stats();
  console.log(width, "patrol", moving.poses);
  assert.equal(errors.length, 0);
  for (const id of ids.slice(1)) {
    assert(first.poses.includes(id + ":5"), id + " special");
    assert(first.fx.includes(id), id + " impact");
  }
  await page.reload();
  await page.waitForSelector('body[data-graphics="ready"]');
  await click("allModes");
  await click("enterClassic");
  await click("presets");
  await page
    .locator("article")
    .filter({ hasText: "Gilded Bait" })
    .getByText("Load", { exact: true })
    .click();
  await click("invade");
  await measure();
  for (const [ms, id] of [
    [1420, "chest"],
    [1680, "mimic"],
  ]) {
    await page.waitForFunction(
      (time) => window.testBattle?.elapsed >= time,
      ms,
      { timeout: 18000 },
    );
    await snap("battle" + id);
  }
  await page.waitForFunction(() => window.testBattle?.elapsed > 5300);
  const lure = await stats();
  assert(lure.skills.bites > 0);
  assert(lure.poses.includes("mimic:5") && lure.poses.includes("mimic:8"));
  assert.equal(errors.length, 0);
  console.log(width, "Mimic surprise and death", lure.poses);

  for (const key of ["summons", "stuns", "curses", "breaths", "burn", "combos"])
    assert(first.skills[key] > 0, key);
  await page.close();
}
// Exercise the remaining movement and death poses in separate real fights.
// The standard elite party cannot survive its last room.
async function extra(browser) {
  const { boot, single, build, plans } = require("./simulate.cjs");
  const api = boot();
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    serviceWorkers: "block",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  await page.route("https://game.test/**", (r) =>
    r.fulfill({ body: source, contentType: "text/html" }),
  );
  await page.goto("https://game.test/greed-and-graves-19/?dev=lab");
  const click = (id) => page.locator("#" + id).click();
  for (const kind of ["gargoyle", "mimic", "dragon"]) {
    const campaign = kind === "dragon";
    let save;
    if (campaign) {
      const e = single(api, 15, 42);
      build(api, e, plans.solitary);
      api.Rs(e, e.dungeon);
      save = api.storage;
    } else {
      const d = api.dungeonArt.eliteEncounters();
      d.entities = { 69: kind };
      d.orders = { 69: "retreat" };
      save = { "ronin.greeds-19.v1.auto": JSON.stringify(d) };
    }
    await page.evaluate((data) => {
      localStorage.clear();
      Object.assign(localStorage, data);
    }, save);
    await page.reload();
    await page.waitForSelector('body[data-graphics="ready"]');
    await click("allModes");
    await click(campaign ? "campaignPlay" : "enterClassic");
    if (campaign) {
      await page.waitForSelector(".dossier .mission");
      await click("close");
    }
    await page.evaluate(() => (window.framesSeen = new Set()));
    await click("invade");
    await click("fit");
    await page.waitForFunction(
      (id) => window.framesSeen.has(id + (id === "dragon" ? ":8" : ":1")) ||
        document.body.classList.contains("resolved"),
      kind,
      { timeout: 35000 },
    );
    const seen = await page.evaluate(() => [...window.framesSeen].sort());
    console.log(kind, campaign ? "Wave 15" : "retreat order", seen);
    assert(seen.includes(kind + (campaign ? ":8" : ":1")));
    assert.deepEqual(errors, []);
  }
  await page.close();
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
  });
  try {
    if (process.argv.includes("--extra")) {
      await extra(browser);
      return;
    }
    for (const dims of [
      [390, 844],
      [1366, 768],
    ])
      await play(browser, ...dims);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
