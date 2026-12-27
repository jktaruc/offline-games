// Exercise the real service worker with a small in-memory CacheStorage.
// The install source is bush-guardians/. Any fetch after installation fails the test.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const scope='https://example.invalid/games/bush-guardians/';
const events={},records=new Map(),names=new Set(['another-game','ronin-bush-guardians-'+scope+'-old']);
let connected=true,claimed=false,waits=0;
const self={registration:{scope},clients:{claim:async()=>{claimed=true}},addEventListener:(k,cb)=>events[k]=cb};
const caches={open:async k=>{names.add(k);return {
 put:async (req,res)=>records.set(req.url,res),match:async url=>records.get(url)?.clone()
}},keys:async()=>[...names],delete:async k=>names.delete(k)};
async function fetch(req){
 assert(connected,'unexpected request for '+req.url);
 let file=req.url.slice(scope.length)||'index.html';
 return new Response(fs.readFileSync('bush-guardians/'+file),{headers:{'content-type':file==='index.html'?'text/html':'application/octet-stream'}})
}
vm.runInNewContext(fs.readFileSync('bush-guardians/sw.js','utf8'),{self,caches,fetch,Request,Response,URL,setTimeout:fn=>{waits++;fn()}});
async function phase(name){let p;events[name]({waitUntil:x=>p=x});await p}
async function read(path,range){
 let response;
 events.fetch({request:new Request(new URL(path,scope),{headers:range?{Range:range}:{}}),respondWith:r=>response=r});
 return response
}
async function test(){
 await phase('install');connected=false;await phase('activate');
 assert(claimed);assert(names.has('another-game'));assert.equal(names.size,2);
 for(let f of fs.readdirSync('bush-guardians')){
   let res=await read(f+'?v=1');assert(res,'missing '+f);
   assert.deepEqual(Buffer.from(await res.arrayBuffer()),fs.readFileSync('bush-guardians/'+f));
 }
 assert.equal(await (await read('./?offline=1')).text(),fs.readFileSync('bush-guardians/index.html','utf8'));
 assert.equal(await read('../outside.js'),undefined);assert.equal(await read('non-game-resource'),undefined);
 for(let f of ['battle.mp3','boss.mp3']){
   let file=fs.readFileSync('bush-guardians/'+f);
   for(let [start,end] of [[0,1],[256,499],[file.length-2,null]]){
     let r=await read(f,'bytes='+start+'-'+(end??''));
     assert.equal(r.status,206);
     assert.equal(r.headers.get('Content-Range'),'bytes '+start+'-'+(end??file.length-1)+'/'+file.length);
     assert.deepEqual(Buffer.from(await r.arrayBuffer()),file.subarray(start,(end??file.length-1)+1));
   }
   assert.equal((await read(f,'bytes='+file.length+'-')).status,416);
 }
 // Simulate legacy tabs staying open past the bounded wait. The existing
 // worker must survive and a later visit with only one game must install.
 connected=true;self.registration.active={};
 const old='ronin-bush-guardians-'+scope+'-fallback';names.add(old);
 const first={id:'one',url:scope},second={id:'two',url:scope+'?v=old'};
 self.clients.matchAll=async()=>[first,second];
 await assert.rejects(phase('install'),/Close extra game tabs/);
 assert(waits>0&&waits<=60);assert(names.has(old));
 const before=waits;
 self.clients.matchAll=async()=>[first,{id:'other',url:new URL('../other-game/',scope).href}];
 await phase('install');assert.equal(waits,before);
 await phase('activate');assert(!names.has(old));assert(names.has('another-game'));
 console.log('Deferred multiple old tabs, bounded retry and single-tab reinstall passed.');
 console.log('Passed offline launch, '+records.size+' cached files, range playback and cache isolation.');
}
test().catch(err=>{console.error(err);process.exitCode=1})
