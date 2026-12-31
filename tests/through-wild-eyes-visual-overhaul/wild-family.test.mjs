import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './wild-game.mjs';
import {family,identities,partners,bond,chapterMemory,carryFamily,memoryText} from '../../through-wild-eyes-visual-overhaul/js/wild-family.js';
import {loadSave} from '../../through-wild-eyes-visual-overhaul/js/save.js';
for(const sp of ['cockatoo','flyingfox']) {
  test(sp+' · parent, young and feeding area survive reload and generation handover',()=>{
    const g=game(sp),before=identities(g),life=g.rec().life;
    life.chapter=4;g.setMode('life');
    if(sp==='cockatoo') g.kit.atHollow(g.kit.hollows.list[0]);
    const food=g.res.nodes.find(n=>n.kind===(sp==='cockatoo'?'lawn':'blossom'));
    g.story.flags.feedSpots.add(food.id);g.storyEnd(true);
    g.save=loadSave();const f=family(g);
    assert.equal(f.links.length,1);assert.ok(f.links[0].home && f.links[0].patch);
    assert.equal(partners(g)[1].name,before.young);
    g.setMode('free');assert.ok(bond(g,'young','shared'));
    assert.equal(bond(g,'young','shared'),false);
    g.nextGeneration(sp,1);g.nextGeneration(sp,1);
    g.save=loadSave();
    assert.equal(identities(g).self,before.young);assert.equal(partners(g)[1].name,before.self);
    assert.deepEqual(family(g).bonds.parent,['shared']);
    assert.equal(family(g).gen,2);
    assert.ok(family(g).journal.some(j=>memoryText(g,j).includes(before.young)));
    const saved=JSON.stringify(family(g));
    g.setMode('life',{practice:sp==='cockatoo'?'c5':'f5'});g.storyEnd(true);
    assert.equal(JSON.stringify(family(g)),saved);
  });
  test(sp+' · bounded, isolated history with no practice or automatic trust',()=>{
    const g=game(sp);
    g.rec().wild={family:{v:1,gen:1,bonds:{scout:['words','shared','shared']},journal:[{gen:12},{event:'nonsense'}],trip:{step:'home',patch:'broken'}}};
    assert.deepEqual(family(g).bonds.scout,['shared']);
    assert.equal(family(g).trip,null);assert.equal(family(g).journal.length,0);
    for(const mode of ['story','life','career','daily','sandbox','journey']) {
      g.mode=mode;assert.equal(bond(g,'scout','landed'),false);
    }
    g.mode='free';g.autopilot.on=true;assert.equal(bond(g,'friend','shared'),false);g.autopilot.on=false;
    for(let i=0;i<14;i++) {
      g.mode='life';chapterMemory(g,{def:{id:sp==='cockatoo'?'c5':'f5',end:'lineage'},flags:{feedSpots:new Set()}});
      carryFamily(g);g.rec().life.gen++;
      g.save=JSON.parse(JSON.stringify(g.save));
    }
    assert.equal(family(g).links.length,5);assert.equal(family(g).journal.length,8);
    assert.ok(JSON.stringify(family(g)).length<1500);
  });
}
