const { chromium } = require("playwright"),
  assert = require("assert/strict"),
  fs = require("fs");
const { boot, start, run, build, plans } = require("./simulate.cjs");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
  });
  const server = require("node:http").createServer((req, res) => {
    const sw = req.url.endsWith("/sw.js");
    if (!sw && !req.url.endsWith("/") && !req.url.endsWith("/index.html"))
      return res.writeHead(404).end();
    res.setHeader("Content-Type", sw ? "text/javascript" : "text/html");
    res.end(fs.readFileSync(__dirname + (sw ? "/sw.js" : "/index.html")));
  });
  try {
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const snapshots = {},
      a = boot();
    let e = start(a, 42);
    for (let n = 1; n <= 15; n++) {
      build(a, e, plans.crown);
      a.Rs(e, e.dungeon);
      snapshots[n] = { ...a.storage };
      assert(run(a, e, true).core.hp);
    }
    const errors = [];
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    page.setDefaultTimeout(7500);
    page.on("pageerror", (e) => {
      console.error(e.stack.slice(0, 350));
      errors.push(e.message);
    });
    const url =
      "http://127.0.0.1:" + server.address().port + "/greed-and-graves-19/";
    await page.goto(url);
    await page.waitForFunction(
      () => navigator.serviceWorker.controller !== null,
    );
    await page.context().setOffline(true);
    const response = await page.reload();
    assert(response.fromServiceWorker());
    console.log("Offline reload served by service worker");
    const click = (id) => page.locator("#" + id).click();
    const next = async () => {
      await click("allModes");
      await click("campaignPlay");
      await page.waitForSelector("#sheet .mission");
      assert.equal(await page.locator(".road i").count(), 15);
    };
    const check = async (name) => {
      await page.waitForTimeout(250);
      const bounds = await page.evaluate(() =>
        Array.from(
          document.querySelectorAll(
            "#sheet[open],#sheet[open] #sheetBody,.road,#advance:not([hidden]),#mission:not([hidden])",
          ),
        )
          .filter((e) => e.offsetWidth && e.scrollWidth > e.clientWidth + 2)
          .map((e) => [e.id, e.scrollWidth, e.clientWidth]),
      );
      console.log(name, JSON.stringify(bounds));
      if (process.env.CAPTURES)
        await page.screenshot({
          path: process.env.CAPTURES + "/" + name + ".png",
        });
      assert.equal(bounds.length, 0);
    };
    await next();
    await check("first");
    await click("loadStarter");
    for (let [w, h] of [
      [320, 640],
      [844, 390],
      [1366, 768],
    ]) {
      await page.setViewportSize({ width: w, height: h });
      await click("mission");
      await check("prep" + w);
      await click("close");
    }
    await page.setViewportSize({ width: 390, height: 844 });
    for (let n of [1, 3, 15]) {
      if (n !== 1) {
        await page.evaluate((data) => {
          localStorage.clear();
          Object.assign(localStorage, data);
        }, snapshots[n]);
        await page.reload();
        await next();
        await check("wave" + n);
        const hint = await page.innerText(".takeaway");
        if (n === 3) assert.match(hint, /arrow|Archer/);
        if (n === 15) assert.match(hint, /Dragon/);
        await click("close");
      }
      await click("Monsters");
      for (const [key, unlock] of Object.entries({
        archer: 3,
        wraith: 5,
        troll: 8,
        mimic: 5,
        necromancer: 9,
        gargoyle: 10,
        lich: 12,
        dragon: 14,
      })) {
        const row = page.locator("#" + key);
        assert.equal(await row.isDisabled(), n < unlock);
        const text = await row.innerText();
        assert.match(text, /Lv/);
        assert.match(text, /cap/);
        assert.match(text, /cr/);
        if (n < unlock) assert.match(text, /renown/i);
      }
      if (n >= 3) await click("archer");
      else await click("goblin");
      await click("invade");
      await page.locator("#speeds button").last().click();
      await page.waitForSelector("#advance:not([hidden])", { timeout: 35000 });
      await check("receipt" + n);
      if (n === 3) {
        await page.setViewportSize({ width: 844, height: 390 });
        await check("receiptLandscape");
        await page.setViewportSize({ width: 390, height: 844 });
      }
      console.log(
        await page.innerText("#advance"),
        await page.innerText("#waveReceipt"),
      );
      if (n === 1) {
        await click("analysis");
        await page.waitForSelector("#nextResult");
        assert.match(await page.innerText("#sheetBody"), /Guards engaged/);
        await check("analysis18");
        await click("nextResult");
      } else await click("advance");
      if (n === 3) {
        await page.waitForSelector(".triumph");
        await check("chapter");
        await click("close");
      }
      if (n === 15) {
        await page.waitForSelector(".crown");
        await check("victory");
        assert.equal(await page.locator(".roll li").count(), 15);
      } else {
        await page.waitForSelector(".dossier .mission");
        await check("next" + n);
        assert(
          (await page.innerText(".mission")).includes(
            "Wave " + (n + 1) + "/15",
          ),
        );
        await click("close");
      }
    }
    await page.reload();
    await click("allModes");
    await click("campaignPlay");
    await page.waitForSelector(".crown");
    assert.equal(await page.locator(".roll li").count(), 15);
    await click("close");
    for (const kind of ["classic", "daily", "rogue", "endless", "sandbox"]) {
      await click("modes");
      await click("mode-" + kind);
      await page.waitForSelector("#sheet[open] .dossier");
      assert.equal(await page.locator(".dossier .mission").count(), 0);
      await click("close");
    }
    const saved = await page.evaluate(() => ({ ...localStorage }));
    const dev = await page.goto(url + "?dev=showcase");
    assert(dev.fromServiceWorker());
    await page.waitForSelector("body.running #trial");
    await page.locator("#trial").selectOption("13");
    await page.waitForTimeout(350);
    await page.locator("#trialNext").click();
    assert.equal(await page.inputValue("#trial"), "14");
    assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), saved);
    console.log("Developer link available offline. Saved campaign untouched.");
    await click("back");
    await page.waitForURL(url);
    await click("allModes");
    await click("campaignPlay");
    await page.waitForSelector(".crown");
    assert.equal(await page.locator(".roll li").count(), 15);
    assert.deepEqual(errors, []);
    console.log("UI checks passed");
  } finally {
    server.close();
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
