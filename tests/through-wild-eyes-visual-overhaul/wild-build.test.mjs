import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,relative,dirname,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';

const root=fileURLToPath(new URL('../../',import.meta.url)),project='through-wild-eyes-visual-overhaul';
const tmp=mkdtempSync(join(tmpdir(),'living-wild-'));
test.after(()=>rmSync(tmp,{recursive:true,force:true}));
const build=out=>execFileSync('python3',[join(root,'tools/twe/build_visual_living.py'),'--out',out],{encoding:'utf8'});
const output=join(tmp,'preview');
const versionLine=build(output).trim();
console.log(versionLine);
const game=join(output,project);
const text=path=>readFileSync(join(game,path),'utf8');
const manifest=JSON.parse(text('manifest.json')),v=manifest.build;
const origin='https://offline.test/',base=origin+project+'/';

test('One Visual Overhaul entry loads the complete two-flyer feature set',()=>{
  assert.ok(text('index.html').includes("import('./js/game.js?v='+BUILD)"));
  const reachable=new Set(['js/game.js']);
  for(const file of reachable){
    for(const [,spec] of text(file).matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.{1,2}\/[^'"\s]+?\.js)\?v=[\w-]+['"]/g)){
      const name=relative(game,resolve(game,dirname(file),spec));
      if(!name.startsWith('../'))reachable.add(name);
    }
  }
  const features=[
    'career','checkpoint','goals','menu','controls','landing','memory','ecosystem',
    'character','company','family','foraging','lead','outing','scout',
    'storm','temper','first-solo','growth','lineage','neighbours','solo-flight',
    'encounters','instincts','park','park-habitat','park-ui','visitors',
    'air','danger','hunters','skies','sky-guide'
  ];
  const files=features.map(feature=>'js/wild-'+feature+'.js');
  files.push('js/ronin-wildlife/social-motion.js','js/ronin-wildlife/family-motion.js',
    'js/models/cockatoo.js','js/models/flyingfox.js');
  for(const file of files){
    assert.ok(manifest.files.includes(file),file+' missing from offline build');
    assert.ok(reachable.has(file),file+' unreachable from game entry');
  }
});

test('Clean build repeats with one version per local module and unchanged park imports',async()=>{
  assert.equal(build(join(tmp,'rebuild')).trim(),versionLine);
  assert.match(text('index.html'),new RegExp("var BUILD='"+v+"'"));
  for(const name of ['wild-checkpoint','wild-career','wild-goals','wild-menu'])
    assert.ok(manifest.files.includes('js/'+name+'.js'));
  for(const file of manifest.files.filter(f=>f.endsWith('.js'))) {
    const pattern=/['"](\.{1,2}\/[^'"\s]+?\.js)(\?v=[\w-]+)?['"]/g;
    for(const [,path,query] of text(file).matchAll(pattern)){
      const dest=relative(game,resolve(game,dirname(file),path));
      if(dest.startsWith('../')) {
        assert.equal(query,undefined);
        assert.ok(manifest.shared.code.includes(dest));
      } else {
        assert.equal(query,'?v='+v);
        assert.ok(manifest.files.includes(dest),dest);
      }
    }
  }
  globalThis.window={TWE:{}};
  const mod=await import(pathToFileURL(join(game,'js/game.js'))+'?v='+v);
  assert.equal(typeof mod.boot,'function');
});

// Run the preview's actual worker code against a private, in-memory CacheStorage.
// Real browser lifecycle, gesture handling and rendering require separate playtests.
function worker(opts={}) {
  const events={},store=new Map([['twe-visual-overhaul-old',new Map()],['twe-v3-cache',new Map()],['other',new Map()]]);
  const url=p=>new URL(p.url||p,base);
  const fetch=async req=>{
    const u=url(req);
    if(opts.offline || u.pathname.endsWith(opts.fail||'!')) throw Error('Network unavailable');
    const file=join(output,u.pathname);
    const body=opts.mixed && u.pathname.endsWith('index.html')?'old build':readFileSync(file);
    return {ok:true,text:async()=>body.toString(),json:async()=>JSON.parse(body.toString())};
  };
  const caches={
    keys:async()=>[...store.keys()],delete:async k=>store.delete(k),
    open:async k=>{
      if(!store.has(k)) store.set(k,new Map());
      const cache=store.get(k);
      return {match:async req=>cache.get(url(req).href),
        addAll:async reqs=>{
          const entries=await Promise.all(reqs.map(async req=>[url(req).href,await fetch(req)]));
          for(const [key,response] of entries) cache.set(key,response);
        }};
    }
  };
  const self={addEventListener:(k,f)=>events[k]=f,clients:{claim:async()=>{}}};
  vm.runInNewContext(text('sw.js'),{caches,fetch,self,location:{href:base+'sw.js?v='+v},URL,
    Request:class{constructor(p){this.url=url(p).href;}}});
  const dispatch=(name,request)=>{
    let result;
    events[name]({request,waitUntil:p=>result=p,respondWith:p=>result=p});
    return result;
  };
  return {store,dispatch,get:(p,mode='same-origin')=>dispatch('fetch',{url:base+p,method:'GET',mode})};
}
test('Offline navigation and new imports after full install, scoped activation',async()=>{
  const opts={},w=worker(opts);
  await w.dispatch('install');assert.ok(w.store.has('twe-visual-overhaul-old'));
  await w.dispatch('activate');
  assert.ok(!w.store.has('twe-visual-overhaul-old'));
  assert.ok(w.store.has('twe-v3-cache') && w.store.has('other'));
  opts.offline=true;
  assert.equal(await (await w.get('','navigate')).text(),text('index.html'));
  for(const name of manifest.files) assert.ok(await w.get(name+(name.endsWith('.js')?'?v='+v:'')),name);
  await assert.rejects(w.get('js/game.js?v=wrong'));
});
test('Interrupted installation and mixed HTML reject without clearing previous caches',async()=>{
  for (const opts of [{fail:'wild-goals.js'},{mixed:true},{offline:true}]) {
    const w=worker(opts);await assert.rejects(w.dispatch('install'));
    assert.ok(w.store.has('twe-visual-overhaul-old') && w.store.has('twe-v3-cache'));
  }
});
