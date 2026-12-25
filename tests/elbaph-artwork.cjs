// Serve on localhost as for elbaph-touch. Supply ART_PDF outside the repo to test real prints.
const { chromium } = require(process.env.PW_MODULE || 'playwright')
const assert = require('node:assert/strict')
const url = (process.env.RONIN_URL || 'http://localhost:8770') + '/tcg-practice/?v=local#artwork'
const pdf = process.env.ART_PDF
const portrait = { width: 768, height: 1024 }
const landscape = { width: 1024, height: 768 }
const phone = { width: 390, height: 800 }

;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BINARY || undefined })
  try {
    const context = await browser.newContext({
      viewport: portrait,
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce'
    })
    const p = await context.newPage()
    p.setDefaultTimeout(9000)
    const issues = []
    p.on('pageerror', (e) => issues.push(String(e)))
    p.on('console', (m) => {
      if (m.text().includes('Content Security Policy')) issues.push(m.text())
    })
    context.on('request', (r) => {
      const u = new URL(r.url())
      if (u.protocol === 'blob:') return
      if (
        r.method() !== 'GET' ||
        r.postData() ||
        u.origin !== new URL(url).origin ||
        !u.pathname.startsWith(new URL(url).pathname) ||
        /\.jpe?g|\.pdf/i.test(r.url())
      )
        issues.push(r.url())
    })
    const cmd = (k) => p.locator('[data-cmd="' + k + '"]:visible')
    const tap = (k) => cmd(k).tap()
    const overlay = (k) => p.locator('#overlay [data-cmd="' + k + '"]').tap()
    async function shot(name) {
      await p.waitForTimeout(100)
      assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth), name + ' overflow')
      if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE + '/' + name + '.png' })
    }
    async function select(file) {
      const [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.locator('#artFile').tap()])
      await chooser.setFiles(file)
      await p.waitForFunction(() => !document.querySelector('[aria-busy=true]'))
    }
    async function openOffline() {
      await p.goto(url)
      await p.locator('#artFile').waitFor()
      await p.waitForFunction(() => navigator.serviceWorker?.controller)
      await context.setOffline(true)
    }
    const snapshot = () =>
      p.evaluate(() => [
        localStorage.getItem('op-practice-1/match'),
        localStorage.getItem('op-practice-1/decks')
      ])
    await openOffline()
    await shot('picker')
    await select({ name: 'wrong.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.5\n%%EOF') })
    assert.match(await p.locator('#artStatus').innerText(), /0 of 20/)
    assert.equal(await p.locator('[data-print]').count(), 0)
    await tap('close')
    await tap('builder')
    await tap('build:deck')
    assert.equal(await p.locator('.stack').count(), 20)
    assert.equal(await p.locator('#total').innerText(), '50')
    await shot('default-deck')
    await tap('build:exit')
    assert.deepEqual(issues, [])
    if (!pdf)
      return console.log(
        'Default gallery and invalid file passed. Provide ART_PDF for the full local image test.'
      )
    await tap('artwork')
    await select(pdf)
    await p.getByText('Saved in this browser', { exact: true }).waitFor()
    await shot('saved')
    await overlay('builder')
    assert.equal(await p.locator('.stack .localPrint').count(), 20)
    const dimensions = await p.evaluate(async () => {
      const faces = [...document.querySelectorAll('.stack .localPrint')]
      return Promise.all(
        faces.map(async (el) => {
          const img = new Image()
          img.src = getComputedStyle(el).backgroundImage.slice(5, -2)
          await img.decode()
          return [el.dataset.print, img.naturalWidth, img.naturalHeight, img.src.startsWith('blob:')]
        })
      )
    })
    assert.equal(new Set(dimensions.map((d) => d[0])).size, 20)
    assert(dimensions.every(([, w, h, local]) => w === 600 && h === 838 && local))
    for (const [size, cols, name] of [
      [portrait, 4, 'deck-portrait'],
      [phone, 4, 'deck-phone'],
      [landscape, 5, 'deck-landscape']
    ]) {
      await p.setViewportSize(size)
      assert.equal(
        await p
          .locator('#stacks')
          .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length),
        cols
      )
      await shot(name)
    }
    await tap('build:inspect:OP17-086')
    await p.locator('.facsimile').tap()
    await p.locator('.magnified').waitFor()
    await shot('zoom')
    await p.locator('.facsimile').tap()
    await overlay('build:minus:OP17-086')
    assert.equal(await p.locator('#total').innerText(), '49')
    assert(await p.locator('#gallerySave').isDisabled())
    await tap('close')
    assert.equal(await p.locator('.stack[data-cmd$="086"] i').count(), 2)
    await tap('build:cards')
    await p.locator('#name').fill('Island practice')
    await tap('build:plus:OP17-084')
    await tap('build:deck')
    assert.equal(await p.locator('#total').innerText(), '50')
    await tap('build:gallerySave')
    await tap('use:0:1')
    assert.equal(await p.locator('.banner [data-print="OP17-079"]').count(), 2)
    await tap('start')
    await tap('do:keep')
    await p.locator('.hand .localPrint').first().waitFor()
    await shot('local-match')
    const saved = await snapshot()
    assert(saved.every((s) => s && !s.includes('blob:') && !s.includes('.pdf')))
    await p.reload()
    await p.locator('.hand .localPrint').first().waitFor()
    assert.deepEqual(await snapshot(), saved)
    assert.equal(await p.locator('.field [data-print="OP17-079"]').count(), 2)
    await tap('settings')
    await tap('artwork')
    await tap('forgetArt')
    await tap('removeArt')
    await p.locator('#artFile').waitFor()
    await tap('close')
    await p.reload()
    await p.locator('.table').waitFor()
    assert.deepEqual(await snapshot(), saved)
    assert.equal(await p.locator('[data-print]').count(), 0)
    const cache = await p.evaluate(async () => {
      let urls = []
      for (const name of await caches.keys())
        urls.push(...(await (await caches.open(name)).keys()).map((k) => k.url))
      return urls
    })
    assert(cache.some((u) => u.endsWith('/artwork.mjs')))
    assert(!cache.some((u) => /\.jpg|\.jpeg|\.pdf|^blob:/i.test(u)))
    await tap('settings')
    await tap('artwork')
    await p.locator('#rememberArt').tap()
    await select(pdf)
    await p.getByText('Active until you reload').waitFor()
    await p.reload()
    await p.locator('.table').waitFor()
    assert.equal(await p.locator('[data-print]').count(), 0)
    await p.addInitScript(() =>
      Object.defineProperty(window, 'indexedDB', {
        get() {
          throw Error('Blocked')
        }
      })
    )
    await p.reload()
    await tap('settings')
    await tap('artwork')
    await select(pdf)
    await p.getByText('Active until you reload').waitFor()
    assert.match(await p.locator('#artStatus').innerText(), /Storage unavailable/)
    assert.deepEqual(await snapshot(), saved)
    assert.deepEqual(issues, [])
    console.log(
      'Offline picker, 20 exact JPEGs, gallery sizes, zoom, edits, reload, removal, session-only, denied storage and request checks passed.'
    )
  } finally {
    await browser.close()
  }
})()
