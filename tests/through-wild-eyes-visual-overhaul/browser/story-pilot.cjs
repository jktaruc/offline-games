// Player-level checks only. Read on-screen cues, never game globals or coordinates.
// Run via river-play.py, which serves an isolated loopback build and browser profile.
const { appendFileSync } = require('node:fs');
const { join } = require('node:path');
const { setTimeout: wait } = require('node:timers/promises');
const [, , driver, url, args] = process.argv;
const pw = require(driver);
const opt = JSON.parse(args);
const path = name => join(opt.evidence, name);
const start = performance.now();
const seconds = () => (performance.now() - start) / 1000;
const log = (...items) => appendFileSync(path('flight.log'), [seconds().toFixed(2), ...items].join(' ') + '\n');

// The public touchscreen.tap handles individual taps. For held contacts WebKit
// 26.5 uses one changed touch per command, whereas CDP expects the active set.
async function contacts(page) {
  const cdp = opt.browser === 'chromium';
  const session = cdp ? await page.context().newCDPSession(page)
    : page._connection?.toImpl?.(page)?.delegate?._pageProxySession;
  if (!session) throw Error('WebKit hold gestures need Playwright 1.62 with its bundled browser');
  const fingers = new Map();
  return async (type, id, x, y) => {
    const point = { id, x: Math.round(x), y: Math.round(y) };
    if (type === 'touchEnd') fingers.delete(id);
    else fingers.set(id, point);
    log(type, id, point.x, point.y, 'active', fingers.size);
    await session.send('Input.dispatchTouchEvent', {
      type, touchPoints: cdp ? [...fingers.values()] : [point],
    });
  };
}

async function controls(page) {
  const send = opt.touch && await contacts(page);
  const button = { f: '#bSense', e: '#bLand', r: '#bCall' };
  let held = [], origin, primary;
  async function center(selector) {
    const box = await page.locator(selector + ':visible').boundingBox();
    if (!box) throw Error('Missing control ' + selector);
    return [box.x + box.width / 2, box.y + box.height / 2];
  }
  async function steer(next) {
    if (held.join() === next.join()) return;
    if (opt.touch) {
      const x = +next.includes('ArrowRight') - next.includes('ArrowLeft');
      const y = +next.includes('ArrowDown') - next.includes('ArrowUp');
      if (x || y) {
        if (!origin) {
          origin = await center('#stickBase');
          await send('touchStart', 1, ...origin);
        }
        const d = 50 / Math.hypot(x, y);
        await send('touchMove', 1, origin[0] + d * x, origin[1] + d * y);
      } else if (origin) {
        await send('touchEnd', 1, ...origin);
        origin = null;
      }
      if (next.includes('Space') && !primary) {
        primary = await center('#bPrimary');
        await send('touchStart', 2, ...primary);
      } else if (primary && !next.includes('Space')) {
        await send('touchEnd', 2, ...primary);
        primary = null;
      }
    } else {
      for (const key of held.filter(k => !next.includes(k))) {
        await page.keyboard.up(key);
        log('Release', key);
      }
      for (const key of next.filter(k => !held.includes(k))) {
        await page.keyboard.down(key);
        log('Hold', key);
      }
    }
    held = next;
  }
  async function tap(key) {
    await steer([]);
    if (opt.touch) {
      await page.locator(button[key]).tap();
      log('Tap', button[key]);
    } else {
      await page.keyboard.press(key);
      log('Press', key);
    }
  }
  return { steer, tap };
}

function course(screen) {
  if (/Hold (Let go|Take off)/.test(screen)) return ['Space'];
  const keys = [], turn = screen.match(/(Left|Right) (\d+)°/);
  if (turn && Number(turn[2]) >= 15) keys.push('Arrow' + turn[1]);
  if (screen.includes('· Climb ·')) keys.push('ArrowUp', 'Space');
  else if (screen.includes('· Descend ·')) keys.push('ArrowDown');
  return keys;
}

async function play(page) {
  const errors = [], shots = new Set();
  page.setDefaultTimeout(180000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('crash', () => errors.push('Browser crashed'));
  async function capture(name) {
    if (shots.has(name)) return;
    if(opt.draw_every>1 && name!=='timeout'){
      await page.evaluate(()=>{ window.captureFrame=true; });
      await page.waitForFunction(()=>!window.captureFrame,null,{timeout:30000});
    }
    await page.screenshot({ path: path(name + '.png') });
    shots.add(name);
    if (name === '1' && opt.width < opt.height && opt.width <= 700) {
      // Measure rendered guidance, including the real device safe area.
      // No use of animal state, map coordinates or hidden waypoints.
      const prompt = page.locator('#prompt.on:visible');
      const areas = await prompt.count() ? await prompt.boundingBox() : null;
      if (areas) {
        for (const id of ['bSense','bCall','bLand','bPrimary','stickBase']) {
          const button = page.locator('#' + id + ':visible');
          if (!await button.count()) continue;
          const r = await button.boundingBox();
          if (!r) continue;
          const dx = Math.min(r.x + r.width, areas.x + areas.width) - Math.max(r.x, areas.x);
          const dy = Math.min(r.y + r.height, areas.y + areas.height) - Math.max(r.y, areas.y);
          if (dx > 3 && dy > 3) throw Error('Opening hint touches ' + id);
        }
        log('Opening hint clear of controls');
      }
    }
    log('Capture', name);
  }
  if (opt.draw_every > 1) {
    // Software GPU diagnostics only. Leave the game clock and every input
    // untouched. No simulation data crosses the browser boundary.
    log('Sampled 3D draws, interval', opt.draw_every);
    await page.addInitScript(n=>{
      const raf=window.requestAnimationFrame.bind(window);
      const sample=()=>{
        const w=window.__twe?.W;
        if (!w?.render) return raf(sample);
        const draw=w.render;
        let frames=0;
        w.render=function(...args){
          if(frames++%n===0 || window.captureFrame){
            const result=draw.apply(this,args);
            window.captureFrame=false;
            return result;
          }
        };
      };
      raf(sample);
    },opt.draw_every);
  }
  const entry=await page.goto(url, { waitUntil: 'domcontentloaded' });
  if(opt.offline) {
    const proof=await page.evaluate(async()=>{
      let unreachable=false;
      try {await fetch('/probe-'+Date.now(),{cache:'no-store'});} catch {unreachable=true;}
      return {unreachable,worker:navigator.serviceWorker.controller?.scriptURL,online:navigator.onLine};
    });
    log('Offline proof',entry.fromServiceWorker(),JSON.stringify(proof));
    if(!entry.fromServiceWorker() || !proof.worker || !proof.unreachable) throw Error('Expected an offline worker response');
    log('Offline navigation from worker');
  }
  if (!opt.direct) {
    await page.getByRole('button', { name: opt.feather ? /The Lost Feather/ : /River of Blossom|A Night to Remember/ }).tap();
    log('Tap launch');
  }
  const input = await controls(page);
  const headings = opt.feather
    ? ['Meet Pip','Fly together','Find shelter','Look for clues','Listen for Pip','Rejoin Pip','Lead Pip home']
    : ['Leave the colony','Find the flowers','Drink nectar','Spread pollen','Follow the river','Discover Powerhouse','Return to Mum'];
  const hud = page.locator('#obj:visible, #prompt.on, #summary.on, #bAuto.on, #toast.on, #nightSkip:visible');
  let stages = '', lastCue = '', lastAction = '', lastTap = -Infinity, called = false;
  while (seconds() < opt.timeout) {
    await wait(85);
    if (errors.length) throw Error(errors.join('\n'));
    const panels = (await hud.allInnerTexts()).map(text => text.replace(/\s+/g, ' ').trim());
    const screen = panels.join(' | ');
    if (screen !== lastCue) log(screen);
    lastCue = screen;
    if (panels.includes('Guide') || panels.includes('Auto')) throw Error('Guidance activated');
    if (opt.feather && screen.includes('Pip followed you home')) {
      await capture('home');
      if(stages!=='1234567' || !screen.includes(opt.far?'Far shelter':'Near shelter'))throw Error('Incorrect ending '+screen);
      const record=(await page.context().storageState()).origins.flatMap(o=>o.localStorage).find(k=>k.name==='twe-visual-overhaul-save');
      const bird=JSON.parse(record?.value||'{}').species?.cockatoo;
      if(bird?.story?.lostFeather?.wins!==1 || bird.wild?.lostFeather) throw Error('Missing win or stale checkpoint');
      log('Saved one win',seconds(),screen);
      if(opt.replay){
        await page.locator('#sumAgain').tap();
        await page.locator('#obj:visible').filter({hasText:'Meet Pip'}).waitFor();
        await capture('replay');
      }
      return;
    }
    if (screen.includes('Back among the colony')) {
      await capture('home');
      if (stages !== '1234567' || !screen.includes('2 flowering trees') || opt.call && !called)
        throw Error('Incomplete flight ' + stages + ' ' + screen);
      console.log(seconds().toFixed(1) + 's', screen);
      // Inspect only the completed score after leaving flight. No save reads while steering.
      const state = await page.context().storageState();
      const record = state.origins.flatMap(site => site.localStorage)
        .find(item => item.name === 'twe-visual-overhaul-save');
      const win = JSON.parse(record?.value || '{}').species?.flyingfox?.story?.dusk;
      log('Saved score', JSON.stringify(win));
      if (!win?.done || win.runs !== 1 || win.wins !== 1) throw Error('Expected one saved win');
      if (opt.call && screen.includes('A Night to Remember') && !shots.has('reply'))
        throw Error('Missing visible reply to the home call');
      if (opt.skip && !shots.has('reunion')) throw Error('Missed skippable reunion');
      if (opt.replay) {
        await page.locator('#sumAgain').tap();
        log('Tap replay');
        await page.locator('#obj:visible').filter({ hasText:'Leave the colony' }).waitFor();
        await capture('replay');
        if (errors.length) throw Error(errors.join('\n'));
      }
      return;
    }
    if (screen.includes('Skip reunion')) {
      await capture('reunion');
      await input.steer([]);
      if (opt.skip && !shots.has('skip')) {
        shots.add('skip');
        await page.locator('#nightSkip').tap();
        log('Skip reunion');
      }
      continue;
    }
    const current = headings.findIndex(label => screen.includes(label));
    if (current < 0) continue;
    const number = String(current + 1);
    if (!stages.endsWith(number)) {
      stages += number;
      console.log(seconds().toFixed(1) + 's', screen);
      if (number === '1' && opt.mute) {
        await page.locator('#bMenu').tap();
        const slider = page.locator('#a_master');
        await slider.tap({ position: { x: 1, y: 6 } });
        if (Number(await slider.inputValue()) !== 0) throw Error('Could not mute Master');
        log('Pause, Master 0, Resume');
        await capture('muted');
        await page.locator('#menuX').tap();
      }
      if (number === '1' && opt.feather) await wait(1300);
      if (number === '1' && !opt.feather) {
        // Give WebGL time to composite the opening pair on a slow browser.
        // A pause to mute can span the short reply, so don't wait twice.
        if (!opt.mute) await page.locator('#kinSignal:visible').waitFor({ timeout: 30000 });
        else await wait(500);
      }
      await capture(number);
      if (opt.first_gum && stages === '1234') {
        log('First gum only. Return flight not tested.');
        console.log('Smoke only. First gum reached.');
        return;
      }
    }
    if (opt.feather) {
      const action=/Tap Share|Share the gumnut/.test(screen)?(opt.keep?'r':'e'):
        opt.far && number==='3' && /Pip vanished! Perch/.test(screen)?'f':
        /Tap Perch/.test(screen)?'e':/Tap Look/.test(screen)?'f':
        /Tap Call|Tap Lead home|Lead home or/.test(screen)?'r':null;
      if(action && (action!==lastAction || seconds()-lastTap>5)) {
        await input.tap(action);
        lastTap=seconds();
      }else await input.steer(course(screen));
      lastAction=action;
      if(screen.includes('Pip!'))await capture('answer');
      if(screen.includes('points across'))await capture('clue');
      if(screen.includes('Wait for Pip'))await capture('waiting');
      continue;
    }
    if (number === '7' && opt.call && !called) {
      await input.tap('r');
      called = true;
    }
    if (/Mum[’']s call/.test(screen)) await capture(called ? 'reply' : 'opening-call');
    const action = /Tap Sniff/.test(screen) ? 'f' : /Tap (Hang|Feed)/.test(screen) ? 'e' : null;
    // On slow WebGL the prompt may survive for several polls after a tap.
    if (action && (action !== lastAction || seconds() - lastTap > 3)) {
      await input.tap(action);
      lastTap = seconds();
    } else await input.steer(course(screen));
    lastAction = action;
    if (screen.includes('Drinking nectar')) await capture('nectar-' + number);
    if (number === '5' && /separat|alone|fall quiet|lost sight|fade|vanish|scatter|Just you and the sunset/i.test(screen))
      await capture('separation');
    if (screen.includes('Branch in reach')) await capture('branch-' + number);
    if (number === '6' && Number(screen.match(/· (\d+) m\b/)?.[1]) < 112) await capture('powerhouse');
  }
  await capture('timeout');
  throw Error('Flight timed out. See flight.log.');
}

(async () => {
  const browser = await pw[opt.browser].launch({
    args:opt.browser==='chromium'?['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-compositing']:[],
    executablePath: process.env['TWE_' + opt.browser.toUpperCase()], timeout: 90000,
  });
  try {
    const viewport = { width: opt.width, height: opt.height };
    const context = await browser.newContext({
      viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 1,
      recordVideo: opt.video ? { dir: opt.evidence, size: viewport } : undefined,
    });
    if(opt.offline) {
      const warm=await context.newPage();
      await warm.goto(new URL('./?q=low',url).href,{waitUntil:'domcontentloaded'});
      await warm.waitForFunction(()=>navigator.serviceWorker?.controller,null,{timeout:180000});
      log('Warm worker',await warm.evaluate(()=>navigator.serviceWorker.controller.scriptURL));
      await warm.evaluate(()=>fetch('/__offline_test__').then(r=>{if(r.status!==204)throw Error('Disconnect failed');}));
      await wait(250);
      await warm.close();
      await context.setOffline(true);
    }
    const page = await context.newPage();
    log(new Date().toISOString(), opt.browser, browser.version(), url, args);
    try {
      await play(page);
    } finally {
      await context.close();
      if (opt.video) {
        await page.video().saveAs(path('flight.webm'));
        await page.video().delete();
      }
    }
  } finally {
    await browser.close();
  }
})().catch(error => { log('FAILED', error.stack); console.error(error); process.exitCode = 1; });
