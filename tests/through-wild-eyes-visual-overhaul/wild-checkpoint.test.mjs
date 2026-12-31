import test from 'node:test';
import assert from 'node:assert/strict';
import {game,store} from './wild-game.mjs';
import {LIFE} from '../../through-wild-eyes-visual-overhaul/js/life.js';
import {chapterIndex,checkpointFor} from '../../through-wild-eyes-visual-overhaul/js/wild-checkpoint.js';
import {importSave,migrate,speciesRecord,SAVE_KEY,loadSave} from '../../through-wild-eyes-visual-overhaul/js/save.js';

test('schema 5 and older saves keep medals, profile data, unknown keys and unrelated saves',async()=>{
  assert.equal(SAVE_KEY,'twe-visual-overhaul-save');
  for(const k of ['twe-v3-save','through-wild-eyes.v1','ppark-stamps'])store.set(k,'unchanged');
  for(let schema=0;schema<=5;schema++) {
    const data={schema,unknown:17,settings:{lefty:true},species:{cockatoo:{life:{chapter:3,gen:4,done:['c1']}}},career:{sc_agility:{medal:'Gold'}}};
    const raw=JSON.stringify(data);
    const result=await importSave({text:async()=>raw});
    assert.deepEqual(migrate(JSON.parse(JSON.stringify(result))),result);
    assert.equal(result.species.cockatoo.life.gen,4);assert.equal(result.unknown,17);
    assert.equal(loadSave().career.sc_agility.medal,'Gold'); assert.equal(loadSave().settings.lefty,true);
  }
  for(const k of ['twe-v3-save','through-wild-eyes.v1','ppark-stamps']) assert.equal(store.get(k),'unchanged');
  const backup=store.get(SAVE_KEY);
  await assert.rejects(importSave({text:async()=>'{"schema":99}'}));assert.equal(store.get(SAVE_KEY),backup);
});
test('malformed chapter index and missing fields are bounded by actual book length',()=>{
  const s=migrate({schema:5,species:{cockatoo:{life:{gen:0,done:'x',chapter:-1}}}});
  assert.deepEqual(speciesRecord(s,'cockatoo').life,{gen:1,chapter:0,done:[]});
  assert.equal(chapterIndex({chapter:9},{chapters:[1,2,3,4,5,6]}),5);
});
for(const sp of ['cockatoo','flyingfox']) {
  const book=LIFE[sp];
  test(sp+' · rebuild every Life Story step after serialisation at Low',()=>{
    const g=game(sp);
    assert.equal(new Set(book.chapters.map(c=>c.id)).size,5);
    for (let i=0;i<book.chapters.length;i++) {
      const chapter=book.chapters[i];
      for (const [j,step] of chapter.steps.entries()) {
        g.rec().life.chapter=i;
        g.setMode('life',{restart:true});
        const st=g.story, f=st.flags;
        st.i=j; st.t=42; f.count.call=2;
        if (chapter.id==='c5' && j>=2) {g.kit.atHollow(g.kit.hollows.list[0]);f.paired=true;f.atHollow=true;}
        if (chapter.id==='c4' && j>=1) {f.joined=true;f.alarmed=j===3;}
        if (chapter.id==='f5' && j>=2) f.pupLeft=true;
        if (chapter.id==='f2') { const n=g.res.nodes.find(n=>n.kind==='blossom');st.lastBlossomTree=n.tree; f.blossomTrees.add(n.tree); }
        const old=g.res.nodes.find(n=>n.kind==='blossom'&&!n.dormant);
        const next=g.res.nodes.find(n=>n.kind==='blossom'&&n.dormant);
        g.res.strip(old);g.res.bloom(next);
        const meal=g.res.nodes.find(n=>n.kind==='lawn');
        meal.found=true;meal.uses--;meal.regrow=1.2;
        g.animal.energy=63;g.needs.v.food=51;g.clock.h=21;g.persist();
        const raw=store.get(SAVE_KEY);
        assert.ok(raw.length<35000);
        assert.equal(JSON.parse(raw).species[sp].wild.life.step,step.id);
        g.setMode('free');g.save=migrate(JSON.parse(raw));g.setMode('life');
        assert.equal(g.story.step.id,step.id,chapter.id+' '+step.id);
        assert.equal(g.story.seed,st.seed);assert.equal(g.story.t,42);
        assert.equal(g.needs.v.food,51);assert.equal(g.animal.energy,63);
        assert.ok(g.story.flags.trees instanceof Set);assert.equal(g.story.flags.count.call,2);
        assert.equal(g.res.nodes.find(n=>n.id===meal.id).uses,meal.uses);
        assert.ok(g.res.nodes.find(n=>n.id===old.id).dormant);
        assert.equal(g.res.nodes.find(n=>n.id===next.id).uses,next.max);
        if (chapter.id==='c5' && j>=2) assert.ok(g.kit.hollow&&g.kit.mate);
        if (chapter.id==='c3' && j===3) assert.ok(g.kit.ringRun?.rings.length===4);
        if (chapter.id==='f5' && j>=2) assert.ok(g.kit.pupF||g.kit.pupHanger);
        if (chapter.id==='f2') assert.equal(g.story.lastBlossomTree,st.lastBlossomTree);
        g.story.target();
        g.setMode('free');assert.equal(g.kit.items.length,0);
      }
    }
  });
  test(sp+' · short story, Life Story, replay and new generation stay separate',()=>{
    const g=game(sp);
    g.setMode('story');g.story.i=2;g.setMode('life');g.story.i=1;
    g.setMode('story');assert.equal(g.story.i,2);
    g.setMode('life');assert.equal(g.story.i,1);
    g.storyEnd(true);assert.equal(g.rec().life.chapter,1);
    g.setMode('life');g.story.i=1;g.setMode('life',{practice:book.chapters[0].id});
    assert.ok(g.story.practice);g.storyEnd(true);g.setMode('life');assert.equal(g.story.i,1);
    for(let i=1;i<5;i++) { assert.equal(g.story.def.id,book.chapters[i].id); g.storyEnd(true);if(i<4)g.setMode('life'); }
    g.setMode('free');g.save=loadSave();assert.equal(g.rec().life.ready,1);
    g.nextGeneration(sp,1);g.nextGeneration(sp,1);assert.equal(g.rec().life.gen,2);
    assert.equal(g.rec().life.chapter,0);assert.equal(g.rec().life.lines,1);assert.equal(g.rec().life.done.length,5);
    assert.equal(g.story.def.id,book.chapters[0].id);
  });
  test(sp+' · corrupt step restarts safely and quota failure leaves previous bytes',()=>{
    const g=game(sp);g.setMode('life');g.setMode('free');
    const rec=g.rec();rec.wild.life.step='nonexistent';
    assert.equal(checkpointFor(g,'life',book.chapters[0]),null);
    g.setMode('life');assert.equal(g.story.i,0);
    const backup=store.get(SAVE_KEY), save=localStorage.setItem;
    try {localStorage.setItem=()=>{throw Error('quota')};g.story.i=1;
      assert.equal(g.persist(),false);assert.equal(store.get(SAVE_KEY),backup);assert.ok(g.events.some(t=>String(t).includes('Could not save')));
    } finally {localStorage.setItem=save;}
  });
}
