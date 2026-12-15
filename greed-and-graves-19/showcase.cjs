const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      serviceWorkers: "block",
    });
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.stack.slice(0, 420));
    });
    const source = fs.readFileSync(__dirname + "/index.html", "utf8");
    await page.route("https://game.test/**", (r) =>
      r.fulfill({ body: source, contentType: "text/html" }),
    );
    await page.addInitScript(() => {
      localStorage.setItem("ronin.greeds-19.active", "campaign");
    });
    await page.goto("https://game.test/greed-and-graves-19/?dev=showcase");
    page.setDefaultTimeout(12000);
    const pick = page.locator("#trial");
    await page.waitForSelector("body.running #trial");
    console.log(
      "running",
      await page.title(),
      await page.locator("dialog[open]").count(),
    );
    assert.equal(await pick.locator("option").count(), 17);
    const snap = async (name) => {
      if (process.env.CAPTURES)
        await page.screenshot({
          path: process.env.CAPTURES + "/demo" + name + ".png",
        });
    };
    await page.waitForTimeout(3300);
    await snap("start");
    await page.locator("#speeds button").last().click();
    for (let i = 1; i <= 17; i++) {
      await page.waitForFunction(
        (v) => document.querySelector("#trial").value === String(v),
        i % 17,
        { timeout: 26000 },
      );
      console.log(
        "auto",
        await pick.evaluate((e) => e.selectedOptions[0].text),
      );
      assert(!errors.length);
      assert(
        await page.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
    }
    await pick.selectOption("6");
    assert.equal(
      await page.locator("#loop").getAttribute("aria-pressed"),
      "false",
    );
    await page.waitForTimeout(7500);
    assert.equal(await pick.inputValue(), "6");
    await page.locator("#trialNext").click();
    assert.equal(await pick.inputValue(), "7");
    await page.locator("#restart").click();
    await page.locator("#pause").click();
    assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), {
      "ronin.greeds-19.active": "campaign",
    });
    await page.setViewportSize({ width: 320, height: 640 });
    await page.waitForTimeout(450);
    await snap("small");
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    await page.locator("#back").click();
    await page.waitForURL("https://game.test/greed-and-graves-19/");
    assert(!(await page.locator("#showcase").count()));
    assert.deepEqual(errors, []);
    console.log(
      "Showcase completed a full cycle, isolated, restarted, paused and exited. Saved keys unchanged.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
