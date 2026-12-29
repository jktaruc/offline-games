const assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const {boot,engine,start,build,plans,run}=require('./simulate.cjs');
const count=16, limit=15;
const result=[];
function suite(label, api, enabled){
  let wins=0, fights=0, hit=0, heal=0, rows=[];
  const t=performance.now();
  for(let seed=1;seed<=count;seed++){
    const e=start(api,seed);
    for(let wave=1;wave<=limit;wave++){
      build(api,e,[plans.crown,plans.line,plans.bastion,plans.gauntlet][(seed-1)%4]);
      const d=e.dungeon;
      const q=run(api,e,true,enabled); fights++; wins+=!!q.core.hp;
      if(enabled){
        const s=q.intel.summary(q,d);
        assert.equal(s.raiderDamage,q.party.reduce((acc,h)=>acc+h.received,0));
        assert.equal(s.coreDamage,q.core.received);
        assert.equal(s.guardDamage,[...q.fallen.keys(),...q.guards.values()].filter((h,i,a)=>a.indexOf(h)===i&&!q.party.includes(h)).filter(h=>!h.summoned).reduce((a,h)=>a+h.received,0)+[...q.intel.events].filter(e=>e?.[4]?.startsWith('summon:')&&!['heal','defeat'].includes(e[1])).reduce((a,e)=>a+e[5],0), 'tracked defender HP');
        assert.equal(s.damage.reduce((a,x)=>a+x,0),s.raiderDamage);
        assert.equal(s.placements.reduce((a,p)=>a+p.damage,0)+s.unknownDamage,s.raiderDamage);
        assert.equal(s.placements.reduce((a,p)=>a+p.absorbed,0),[...q.homes.keys()].reduce((a,h)=>a+h.received,0));
        assert.equal(s.placements.reduce((a,p)=>a+p.defeated,0),s.dead);
        assert.equal(s.unknownDamage,0);
        assert(q.intel.events.length===384);
        hit+=s.raiderDamage;heal+=s.healing;
      }
      rows.push([seed,wave,q.core.hp,q.elapsed,q.party.map(h=>[h.hp,h.dealt,h.received]),[...q.tactics.triggers],q.tactics.damage,q.route,q.result,e.wave,e.last]);
      if(!q.core.hp)break;
    }
  }
  result.push({label,wins,fights,hit,heal,ms:Math.round(performance.now()-t)});
  return rows;
}
let base=engine(__dirname+'/../greed-and-graves-0.9.1/index.html')();
const a=suite('0.9.1',base,false), b=suite('preview / no telemetry',boot(),false), c=suite('preview / telemetry',boot(),true);
assert.deepEqual(a,b);
assert.deepEqual(b,c);
console.table(result);
