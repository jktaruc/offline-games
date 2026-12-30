// Use the isolated fixture created by vegetation-preview.py, never a production journal.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const url =
  (process.env.RONIN_URL || 'http://localhost:8773') +
  '/through-wild-eyes-vegetation/?q=low&species=ibis&autostart=1';
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 768, height: 1024 },
      hasTouch: true,
      isMobile: true,
    });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 500));
    });
    p.setDefaultTimeout(120000);
    await p.addInitScript(() => localStorage.setItem('twe-definitive-save', 'production-marker'));
    await p.goto(url);
    await p.waitForFunction(() => window.__twe?.started && navigator.serviceWorker.controller);
    const test = await p.evaluate(async () => {
      const g = __twe,
        W = g.W,
        r = g.renderer,
        v = W.vegetation,
        cam = g.camera;
      r.setAnimationLoop(null);
      const { sampleSite, tile, PRESETS, gridSampler } = await import(
        './js/ronin-vegetation/field.js?v=' + TWE.build
      );
      const ensure = (ok, msg) => {
        if (!ok) throw Error(msg);
      };
      const fake = {
        attributes: {
          position: { count: 4, getX: (i) => i % 2, getZ: (i) => i >> 1, getY: (i) => [0, 2, 4, 0][i] },
        },
      };
      const grid = gridSampler(fake);
      ensure(grid(0.25, 0.25) === 1.5 && grid(0.75, 0.75) === 1.5, 'incorrect diagonal');
      const { field, profile } = v;
      ensure(Object.keys(PRESETS).length === 4, 'presets');
      for (const preset of Object.values(PRESETS)) {
        const a = tile(field, preset, 22, 34),
          b = tile(field, preset, 22, 34);
        ensure(a.length > 5 && JSON.stringify(a) === JSON.stringify(b), 'unstable seeds');
      }
      // Rebuild a reference index from the restored terrain at teardown.
      // At each camera angle retain only the set of submitted quad origins.
      const grids = ['terrain-slice', 'terrain-park'].map((name) => W.scene.getObjectByName(name).geometry);
      const snapshots = [];
      const counts = {},
        visited = new Set();
      let maxError = 0,
        peak = 0,
        contacts = 0;
      const near = [111, 173];
      function move(x, z, dx = -1, dz = -3) {
        cam.position.set(x, field.height(x, z) + 0.73, z);
        cam.lookAt(x + dx, cam.position.y - 0.25, z + dz);
        cam.updateMatrixWorld();
        v.update(cam, true, 1, true);
        peak = Math.max(peak, v.stats.tiles);
        for (const [name, m] of Object.entries(v.batches)) {
          ensure(m.count <= m.instanceMatrix.count, 'overflow');
          counts[name] = (counts[name] || 0) + m.count;
          for (let i = 0; i < m.count; i++) {
            const a = m.instanceMatrix.array,
              k = i * 16 + 12;
            const point = sampleSite(field, a[k], a[k + 2]);
            ensure(!!point, 'ineligible site ' + name + ' ' + [a[k], a[k + 2]]);
            maxError = Math.max(maxError, Math.abs(a[k + 1] - point.y));
            contacts++;
          }
        }
      }
      // Fly between the detailed terrain, the flying-fox camp and the western park.
      const route = [
        near,
        [128, 181],
        [250, 284],
        [316, 130],
        [372, -472],
        [357, -457],
        [121, -231],
        [-133, 140],
      ];
      let camp = 0;
      for (let j = 0; j < 5; j++)
        for (const [x, z] of route) {
          // Plants behind the camera are now removed even in visible tiles.
          // Sample all quadrants rather than relying on off-screen plants.
          for (const [dx, dz] of [
            [-1, -3],
            [3, -1],
            [1, 3],
            [-3, 1],
          ]) {
            move(x, z, dx, dz);
            if (x === 372) camp += v.stats.blade + v.stats.tussock + v.stats.distant;
          }
          visited.add(x);
        }
      ensure(
        peak <= (2 * Math.ceil(profile.radius / 5) + 1) ** 2 && maxError < 0.016,
        'tile retention/placement',
      );
      ensure(camp > 0, 'missing camp vegetation');
      ensure(contacts > 3000, 'only ' + contacts + ' sites tested');
      move(...near);
      for (const [dx, dy, dz] of [
        [0, 0, -1],
        [0, 0, 1],
        [-1, -0.1, -1],
        [1, -0.1, 1],
        [0, -1, 0],
        [0, 1, 0],
      ]) {
        cam.lookAt(cam.position.x + dx, cam.position.y + dy, cam.position.z + dz);
        cam.updateMatrixWorld();
        v.update(cam, true, 1, true);
        ensure(v.stats.terrain >= 0 && v.stats.terrain < v.stats.unclipped, 'terrain not reduced');
        for (const geo of grids) {
          const seen = new Set();
          for (let k = 0; k < geo.drawRange.count; k += 6) seen.add(geo.index.array[k]);
          ensure(seen.size * 6 === geo.drawRange.count, 'duplicate terrain');
          snapshots.push({
            geo,
            seen,
            matrix: cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse),
          });
        }
      }
      move(...near);
      // Two crossed profiles remain fixed when the expensive blades retire.
      const core = v.batches.distant.geometry,
        fullClump = v.batches.tussock.geometry;
      for (const name of ['position', 'color', 'uv']) {
        const a = core.attributes[name].array,
          b = fullClump.attributes[name].array;
        ensure(
          a.every((n, i) => b[i] === n),
          'changed grass silhouette at LOD boundary',
        );
      }
      // Walk backwards through a dry patch. A detailed clump must become
      // a distant clump at the same position and orientation, without a
      // gap or a second copy. Check transitions between consecutive frames.
      const visitedClumps = new Set();
      let prior = new Map(),
        transitions = 0;
      for (let step = 0; step <= 40; step++) {
        const x = 274 + step * 0.2,
          z = 87;
        cam.position.set(x, field.height(x, z) + 0.58, z);
        cam.lookAt(x - 5, cam.position.y - 0.34, z - 2);
        cam.updateMatrixWorld();
        v.update(cam, true, 1, true);
        const visible = new Map();
        for (const name of ['tussock', 'sedge', 'distant']) {
          const m = v.batches[name],
            data = m.instanceMatrix.array;
          for (let i = 0; i < m.count; i++) {
            const k = 16 * i,
              id = data[k + 12] + ',' + data[k + 14];
            ensure(!visible.has(id), 'duplicate clump at ' + id);
            ensure(!visitedClumps.has(id) || prior.has(id), 'clump reappeared after a gap at ' + id);
            visitedClumps.add(id);
            const angle = Math.atan2(data[k + 2], data[k]),
              prev = prior.get(id);
            if (prev && name !== prev.name) {
              ensure(
                Math.cos(angle - prev.angle) > 0.99999 && prev.y === data[k + 13],
                'clump rotated or shifted',
              );
              transitions++;
            }
            visible.set(id, { name, angle, y: data[k + 13] });
          }
        }
        prior = visible;
      }
      ensure(transitions > 0, 'no grass changed detail on the test walk');
      move(...near);
      const mask = v.batches.blade.material.map;
      ensure(
        mask.generateMipmaps && mask.image.data.some((n) => n > 127) && mask.image.data.some((n) => n === 0),
        'grass coverage missing',
      );
      const drift = v.batches.litter.material.map;
      ensure(
        drift.generateMipmaps && drift.image.width === 256 && drift.image.height === 256,
        'litter budget',
      );
      const patches = new Set();
      const paper = drift.image.getContext('2d');
      for (let row = 0; row < 2; row++)
        for (let col = 0; col < 2; col++) {
          const data = paper.getImageData(col * 128, row * 128, 128, 128).data;
          let area = 0;
          for (let i = 3; i < data.length; i += 4) {
            if (data[i] < 96) continue;
            const x = (i >> 2) % 128,
              y = Math.floor((i >> 2) / 128);
            ensure(Math.min(x, y, 127 - x, 127 - y) >= 2, 'leaf touches atlas boundary');
            area++;
          }
          ensure(area > 540 && area < 10000, 'litter opacity');
          patches.add(area);
        }
      ensure(patches.size === 4, 'identical litter cells');
      const count = () => Object.values(v.batches).reduce((n, m) => n + m.count, 0);
      const narrow = count(),
        aspect = cam.aspect;
      cam.aspect = 2;
      cam.updateProjectionMatrix();
      v.update(cam, true, 1);
      const wide = count();
      ensure(wide > narrow, 'camera rotation did not expand visible batches');
      v.update(cam, true, 1, true);
      ensure(count() === wide, 'rotation required a forced update');
      cam.aspect = aspect;
      cam.updateProjectionMatrix();
      move(...near);
      // Look at the exact shader strings handed to WebGL. A host shader
      // edit can otherwise bypass a replacement without a compile error.
      const gl = r.getContext();
      r.render(W.scene, cam);
      const sources = r.info.programs.flatMap((p) =>
        gl.getAttachedShaders(p.program).map((s) => gl.getShaderSource(s)),
      );
      for (const tag of [
        'rvFrame[int(aCell*3.+row)]',
        'float crownX=',
        'float lobe=',
        'uniform vec3 rvWarmth;',
        'rvTrim[int(aCell*3.+row)]',
        'ends.x : (uv.y>.5 ? ends.y',
        'float crownY=',
        'rvSpan[int(aCell)]',
        'rvRange-distanceXZ',
        'float moisture=',
        'if(uv.x<0.)',
        'rvGlade(vec3',
        'rvPoint=rvGlade(position)',
        'range-rvTreeLo',
        'rvDepth(range)',
        'rvDepth(length(cameraPosition.xz-ip.xz))',
        'rvRim=forward*forward',
        'textureLod(rvOpenings,rvGlade(base)',
        'rvOpening(texture2D(rvOpenings',
        'float moss=',
        'vMapUv=(vMapUv+cell)*.5',
        'float shell=',
      ])
        ensure(
          sources.some((s) => s.includes(tag)),
          'missing shader hook ' + tag,
        );
      const spray = sources.find((s) => s.includes('vec4 spray=texture2D'));
      const clip = spray?.indexOf('discard', spray.indexOf('vec4 spray'));
      ensure(clip >= 0 && clip < spray.indexOf('vec3 ink=spray.rgb'), 'spray cutout must precede decoding');
      const cutout = sources.find((s) => s.includes('vec4 sampleTree=texture2D'));
      const discard = cutout?.indexOf('discard', cutout.indexOf('vec4 sampleTree'));
      ensure(
        discard >= 0 && discard < cutout.indexOf('vec3 c=sampleTree.rgb'),
        'Low cutout must precede decoding',
      );
      const trees = W.trees;
      const { frames } = await import('./js/ronin-vegetation/ridge.js?v=' + TWE.build);
      const packed = trees.imp.material.map;
      ensure(
        packed.image.naturalWidth === 960 && packed.image.naturalHeight === 576 && packed.generateMipmaps,
        'distant views failed to load',
      );
      const cellImage = document.createElement('canvas');
      cellImage.width = cellImage.height = 192;
      const ctx = cellImage.getContext('2d', { willReadFrequently: true });
      for (let species = 0; species < 5; species++) {
        const fills = new Set();
        for (let row = 0; row < 3; row++) {
          ctx.clearRect(0, 0, 192, 192);
          ctx.drawImage(packed.image, species * 192, row * 192, 192, 192, 0, 0, 192, 192);
          const data = ctx.getImageData(0, 0, 192, 192).data;
          const [left, right, foot, tip, rightFoot, rightTip, shoulder] = frames[species * 3 + row];
          ensure(
            shoulder > 0 && shoulder < 1 && rightFoot > 0 && rightFoot <= 1 && rightTip > 0 && rightTip <= 1,
            'invalid asymmetric bounds',
          );
          ensure(foot > 0 && foot <= 1 && tip > 0 && tip <= 1, 'invalid trapezoid');
          let n = 0;
          for (let j = 3; j < data.length; j += 4)
            if (data[j] > 100) {
              const x = (j >> 2) % 192,
                y = Math.floor((j >> 2) / 192);
              ensure(Math.min(x, y, 191 - x, 191 - y) >= 4, 'atlas touches adjoining cell');
              const localX = left + ((x + 0.5) / 192) * (right - left);
              const h = 1 - (y + 0.5) / 192,
                upper = h > shoulder;
              const t = upper ? (h - shoulder) / (1 - shoulder) : 1 - h / shoulder;
              const minX = left * (1 - t + t * (upper ? tip : foot));
              const maxX = right * (1 - t + t * (upper ? rightTip : rightFoot));
              ensure(localX > minX && localX < maxX, 'taper clipped a trunk or branch');
              n++;
            }
          ensure(n > 192 * 192 * 0.03 && n < 192 * 192 * 0.8, 'invalid silhouette');
          fills.add(n);
        }
        ensure(fills.size === 3, 'duplicate distant tree view');
      }
      const sprayFills = [];
      for (const [species, levels] of trees.meshes.entries()) {
        const map = levels[0].leaves.material.map;
        const { width, height } = map.image;
        ensure(
          width === 2 * height && width * height <= 256 * 256 && map.generateMipmaps,
          'leaf texture budget ' + species,
        );
        const pixels = map.image.getContext('2d').getImageData(0, 0, width, height).data;
        const counts = [0, 0];
        for (let j = 3; j < pixels.length; j += 4) {
          if (pixels[j] < 100) continue;
          const x = (j >> 2) % width;
          counts[+(x >= height)]++;
          ensure(x % height > 0 && x % height < height - 1, 'leaf at atlas seam');
        }
        const fill = counts.map((n) => n / (height * height));
        ensure(
          fill.every((n) => n > 0.08 && n < 0.68) && counts[0] !== counts[1],
          'empty or duplicated spray',
        );
        sprayFills.push(fill.map((n) => n.toFixed(3)));
        for (const { leaves } of levels) {
          const g = leaves.geometry,
            uv = g.attributes.uv;
          ensure(leaves.material.map === map && uv.normalized, 'LOD atlas mismatch');
          const slots = [0, 0],
            ix = g.index.array;
          for (let j = 0; j < ix.length; j += 6) {
            let min = 1,
              max = 0;
            for (let k = j; k < j + 6; k++) {
              min = Math.min(min, uv.getX(ix[k]));
              max = Math.max(max, uv.getX(ix[k]));
            }
            ensure(Math.abs(max - min - 0.5) < 0.0001, 'mixed cells on one spray');
            slots[+(min > 0.25)]++;
          }
          ensure(
            slots.every((n) => n > 0),
            'only one leaf cell used',
          );
        }
      }
      const gumParts = [];
      for (const [id, name] of [
        [0, 'gum_tall'],
        [1, 'gum_med'],
        [4, 'gum_spread'],
      ]) {
        for (const [lod, level] of trees.meshes[id].entries()) {
          const model = W.gltfs[name + (lod ? '_lo' : '')];
          model.scene.traverse((node) => {
            if (!node.isMesh) return;
            const mesh = level[node.name],
              g = mesh.geometry,
              host = node.geometry;
            ensure(
              g !== host && g.index.count > host.index.count,
              'missing gum growth ' + name + ' LOD ' + lod,
            );
            ensure(
              host.index.array.every((v, k) => g.index.array[k] === v),
              'changed source indices',
            );
            ensure(
              host.attributes.position.array.every((v, k) => g.attributes.position.array[k] === v),
              'shifted attachment',
            );
            gumParts.push([mesh, host]);
          });
        }
      }
      ensure(gumParts.length === 12, 'missing gum batches');
      let released = 0;
      packed.addEventListener('dispose', () => released++);
      ensure(trees.imp.renderOrder === 1, 'distant render order');
      ensure(trees.imp.geometry.attributes.position.count === 6, 'missing canopy bend');
      ensure(!v.group.getObjectByName('Canopy openings'), 'Low allocated atmospheric effects');
      for (const name of ['blade', 'tussock', 'sedge', 'distant']) {
        const m = v.batches[name],
          limits = m.geometry.attributes.rvRange;
        ensure(limits.count === m.instanceMatrix.count, 'missing grass range');
        for (let i = 0; i < m.count; i++)
          ensure(limits.getX(i) > 0 && limits.getX(i) <= v.profile.radius, 'incorrect fade range');
      }
      const active = trees.meshes.flat().filter((m) => m.cap);
      ensure(
        active.every((m) => m.bark.material.isMeshLambertMaterial && m.bark.renderOrder < 0),
        'mobile bark',
      );
      const savedNight = W.atmo.night;
      const sun = W.atmo.sun,
        savedColor = sun.color.clone(),
        savedIntensity = sun.intensity;
      sun.color.setRGB(1, 0.95, 0.85);
      sun.intensity = 2.6;
      const vmat = v.batches.fern.material;
      const program = r.properties.get(vmat).uniforms;
      ensure(program?.rvSky && program.rvOpenings.value.generateMipmaps, 'fern light texture');
      const tuft = r.properties.get(v.batches.blade.material).uniforms;
      const distant = r.properties.get(trees.imp.material).uniforms;
      ensure(
        tuft.rvOpenings.value === program.rvOpenings.value && tuft.rvSky === program.rvSky,
        'divergent grass light',
      );
      ensure(distant.rvAir && distant.rvSun, 'missing atmospheric uniforms');
      ensure(distant.rvTreeLo.value === W.P.treeLo, 'atlas transition at wrong range');
      W.atmo.night = 1;
      v.update(cam, true, 1);
      ensure(program.rvSky.value.w === 0 && distant.rvAir.value.w === 0, 'daylight after dark');
      W.atmo.night = 0;
      v.update(cam, true, 1);
      ensure(program.rvSky.value.w === 1, 'missing sun patches');
      const clearAir = distant.rvAir.value.w;
      ensure(clearAir > 0, 'missing woodland light');
      sun.intensity = 1.3;
      v.update(cam, true, 1);
      ensure(Math.abs(program.rvSky.value.w - 0.5) < 0.01, 'storm lighting');
      ensure(Math.abs(distant.rvAir.value.w - clearAir / 2) < 0.01, 'storm haze');
      W.atmo.night = savedNight;
      sun.intensity = savedIntensity;
      sun.color.copy(savedColor);
      trees.update(cam, 0, true);
      v.update(cam, true, 1);
      ensure(trees.imp.count > 0, 'no distant trees');
      for (const attr of [trees.impCell, trees.imp.instanceMatrix]) {
        ensure(
          attr.updateRanges.length === 1 && attr.updateRanges[0].count === trees.imp.count * attr.itemSize,
          'tree upload size',
        );
      }
      const treeParts = trees.meshes
        .flat()
        .filter((m) => m.cap)
        .flatMap((m) => [m.bark, m.leaves]);
      ensure(
        treeParts.some((m) => m.count),
        'tree mesh coverage',
      );
      ensure(
        treeParts.every((m) => m.frustumCulled && (!m.count || m.boundingSphere.radius >= 4)),
        'tree bounds',
      );
      // A host refresh and a small pan keep the normal 300 ms cadence.
      // A cut between two such updates must repopulate the tree batches now.
      const eye = cam.position.clone();
      const facing = cam.quaternion.clone();
      let version = trees.impCell.version;
      const checkRefresh = (change, msg) => {
        cam.updateMatrixWorld();
        v.update(cam, true, 1);
        version += change;
        ensure(trees.impCell.version === version, msg);
      };
      cam.position.x += 0.25;
      cam.rotateY(0.01);
      checkRefresh(0, 'small movement rebuilt trees');
      cam.rotateY(1.5);
      checkRefresh(1, 'rapid turn left stale trees');
      checkRefresh(0, 'stationary camera rebuilt trees');
      cam.position.z += 20;
      checkRefresh(1, 'jump left stale trees');
      cam.aspect *= 0.6;
      cam.updateProjectionMatrix();
      checkRefresh(1, 'orientation left stale trees');
      cam.aspect = aspect;
      cam.updateProjectionMatrix();
      cam.position.copy(eye);
      cam.quaternion.copy(facing);
      cam.updateMatrixWorld();
      trees.update(cam, 0, true);
      checkRefresh(1, 'host refresh duplicated');
      const full = v.stats.tiles;
      v.update(cam, true, 0.6, true);
      ensure(v.stats.tiles <= full, 'adaptive detail');
      v.update(cam, false);
      ensure(!v.group.visible, 'ground layer visible from altitude');
      const pixels = new Uint8Array(4);
      // Render the vegetation alone so animated animals, clouds and water
      // cannot make a stationary plant pass the wind check.
      for (const obj of W.scene.children) if (obj !== v.group && !obj.isLight) obj.visible = false;
      const { wind } = await import('../parramatta-park-v3/js/vegetation.js');
      const sample = (t) => {
        wind.time.value = t;
        wind.strength.value = 1.1;
        move(...near);
        r.render(W.scene, cam);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        return r.domElement.toDataURL();
      };
      const a = sample(3),
        b = sample(4);
      ensure(a !== b && a === sample(3), 'wind movement or repeatability');
      const before = { ...r.info.memory };
      for (let i = 0; i < 5; i++) {
        move(137, 178);
        r.render(W.scene, cam);
        sample(i + 1);
      }
      const after = { ...r.info.memory };
      ensure(after.textures === before.textures && after.geometries === before.geometries, 'resource growth');
      v.dispose();
      ensure(
        gumParts.every(([mesh, host]) => mesh.geometry === host),
        'original gum geometry not restored',
      );
      ensure(
        released === 1 && trees.imp.material.map === trees.atlas && trees.imp.material.alphaTest === 0.45,
        'host atlas not restored',
      );
      ensure(
        trees.imp.renderOrder === 0 &&
          trees.imp.geometry.attributes.position.count === 4 &&
          active.every((m) => m.bark.material.isMeshStandardMaterial && m.bark.renderOrder === 0),
        'bark restoration',
      );
      ensure(
        treeParts.every((m) => !m.frustumCulled && m.instanceMatrix.updateRanges.length === 0),
        'tree batch state not restored',
      );
      ensure(
        !trees.impCell.updateRanges.length && !trees.imp.instanceMatrix.updateRanges.length,
        'tree atlas state not restored',
      );
      let vertices = 0;
      for (const { geo, seen, matrix } of snapshots) {
        const p = geo.attributes.position,
          point = cam.position.clone(),
          inside = new Uint8Array(p.count);
        ensure(geo.drawRange.count >= geo.index.count, 'draw range not restored');
        for (let j = 0; j < p.count; j++) {
          point.fromBufferAttribute(p, j).applyMatrix4(matrix);
          inside[j] = Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) <= 1;
          vertices += inside[j];
        }
        const index = geo.index.array;
        for (let j = 0; j < index.length; j += 6) {
          const a = index[j],
            b = index[j + 1];
          ensure(
            (!j || a > index[j - 6]) && index[j + 2] === a + 1 && index[j + 5] === b + 1,
            'corrupt restored indices',
          );
          if (inside[a] || inside[a + 1] || inside[b] || inside[b + 1])
            ensure(seen.has(a), 'visible terrain culled');
        }
      }
      ensure(vertices > 0, 'no visible vertices');
      const disposed = { ...r.info.memory };
      ensure(
        !v.group.parent && disposed.geometries < after.geometries && disposed.textures < after.textures,
        'disposal',
      );
      // Start a second canopy with the atlas request still pending. A
      // delayed decode after teardown must not leak into the next scene.
      const T = await import('../parramatta-park-v3/js/vendor/three-bundle.min.js');
      const { prepareCanopy } = await import('./js/ronin-vegetation/foliage.js?v=' + TWE.build);
      const late = new EventTarget();
      ensure(
        packed.colorSpace === T.NoColorSpace && packed.minFilter === T.LinearMipmapLinearFilter,
        'Low needs encoded trilinear mips',
      );
      const pending = prepareCanopy(T, trees, PRESETS.low, wind, {}, {}, late);
      ensure(trees.imp.material.map === trees.atlas, 'lost fallback while waiting for art');
      pending.dispose();
      Object.assign(late, { naturalWidth: 960, naturalHeight: 576 });
      late.dispatchEvent(new Event('load'));
      ensure(trees.imp.material.map === trees.atlas, 'late decode leaked into a disposed canopy');
      g.save.settings.subtitles = false;
      g.persist();
      ensure(
        localStorage.getItem('twe-definitive-save') === 'production-marker' &&
          !!localStorage.getItem('twe-vegetation-lab-save'),
        'journal isolation',
      );
      const cachesUsed = await caches.keys();
      ensure(
        cachesUsed.every((n) => n.startsWith('twe-vegetation-lab-')) && cachesUsed.length === 1,
        'cache prefix',
      );
      return {
        sprayFills,
        vertices,
        narrow,
        wide,
        transitions,
        contacts,
        counts,
        camp,
        peak,
        locations: visited.size,
        maxError,
        before,
        after,
        disposed,
        cachesUsed,
      };
    });
    console.log(test);
    await p.context().setOffline(true);
    await p.goto(url + '&offline=1');
    await p.waitForFunction(() => window.__twe?.started);
    assert(
      await p.evaluate(
        () =>
          __twe.W.vegetation &&
          __twe.W.trees.imp.material.map.image.naturalWidth === 960 &&
          !__twe.save.settings.subtitles &&
          localStorage.getItem('twe-definitive-save') === 'production-marker',
      ),
    );
    assert.deepEqual(errors, []);
    console.log('Offline vegetation, independent scope, cache and journal passed');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
