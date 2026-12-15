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
const ids = ["archer", "wraith", "troll"];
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
  await page.goto("https://game.test/greed-and-graves-17b/");
  const click = (id) => page.locator("#" + id).click();
  const snap = async (name) => {
    if (process.env.CAPTURES)
      await page.screenshot({
        path: process.env.CAPTURES + "/b" + width + name + ".png",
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
      special: id === "troll" ? 960 : 1220,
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
        special: 5,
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
    .filter({ hasText: "Hollow Guard" })
    .getByText("Load", { exact: true })
    .click();
  await page.waitForTimeout(250);
  await snap("preset");
  await click("Monsters");
  await page.locator("#archer").scrollIntoViewIfNeeded();
  await snap("arsenal");
  await click("archer");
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
  await page.waitForTimeout(3100);
  await snap("battle");
  for (const [ms, id] of [
    [7770, "wraith"],
    [11350, "troll"],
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
    "Arrows fired 3",
    "Wraiths resisted 8",
    "Trolls recovered 5",
  ])
    assert(report.includes(detail), detail);
  await click("close");
  await click("back");
  await page.evaluate(() => {
    const key = "ronin.greeds-17b.v1.auto",
      d = JSON.parse(localStorage.getItem(key));
    d.monsters = { 54: d.monsters[64], 56: d.monsters[59], 58: d.monsters[55] };
    d.entities = { 54: "troll", 56: "wraith", 58: "archer" };
    d.orders = { 54: "patrol", 56: "patrol", 58: "patrol" };
    localStorage.setItem(key, JSON.stringify(d));
  });
  await page.reload();
  await page.waitForSelector('body[data-graphics="ready"]');
  await click("allModes");
  await click("enterClassic");
  await click("invade");
  await measure();
  await click("fit");
  await page.waitForTimeout(5800);
  const moving = await stats();
  console.log(width, "patrol", moving.poses);
  assert.equal(errors.length, 0);
  for (const id of ids) {
    assert(first.fx.includes(id));
    for (const frame of [0, 3, 4, 5, 6, 7, 8])
      assert(first.poses.includes(id + ":" + frame), id + " pose " + frame);
    assert(
      moving.poses.some((x) => x === id + ":1" || x === id + ":2"),
      id + " walk",
    );
  }
  await page.close();
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
  });
  try {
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
