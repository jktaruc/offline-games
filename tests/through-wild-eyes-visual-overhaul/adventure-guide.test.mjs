import test from 'node:test';
import assert from 'node:assert/strict';
import { AdventureGuide } from '../../through-wild-eyes-visual-overhaul/js/adventure-guide.js';
import { Dusk } from '../../through-wild-eyes-visual-overhaul/js/dusk.js';
import { LostFeather } from '../../through-wild-eyes-visual-overhaul/js/lost-feather.js';

const runs = {
  dusk: [['leave','scent','nectar','carry','bend','city','home'], [1,2,2,3,4,4,5]],
  lostFeather: [['play','explore','shelter','feather','answer','reunite','leadHome'], [1,2,3,4,4,4,5]]
};

for (const [id,[steps,parts]] of Object.entries(runs)) {
  test(id+' shows only the current task and credits real progress once', () => {
    const guide = new AdventureGuide(), story = {def:{id}};
    const seen = new Set();
    steps.forEach((step,i) => {
      story.i = i;
      story.step = {id:step};
      const goal = guide.update(story, i*10);
      assert.equal(goal.part, parts[i]);
      assert.ok(goal.title && !seen.has(goal.title));
      seen.add(goal.title);
      if (i === 0) assert.equal(goal.feedback, '');
      else if (parts[i] > parts[i-1]) assert.match(goal.feedback, /^✓ /);
      assert.equal(guide.update(story, i*10+3.1).feedback, '');
      assert.equal(guide.update(story, i*10+5).feedback, '');
    });
    // A restored game can start part-way through the same route.
    const resumed = {...story, i:4, step:{id:steps[4]}};
    assert.equal(guide.update(resumed,80).part,parts[4]);
    assert.equal(guide.feedback,'');
    assert.equal(guide.update(null,81),undefined);
    assert.equal(guide.update({...story, i:0, step:{id:steps[0]}},82).feedback,'');
  });
}

test('sniffing immediately does not erase the take-off confirmation', () => {
  const guide = new AdventureGuide(), story = {def:{id:'dusk'}, i:0, step:{id:'leave'}};
  guide.update(story,0);
  Object.assign(story,{i:1,step:{id:'scent'}});
  const message = guide.update(story,2).feedback;
  assert.ok(message);
  Object.assign(story,{i:2,step:{id:'nectar'}});
  assert.equal(guide.update(story,2.2).feedback,message);
  assert.equal(guide.update(story,5.1).feedback,'');
});

test('a first visit names the touch actions, preserves keyboard alternatives and explains the wait for nectar', () => {
  const bat = {g:{animal:{state:'hang'}}};
  const bird = {g:{animal:{state:'perch'}},step:'play',shared:null,on:()=>true};
  assert.equal(Dusk.prototype.hint.call(bat,true),'Hold Let go to fly');
  assert.match(Dusk.prototype.hint.call(bat,false),/Space/);
  assert.match(LostFeather.prototype.hint.call(bird,true),/Tap Share.*gumnut.*Keep/);
  assert.match(LostFeather.prototype.hint.call(bird,false),/\(E\).*\(R\)/);
  bat.g.animal.feedT=2;
  bat.g.feeding={kind:'blossom'};
  assert.match(Dusk.prototype.hint.call(bat,true),/Stay hanging/);
  bird.shared=false;
  assert.equal(LostFeather.prototype.hint.call(bird,true),'');
});
