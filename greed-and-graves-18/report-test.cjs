const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM });
  try {
    const page = await b.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setContent(require("node:fs").readFileSync(__dirname+"/balance.html", "utf8"));
    for (const width of [1366, 390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(await page.locator("#bars button").count(), 15);
      assert.match(await page.innerText("#stats"), /76.6%/);
      assert(
        await page.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      await page.selectOption("#strategy", "openPost");
      assert.match(await page.innerText("#stats"), /73.2%/);
      await page.selectOption("#map", "fork");
      await page.locator("#bars button").last().click();
      assert.equal(await page.innerText("#sample"), "10 battles per version");
      await page.click("#reset");
      assert.equal(await page.innerText("#title"), "All waves");
      assert.deepEqual(errors, []);
      console.log(
        width,
        "px · 15 waves, filters, sample size, reset and page width passed",
      );
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
