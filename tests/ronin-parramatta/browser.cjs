// Serve the repository or exported map, then run RONIN_URL=http://127.0.0.1:8770 node tests/ronin-parramatta/browser.cjs
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium, webkit } = require(process.env.PW_MODULE || 'playwright');
const root = new URL((process.env.RONIN_URL || 'http://127.0.0.1:8770').replace(/\/?$/, '/'));
const host = new URL('tests/other-game/', root).href;
const allowed = ['shared/ronin-parramatta/', 'parramatta-park-v3/'].map(p => new URL(p, root).href);
const engine = process.env.BROWSER || 'chromium', shots = process.env.SCREENSHOT_DIR;

async function smoke(browser) {
  const page = await browser.newPage({viewport:{width:768,height:1024}, hasTouch:true, serviceWorkers:'block'});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.route('**/*', route => {
    const url = route.request().url();
    if (url === host) return route.fulfill({ contentType:'text/html', body:
      '<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas>' });
    if (allowed.some(prefix => url.startsWith(prefix)) || /^(blob|data):/.test(url)) return route.continue();
    errors.push('Unexpected dependency ' + url);
    return route.abort();
  });
  await page.goto(host);
  await page.evaluate(async () => {
    const {loadParramatta} = await import('../../shared/ronin-parramatta/index.js');
    const T = await import('../../parramatta-park-v3/js/vendor/three-bundle.min.js');
    const check = (ok, message) => { if (!ok) throw Error(message); };
    localStorage.setItem('other-game', 'saved');
    const canvas = document.querySelector('canvas');
    const map = await loadParramatta({canvas, preset:'low', time:'midday'});
    for (const id of ['ogh','powerhouse','stadium','cathedral','square'])
      check(map.landmarks.some(mark => mark.id === id), 'Missing landmark ' + id);
    const p = {x:791,z:-311};
    check(map.clearance(p.x,p.z)<0 && map.constrainNorth(p) && map.clearance(p.x,p.z)>=0, 'Victoria Road');
    check(map.clearance(372,-472)>0, 'West of Victoria Road');
    check(map.overWater(1035,146) && !map.overWater(466.6,-156.5), 'River boundary');
    check(map.roofAt(789.2,-159.3,100)>48, 'Spire height');
    const path = y => map.solids.crosses({x:780,y,z:-159.3}, {x:799,y,z:-159.3}, .25, 1.6);
    check(path(30) && !path(110), 'Path through and above spire');

    // This host owns the marker, camera and frame loop. No game boot or wildlife scripts.
    const focus = new T.Vector3(466.6, map.heightAt(466.6,-156.5), -156.5);
    check(Number.isFinite(focus.y) && map.floorAt(focus.x,focus.z,100) === focus.y, 'Open pitch');
    const marker = new T.Mesh(new T.BoxGeometry(6,10,6), new T.MeshBasicMaterial({color:0xff4178}));
    marker.position.copy(focus).y += 5;
    map.scene.add(marker);
    map.camera.position.set(374,183,16);
    map.camera.lookAt(focus);
    const lights = map.scene.getObjectByName('stadium-floodlights');
    window.frame = night => {
      if (night) map.setTime('night');
      map.resize(innerWidth, innerHeight);
      map.update(1/60,focus);
      map.render(1/60);
      check(lights.visible === night, 'Floodlights');
      check(Math.abs(map.camera.aspect - innerWidth/innerHeight)<.001, 'Camera aspect');
      const gl = map.renderer.getContext(), pixel = new Uint8Array(4), colours = new Set();
      for (let i=1; i<10; i++) {
        gl.readPixels(canvas.width*i/10,canvas.height/2,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        colours.add(pixel.join());
      }
      check(colours.size>2 && gl.getError()===gl.NO_ERROR, 'Blank or invalid WebGL frame');
    };
    window.finish = () => {
      map.scene.remove(marker);
      marker.geometry.dispose();
      marker.material.dispose();
      let disposed = false;
      const release = map.renderer.dispose.bind(map.renderer);
      map.renderer.dispose = () => { disposed = true; release(); };
      map.dispose();
      check(disposed, 'Renderer was not released');
      check(localStorage.length===1 && localStorage.getItem('other-game')==='saved' && !sessionStorage.length, 'Storage changed');
    };
  });
  for (const night of [false,true]) {
    if (night) await page.setViewportSize({width:1024,height:768});
    await page.evaluate(value => window.frame(value), night);
    if (shots) {
      mkdirSync(shots, {recursive:true});
      await page.screenshot({path:join(shots, engine + (night ? '-night.png' : '-day.png'))});
    }
  }
  await page.evaluate(() => window.finish());
  assert.deepEqual(errors, []);
  console.log(engine, 'isolated map, landmarks, collisions, day/night, resize and teardown passed');
}

(async () => {
  const browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({
    executablePath:process.env.CHROME_BINARY || undefined,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  });
  try { await smoke(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
