import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync, mkdtempSync, rmSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {project, unproject, clearance, constrainNorth, northData, riverfrontData,
  createCathedralSquare, createStadium, loadParramatta} from '../../shared/ronin-parramatta/index.js';

const repo = fileURLToPath(new URL('../../',import.meta.url));
test('The map uses metres and the original park projection', async () => {
  const origin = project(-33.81,150.995);
  assert.equal(Math.hypot(origin.x,origin.z),0);
  for (const [x,z] of [...northData.border, ...northData.cathedral, ...northData.pitch, [1001,215]]) {
    const {lat,lon} = unproject(x,z);
    const local = project(lat,lon);
    assert.ok(Math.hypot(local.x-x,local.z-z)<1e-7);
  }
  assert.ok(project(-33.811,150.996).z>0);
  assert.ok(project(-33.811,150.996).x>0);
  await assert.rejects(loadParramatta(),/canvas/);
});

test('North boundary and district assets work independently of a game or renderer', () => {
  assert.ok(riverfrontData.buildings.length && riverfrontData.bridges.length);
  const point = {x:840,y:40,z:-400};
  assert.ok(clearance(point.x,point.z)<0 && constrainNorth(point));
  assert.equal(point.y,40);
  assert.ok(clearance(point.x,point.z)>=0);
  assert.ok(!constrainNorth(point));
  assert.ok(clearance(372,-472)>0);
  const opts = {H:()=>5,low:true,extra:[]};
  const stadium = createStadium(opts), square = createCathedralSquare(opts);
  const lights = stadium.group.getObjectByName('stadium-floodlights');
  stadium.update(1);
  assert.ok(lights.visible && stadium.colliders.length && square.colliders.length);
  stadium.update(0);
  assert.ok(!lights.visible);
});

test('Relocated kit imports one Three.js copy and contains every requested offline URL', async t => {
  const dir = mkdtempSync(join(tmpdir(),'parramatta-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const out = join(dir,'nested','map');
  execFileSync('python3',['tools/parramatta/export.py','--out',out],{cwd:repo});
  const read = file => JSON.parse(readFileSync(join(out,file)));
  const {files,version} = read('precache.json');
  const world = read('parramatta-park-v3/data/manifest.json');
  assert.equal(version,world.build);
  assert.equal(files.length,new Set(files).size);
  assert.equal(files.filter(p=>p.endsWith('/three-bundle.min.js')).length,1);
  for (const url of files) {
    assert.match(url,/^(?:parramatta-park-v3|shared\/ronin-parramatta)\//);
    assert.ok(existsSync(join(out,url.split('?')[0])),url);
  }
  const manifest = JSON.parse(readFileSync(join(repo,'through-wild-eyes-visual-overhaul/manifest.json')));
  for (const path of files.filter(p=>p.endsWith('.js'))) {
    assert.ok(manifest.shared.code.includes('../'+path),path);
  }
  assert.ok(files.includes('parramatta-park-v3/data/manifest.json?v=parramatta'));
  for (const [path,size] of Object.entries(world.files)) {
    if (path.startsWith('js/')) continue;
    assert.ok(files.includes('parramatta-park-v3/'+path+'?v='+version),path);
    assert.equal(readFileSync(join(out,'parramatta-park-v3',path)).length,size);
  }
  const api = await import(pathToFileURL(join(out,'shared/ronin-parramatta/index.js')));
  const three = await import(pathToFileURL(join(out,'parramatta-park-v3/js/vendor/three-bundle.min.js')));
  assert.equal(api.THREE,three);
  assert.equal(typeof api.loadParramatta,'function');
  assert.equal(globalThis.window,undefined);
});
