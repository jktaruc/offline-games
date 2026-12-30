// Development-only multi-view tree bake. Run on a local vegetation fixture.
// Rows represent fixed rotations of the tree. The same silhouette remains at
// a site as the camera moves, avoiding view snapping or extra blended draws.
const { chromium } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const url = new URL(
  '/through-wild-eyes-vegetation/?q=medium&species=ibis&autostart=1',
  process.env.RONIN_URL || 'http://localhost:8770',
);
assert(['localhost', '127.0.0.1'].includes(url.hostname));
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const page = await browser.newPage({ serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 500));
    });
    await page.addInitScript(() => {
      Object.defineProperty(window, '__twe', {
        configurable: true,
        set(game) {
          Object.defineProperty(window, '__twe', { value: game, configurable: true });
          game.frame = () => {};
        },
      });
    });
    await page.goto(url.href);
    await page.waitForFunction(() => window.__twe?.started, null, { timeout: 120000 });
    const { src, coverage, frames } = await page.evaluate(async () => {
      const T = await import('../parramatta-park-v3/js/vendor/three-bundle.min.js');
      const { atlasBounds } = await import('./js/ronin-vegetation/crowns.js?v=' + TWE.build);
      const { trees } = __twe.W;
      __twe.renderer.setAnimationLoop(null);
      const spans = atlasBounds(T, trees);
      const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
      const cell = 192,
        angles = [0, 1.81, 4.11];
      const canvas = document.createElement('canvas');
      canvas.width = cell * spans.length;
      canvas.height = cell * angles.length;
      const c = canvas.getContext('2d', { willReadFrequently: true });
      renderer.setSize(2 * cell, 2 * cell);
      const scene = new T.Scene();
      const key = new T.DirectionalLight(0xfff1d4, 2.74);
      key.position.set(0.83, 0.85, 0.63);
      scene.add(key, new T.HemisphereLight(0xc5dffe, 0x797466, 1.32));
      const coverage = [],
        frames = [];
      for (const [i, [hi]] of trees.meshes.entries()) {
        const { w, h, bottom } = trees.impSize[i];
        const { x: lo, y: top } = spans[i];
        const a = new T.OrthographicCamera(-w, w, bottom + h * top, bottom + h * lo, 0.1, 210);
        a.position.z = 100;
        const group = new T.Group();
        for (const m of [hi.bark, hi.leaves]) {
          // The mobile shader decodes packed sRGB after the cutout. This
          // independent Lambert bake has no such hook. Restore hardware
          // decoding on a private texture without changing the running game.
          const map = m.material.map.clone();
          map.colorSpace = T.SRGBColorSpace;
          map.needsUpdate = true;
          const mat = new T.MeshLambertMaterial({
            color: m.material.color,
            map,
            side: m.material.side,
            alphaTest: m.material.alphaTest,
          });
          if (m === hi.leaves) {
            // Paint contact shade into the middle of the crown at bake time.
            mat.onBeforeCompile = (shader) => {
              shader.vertexShader = shader.vertexShader
                .replace(
                  '#include <common>',
                  '#include <common>\nvarying float exposure; varying vec3 spraySite;',
                )
                .replace(
                  '#include <begin_vertex>',
                  `#include <begin_vertex>
                   spraySite=(modelMatrix*vec4(position,1.)).xyz;
                   exposure=clamp(.14+length(position.xz)*.073+position.y*.041+
                    .39*sin(dot(position,vec3(.86,.68,-.58)))+
                    .35*sin(dot(position,vec3(-.64,.54,.42))),.24,1.61);`,
                );
              shader.fragmentShader = shader.fragmentShader
                .replace(
                  '#include <common>',
                  '#include <common>\nvarying float exposure; varying vec3 spraySite;',
                )
                .replace(
                  '#include <alphatest_fragment>',
                  `#include <alphatest_fragment>
                  // Open small sky windows between branches across multiple
                  // overlapping leaf planes. Do the expensive work only here.
                  vec2 plane=spraySite.xy;
                  float breakUp=sin(dot(plane,vec2(2.6,1.96)))+
                    .69*sin(dot(plane,vec2(-4.64,3.61)))+
                    .45*sin(dot(plane,vec2(7.17,11.1)));
                  if(breakUp>1.56) discard;
                  float gain=clamp(exposure-.24*breakUp,.24,1.7);`,
                )
                .replace(
                  '#include <opaque_fragment>',
                  'outgoingLight=outgoingLight*gain*mix(vec3(.48,.74,1.08),vec3(1.19,1.1,.91),smoothstep(.4,1.52,gain))+diffuseColor.rgb*vec3(.041,.073,.061);\n#include <opaque_fragment>',
                );
            };
          }
          group.add(new T.Mesh(m.geometry, mat));
        }
        scene.add(group);
        for (const [row, angle] of angles.entries()) {
          group.rotation.y = angle;
          // Bound the actual rotated vertices, not the corners of the
          // unrotated bounding box. This keeps empty margins small.
          group.updateMatrixWorld(true);
          const bounds = new T.Box3().setFromObject(group, true);
          const pad = (bounds.max.x - bounds.min.x) * 0.045;
          a.left = bounds.min.x - pad;
          a.right = bounds.max.x + pad;
          a.updateProjectionMatrix();
          // Measure left and right independently about the trunk. For
          // asymmetric crowns, a fixed mid-height wastes most of the lower
          // quad. Fit a shoulder offline, leaving the same six vertices.
          const widths = [new Float64Array(cell), new Float64Array(cell)];
          const centre = -a.left / (a.right - a.left);
          renderer.render(scene, a);
          c.drawImage(renderer.domElement, cell * i, cell * row, cell, cell);
          const data = c.getImageData(cell * i, cell * row, cell, cell).data;
          let fill = 0;
          for (let j = 3; j < data.length; j += 4)
            if (data[j] > 48) {
              const x = (j >> 2) % cell,
                y = Math.floor((j >> 2) / cell);
              if (Math.min(x, y, cell - 1 - x, cell - 1 - y) < 4) throw Error('Atlas bleed');
              const u = (x + 0.5) / cell;
              const side = u < centre ? 0 : 1;
              const extent = (Math.abs(u - centre) + 2 / cell) / (side === 0 ? centre : 1 - centre);
              widths[side][y] = Math.max(widths[side][y], extent);
              fill++;
            }
          // Search the possible full-width rows. Interpolation from
          // the chosen row to each end must contain every occupied pixel.
          let best = Infinity,
            frame;
          for (let j = 6; j <= 26; j++) {
            const h = j / 32;
            const trim = [0.075, 0.075, 0.075, 0.075];
            for (const [side, rows] of widths.entries()) {
              for (let y = 0; y < cell; y++) {
                if (!rows[y]) continue;
                const level = 1 - (y + 0.5) / cell,
                  upper = level > h;
                const t = upper ? (level - h) / (1 - h) : (h - level) / h;
                const k = side * 2 + Number(upper);
                trim[k] = Math.max(trim[k], 1 + (rows[y] - 1) / t);
              }
            }
            const endCost = (k) => h * trim[k] + (1 - h) * trim[k + 1];
            const cost = centre * endCost(0) + (1 - centre) * endCost(2);
            if (cost < best) {
              best = cost;
              frame = [a.left / w, a.right / w, ...trim, h];
            }
          }
          if (!frame || frame.slice(2).some((x) => x > 1)) throw Error('Insufficient atlas margin');
          frames.push(frame.map((v) => Math.ceil(v * 1e5) / 1e5));
          coverage.push(+(fill / (cell * cell)).toFixed(3));
        }
        scene.remove(group);
        for (const m of group.children) {
          m.material.map.dispose();
          m.material.dispose();
        }
      }
      renderer.dispose();
      return { src: canvas.toDataURL('image/webp', 0.93), coverage, frames };
    });
    assert.deepEqual(errors, []);
    assert(coverage.length === 15 && coverage.every((f) => f > 0.03 && f < 0.8));
    assert(src.startsWith('data:image/webp;'));
    const data = Buffer.from(src.split(',')[1], 'base64');
    console.log(coverage, data.length);
    const root = process.argv[2] || 'through-wild-eyes-definitive/js/ronin-vegetation';
    fs.writeFileSync(root + '/ridge.webp', data);
    fs.writeFileSync(
      root + '/ridge.js',
      '// Generated with vegetation-bake.cjs. Left and right bounds, left foot/tip, right foot/tip, shoulder height.\nexport const frames = [\n' +
        frames.map((v) => '  [' + v.join(', ') + '],').join('\n') +
        '\n];\n',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
