// Run on the default two-animal Pages preview. Use an isolated browser context.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const origin = process.env.RONIN_URL || 'http://127.0.0.1:8780';
const folder = process.env.SHOTS;
const ids = ['cockatoo', 'flyingfox'];
const wild = ['duck', 'ibis', 'possum', 'waterdragon', 'kookaburra'];
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1024, height: 768 },
      isMobile: true,
      hasTouch: true,
      serviceWorkers: 'block',
    });
    page.setDefaultTimeout(120000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const shot = async (name) => {
      if (folder) {
        fs.mkdirSync(folder, { recursive: true });
        await page.screenshot({ path: path.join(folder, name + '.png') });
      }
    };
    const records = Object.fromEntries(
      wild.map((id, i) => [id, { distance: 241 + i, life: { gen: 3, chapter: 2, done: [] } }]),
    );
    await page.addInitScript((species) => {
      localStorage.setItem(
        'twe-visual-overhaul-save',
        JSON.stringify({
          schema: 5,
          current: 'duck',
          species,
          settings: { tips: false },
          sandbox: { species: 'ibis' },
          achievements: [],
          encyclopedia: [],
          codex: [],
          photos: 0,
          tutorials: {},
        }),
      );
    }, records);
    await page.goto(origin + '/through-wild-eyes-visual-overhaul/?q=low&species=duck');
    await page.waitForFunction(() => window.TWE?.tReady && !document.querySelector('#ldPicks').hidden);
    const choices = () =>
      page.locator('#ldPicks .pick:visible').evaluateAll((nodes) => nodes.map((el) => el.id));
    const picks = ['ldRiver', 'ldCockatoo', 'ldBat'];
    assert.deepEqual(await choices(), picks);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'ldCockatoo');
    await shot('selection');
    await page.locator('#ldTour').tap();
    assert.deepEqual(await choices(), picks);
    await page.locator('#ldBat').tap();
    await page.waitForFunction(() => window.__twe?.started);
    const result = await page.evaluate((wild) => {
      const g = (window.g = __twe);
      g.renderer.setAnimationLoop(null);
      if (g.mode !== 'tour' || g.animal.species.id !== 'flyingfox') throw Error('Tour or query override');
      const tour = g.tour;
      for (const species of wild) {
        g.setSpecies(species);
        for (const mode of ['career', 'journey', 'daily', 'sandbox'])
          g.setMode(mode, { def: { species }, cfg: { species } });
        if (g.tour !== tour || g.animal.species.id !== 'flyingfox' || g.animals[species])
          throw Error('Unavailable animal entered ' + species);
      }
      const counts = [g.ducks.birds, g.ibises.birds, g.possums.list, g.dragons.list, g.kookas.list].map(
        (list) => list.filter((a) => a.model.root.parent).length,
      );
      g.setMode('free');
      document.activeElement.blur();
      return { build: TWE.build, counts };
    }, wild);
    assert(result.counts.every((n) => n > 0));
    console.log('Saved selection, URL, tour, stale mode requests and NPCs', result);
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.keyboard.press('m');
    const cards = page.locator('#animals .animal');
    assert.deepEqual(await cards.evaluateAll((nodes) => nodes.map((el) => el.dataset.id)), ids);
    await shot('menu');
    await page.locator('#mSandbox').tap();
    assert.deepEqual(
      await page.locator('#sbSp option').evaluateAll((nodes) => nodes.map((el) => el.value)),
      ids,
    );
    await page.locator('#sbSp').selectOption('cockatoo');
    await page.locator('#sbGo').tap();
    assert.deepEqual(await page.evaluate(() => [g.mode, g.animal.species.id]), ['sandbox', 'cockatoo']);
    await page.evaluate(() => {
      g.setMode('free');
      const day = g.M.dateKey();
      g.save.daily = {
        [day]: {
          species: 'duck',
          title: 'Earlier challenge',
          best: 44,
          runs: 3,
          medal: 'Gold',
          kind: 'course',
        },
      };
      g.hud.openMenu();
    });
    await page.locator('#mDaily').tap();
    assert((await page.locator('#modeBody').textContent()).includes('Today: not tried yet'));
    await page.locator('#dailyGo').tap();
    const attempt = await page.evaluate(() => {
      const d = g.run.def;
      g.run.result = { failed: 'Time up', score: null };
      g.runEnd();
      return d.species;
    });
    assert(ids.includes(attempt));
    await page.locator('#sumAgain').tap();
    const end = await page.evaluate(() => {
      g.persist();
      const saved = JSON.parse(localStorage.getItem('twe-visual-overhaul-save'));
      return {
        records: saved.species,
        retry: g.run.def.species,
        prior: saved.daily[g.M.dateKey()],
        streak: g.dailyStreak(),
      };
    });
    assert.equal(end.retry, attempt);
    assert.equal(end.prior.alternates[attempt].runs, 1);
    assert.equal(end.prior.alternates[attempt].best, null);
    assert.deepEqual([end.prior.species, end.prior.best, end.prior.runs, end.streak], ['duck', 44, 3, 1]);
    for (const id of wild) assert.deepEqual(end.records[id], records[id]);
    assert.deepEqual(errors, []);
    console.log('Both cards, Sandbox, daily score separation, retry and five stored records passed');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
