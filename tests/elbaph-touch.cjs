// Launch like tests/mobile-touch.cjs. Uses real touch events, accelerating only AI think time.
const { chromium } = require(process.env.PW_MODULE || 'playwright')
const assert = require('node:assert/strict')
const url = (process.env.RONIN_URL || 'http://127.0.0.1:8770') + '/tcg-practice/'
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_BINARY || undefined })
  try {
    const context = await b.newContext({
      viewport: { width: 1024, height: 768 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce'
    })
    const p = await context.newPage()
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e)
      console.error(e)
    })
    await p.addInitScript(() => {
      Math.random = () => 0.812
      const later = window.setTimeout
      window.setTimeout = (fn, ms, ...args) => later(fn, ms === 330 ? 25 : ms, ...args)
    })
    await p.goto(url)
    p.setDefaultTimeout(8000)
    const tap = (cmd) => p.locator('[data-cmd="' + cmd + '"]').tap()
    const shots = new Set()
    async function shot(name) {
      shots.add(name)
      await p.waitForTimeout(100)
      const box = await p.evaluate(() => [
        innerWidth,
        innerHeight,
        document.body.scrollWidth,
        document.body.scrollHeight
      ])
      console.log(name, ...box)
      assert(box[2] <= box[0])
      if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE + '/' + name + '.png' })
    }
    await shot('setup')
    const embed = await p.context().newPage()
    await embed.goto(url + 'index.html')
    await embed.evaluate((src) => {
      const frame = document.createElement('iframe')
      frame.src = src
      frame.width = 980
      frame.height = 730
      document.body.replaceChildren(frame)
    }, url)
    const inside = embed.frameLocator('iframe')
    await inside.locator('[data-cmd="option:order:AI"]').tap()
    await inside.locator('[data-cmd="start"]').tap()
    await inside.locator('[data-cmd="do:redraw"]').tap()
    await inside.locator('[data-cmd="do:end"]').waitFor()
    assert.equal(await embed.evaluate(() => JSON.parse(localStorage.getItem('op-practice-1/match')).first), 1)
    await embed.close()
    await p.evaluate(() => localStorage.clear())
    await p.reload()
    await p.setViewportSize({ width: 768, height: 1024 })
    await tap('builder')
    await p.locator('#query').fill('OP17-094')
    assert.equal(await p.locator('#grid article').count(), 1)
    await p.locator('#query').fill('')
    await shot('builder-portrait')
    await p.setViewportSize({ width: 1024, height: 768 })
    await p.locator('#name').fill('Elbaph · Test')
    await tap('build:minus:OP17-086')
    assert(await p.locator('#saveDeck').isDisabled())
    await tap('build:plus:OP17-084')
    await shot('builder')
    await tap('build:export')
    const raw = await p.locator('#raw').inputValue()
    await tap('close')
    await tap('build:import')
    await p.locator('#raw').fill(raw + '\n1 UNKNOWN-00')
    await tap('build:parse')
    assert((await p.locator('#problems').innerText()).includes('UNKNOWN-00'))
    await tap('close')
    await tap('build:save')
    await tap('use:0:1')
    await tap('select:1')
    await tap('use:1:1')
    await tap('start')
    await tap('pick:h-0')
    await tap('close')
    let rotated = false,
      restored = false
    for (let n = 0; n < 400; n++) {
      await p.waitForFunction(() => {
        const g = JSON.parse(localStorage.getItem('op-practice-1/match'))
        return !g.actor || g.winner !== null
      })
      const state = await p.evaluate(async () => {
        const g = JSON.parse(localStorage.getItem('op-practice-1/match'))
        if (g.winner !== null) return { winner: g.winner, num: g.number }
        const { engine, cards } = await import('./cards.mjs'),
          { choose } = await import('./policy.mjs')
        const v = engine.decision(g, 0),
          a = choose(v, cards, 'Balanced').move
        return {
          num: g.number,
          phase: v.phase,
          action: a,
          index: v.moves.indexOf(a),
          size: v.seats[0].field.length
        }
      })
      if (state.winner !== undefined) {
        await shot('result')
        console.log('Completed', state, n)
        assert(rotated && restored)
        assert.deepEqual(errors, [])
        return
      }
      if (state.phase === 'effect') {
        if (!restored) {
          const saved = await p.evaluate(() => localStorage.getItem('op-practice-1/match'))
          await p.evaluate(async () => {
            await navigator.serviceWorker.ready
          })
          await p.context().setOffline(true)
          await p.reload()
          await p.waitForSelector('[role=dialog]')
          assert.equal(await p.evaluate(() => localStorage.getItem('op-practice-1/match')), saved)
          restored = true
        }
        if (!shots.has('choice')) await shot('choice')
        await tap('resolve:' + state.index)
        continue
      }
      if (state.phase === 'main' && state.num >= 7 && !rotated && state.size >= 3) {
        await shot('landscape')
        const snapshot = await p.evaluate(() => localStorage.getItem('op-practice-1/match'))
        const session = await p.context().newCDPSession(p)
        const points = await p.evaluate(() =>
          [...document.querySelectorAll('.seat.Tide .card')].slice(0, 2).map((el, i) => {
            const r = el.getBoundingClientRect()
            return { id: i + 1, x: r.left + r.width / 2, y: r.top + r.height / 2 }
          })
        )
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: points.slice(0, 1)
        })
        await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points })
        await p.evaluate(() => window.dispatchEvent(new Event('orientationchange')))
        await session.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
        assert.equal(await p.locator('.card.selected').count(), 0)
        assert.equal(await p.evaluate(() => localStorage.getItem('op-practice-1/match')), snapshot)
        await p.setViewportSize({ width: 1024, height: 650 })
        await shot('compact')
        await p.setViewportSize({ width: 768, height: 1024 })
        await shot('portrait')
        rotated = true
      }
      if (state.num > 6 && ['block', 'counter'].includes(state.phase) && !shots.has(state.phase))
        await shot(state.phase)
      const a = state.action
      if (a.i != null) await tap('pick:' + (['play', 'counter'].includes(a.type) ? 'h' : '0') + '-' + a.i)
      await tap('do:' + a.type)
      if (a.j != null) await tap('target:' + (a.type === 'attack' ? 1 : 0) + '-' + a.j)
    }
    throw Error('Match did not finish.')
  } finally {
    await b.close()
  }
})()
