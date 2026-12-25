// Run against the same localhost server and Chromium installation as mobile-touch.cjs.
const { chromium } = require(process.env.PW_MODULE || 'playwright')
const assert = require('node:assert/strict')
const url = (process.env.RONIN_URL || 'http://127.0.0.1:8770') + '/tcg-practice/'
const landscape = { width: 1024, height: 768 },
  portrait = { width: 768, height: 1024 }
const device = { viewport: landscape, isMobile: true, hasTouch: true }
async function test(b) {
  const ctx = await b.newContext(device)
  const p = await ctx.newPage(),
    errors = []
  p.setDefaultTimeout(9000)
  p.on('pageerror', (e) => {
    console.error(e)
    errors.push(String(e))
  })
  await p.addInitScript(() => {
    Math.random = () => 0.812
  })
  await p.goto(url + '?v=test')
  const get = (cmd) => p.locator('[data-cmd="' + cmd + '"]')
  const tap = (cmd) => get(cmd).tap()
  const snap = async (name) => {
    if (process.env.TCG_SCREENSHOTS)
      await p.screenshot({ path: process.env.TCG_SCREENSHOTS + '/' + name + '.png' })
  }
  const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('ronin-tcg-1/match')))
  await p.waitForFunction(() => navigator.serviceWorker.controller)
  await snap('match-setup')
  await tap('settings')
  await tap('set:motion')
  await tap('close')
  await tap('builder')
  await snap('deck-builder')
  await tap('build:export')
  const raw = await p.inputValue('#raw')
  await tap('close')
  await tap('build:import')
  await p.fill('#raw', raw + '\n1 BAD-ID')
  await tap('build:parse')
  assert.match(await p.innerText('#problems'), /BAD-ID/)
  await p.fill('#raw', raw)
  await tap('build:parse')
  await p.setViewportSize(portrait)
  await p.fill('#name', 'Storm watch')
  await p.fill('#query', 'Genbu')
  await tap('build:minus:T01')
  assert(await get('build:save').isDisabled())
  await p.fill('#query', 'T15')
  await tap('build:plus:T15')
  assert.equal(await p.innerText('#count'), '50 / 50')
  await p.fill('#query', '')
  await p.selectOption('#filter', 'Blocker')
  assert.equal(await p.locator('article').count(), 2)
  await tap('build:save')
  await tap('use:0:2')
  await tap('select:1')
  await tap('use:1:2')
  await tap('option:style:Defensive')
  await tap('start')
  await tap('do:keep')
  await get('do:end').waitFor()
  const start = await saved()
  assert.deepEqual(start.decks[0], start.decks[1])
  assert.equal(start.style, 'Defensive')
  assert.equal(start.decks[0].name, 'Storm watch')
  await p.locator('.hand .legal').first().tap()
  await tap('view')
  await p.locator('.view').waitFor()
  await tap('close')
  await tap('do:play')
  await tap('home')
  await tap('builder')
  await p.fill('#name', 'Changed deck')
  await tap('build:minus:T15')
  await tap('build:plus:T01')
  await tap('build:save')
  await tap('close')
  await tap('start')
  assert.deepEqual((await saved()).decks, start.decks)
  const cdp = await ctx.newCDPSession(p)
  const touches = async (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const pts = await p
    .locator('.field')
    .last()
    .locator('button')
    .evaluateAll((els) =>
      els.map((el, id) => {
        const { x, y } = el.getBoundingClientRect()
        return { id: id + 1, x: x + 25, y: y + 25 }
      })
    )
  const before = await saved()
  await touches('touchStart', pts.slice(0, 1))
  await touches('touchStart', pts)
  assert.equal(await p.evaluate(() => RoninMobileInput.active.activePointers), 2)
  await p.evaluate(() => window.dispatchEvent(new Event('orientationchange')))
  await touches('touchCancel', [])
  await p.setViewportSize(landscape)
  assert.equal(await p.evaluate(() => RoninMobileInput.active.activePointers), 0)
  assert.deepEqual(before, await saved())
  await tap('do:end')
  await get('do:end').waitFor()
  await tap('pick:0-0')
  await tap('do:attack')
  await tap('target:1-0')
  await get('do:end').waitFor()
  const checkpoint = await saved()
  await ctx.setOffline(true)
  await p.reload()
  await get('do:end').waitFor()
  assert.deepEqual(await saved(), checkpoint)
  await p.close()
  const fresh = await ctx.newPage()
  await fresh.goto(url)
  await fresh.waitForSelector('.table')
  assert.deepEqual(
    await fresh.evaluate(() => JSON.parse(localStorage.getItem('ronin-tcg-1/match'))),
    checkpoint
  )
  await fresh.locator('[data-cmd="home"]').tap()
  await fresh.locator('[data-cmd="builder"]').tap()
  assert.equal(await fresh.inputValue('#name'), 'Changed deck')
  assert.deepEqual(errors, [])
  await ctx.close()
  console.log('Custom mirror, touch, rotation, edits, snapshot, warm offline reload and reopen passed')

  const q = await b.newPage(device)
  q.on('pageerror', (e) => errors.push(String(e)))
  await q.route('**/__embed', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body:
        '<meta name="viewport" content="width=device-width"><style>body{margin:0}iframe{width:100vw;height:100vh;border:0}</style><iframe src="' +
        url +
        '"></iframe>'
    })
  )
  await q.goto(new URL('/__embed', url).href)
  const frame = q.frameLocator('iframe')
  await frame.locator('[data-cmd=start]').tap()
  await frame.locator('[data-cmd="do:keep"]').tap()
  await frame.locator('[data-cmd="do:end"]').waitFor()
  assert.deepEqual(errors, [])
  console.log('Embedded match started')
}
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_BINARY || undefined })
  try {
    await test(b)
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
