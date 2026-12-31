// Drive the normal animate() path with a painted player and a small relative.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {portrait,familyPortrait} from '../../through-wild-eyes-visual-overhaul/js/portrait.js';
import {Animal} from '../../through-wild-eyes-visual-overhaul/js/movement.js';
import {SPECIES} from '../../through-wild-eyes-visual-overhaul/js/species.js';
import {clearSocialPose,socialFrame,socialPose} from '../../through-wild-eyes-visual-overhaul/js/ronin-wildlife/social-motion.js';

const v=(...xyz)=>new T.Vector3(...xyz);
function actor(id,ai) {
  const scene=new T.Scene(),sp=SPECIES[id],x=ai ? 1.25 : 0;
  const model=ai ? familyPortrait(scene,sp,true) : portrait(scene,sp);
  const a=new Animal(sp,{wind:v()},{model,ai});
  a.placeOnSite({dir:v(1,0,0),r:.036,top:v(x,7,0),bottom:v(x,6.928,0),yaw:0});
  return a;
}
const draw=a=>{
  a.t+=1/30;
  a.animate(1/30,false);
  a.model.root.updateMatrixWorld(true);
  assert.ok(a.model.head.matrixWorld.elements.every(Number.isFinite));
};
// The bat's five claw strips are the final 390 vertices on each membrane.
// Bird toes use the pose snapshot recorded by the branch solver.
function grips(a) {
  const out=[];
  a.model.root.traverse(m=>{
    if(m.name==='Zygodactyl grip')out.push([m.matrixWorld.elements.slice(),m.children[0].perchDigits?.state.slice()]);
    if(m.name==='patagium')out.push(m.geometry.attributes.position.array.slice(-390*3));
  });
  assert.equal(out.length,2);
  return out;
}
for (const id of ['cockatoo','flyingfox']) {
  const fox=id==='flyingfox';
  test(id+' · staggered bow, wing play, preening and shared sleep keep the grips planted',()=>{
    const player=actor(id,false),companion=actor(id,true);
    const pair=[player,companion];
    for(let i=0;i<75;i++) pair.forEach(draw);
    const before=pair.map(a=>({pos:a.pos.clone(),site:a.site,grips:grips(a)}));
    for(const style of ['reunion','groom','play','rest']) {
      const peaks=[0,0];
      for(let frame=0;frame<120;frame++) {
        assert.ok(socialPose(player,companion,style,frame/120));
        pair.forEach((a,index)=>{
          draw(a);
          const m=a.model;
          const bend=m.captureBend();
          const weight=fox ?
            style==='reunion' ? Math.abs(bend[14]) : style==='groom' ? bend[10] :
            style==='play' ? bend.web[8] : -bend[11] :
            style==='reunion' ? bend : style==='groom' ? -m.head.getObjectByName('Lower mandible').rotation.x :
            style==='play' ? bend : m.head.rotation.y;
          peaks[index]=Math.max(peaks[index],weight);
          if(frame%20===0){
            assert.deepEqual(grips(a),before[index].grips);
            assert.ok(a.pos.equals(before[index].pos));
            assert.equal(a.site,before[index].site);
            assert.equal(a.events.length,0);
          }
        });
        if(style==='reunion' && frame===21) {
          assert.ok(player.socialCue.nod>.6 && companion.socialCue.nod===0);
          assert.ok(player.gaze<0 && companion.gaze>0);
        }
      }
      const limit=fox ? .47 : style==='groom' ? .07 : style==='rest' ? 1 : .45;
      assert.ok(peaks.every(v=>v>limit),style+' rig response '+peaks);
      assert.equal(socialPose(player,companion,style,1),false);
      assert.ok(!player.socialCue && !companion.socialCue);
    }
  });
  test(id+' · reduced motion, clearance, manual look and interruption priorities',()=>{
    const a=actor(id,false),b=actor(id,true);
    socialPose(a,b,'play',.49);assert.ok(a.socialCue.stretch>.6);
    socialPose(a,b,'play',.49,true);assert.equal(a.socialCue.stretch,0);
    socialPose(a,b,'play',.175,true);assert.ok(a.socialCue.nod<=.18);
    b.pos.x=.45;
    socialPose(a,b,'play',.49);assert.equal(a.socialCue.stretch,0);
    a.lookYaw=.6;assert.equal(socialFrame(a),null);
    a.lookYaw=0;b.gift={};assert.equal(socialPose(a,b,'groom',.2),false);
    assert.ok(!a.socialCue && !b.socialCue);b.gift=null;
    b.pos.x=24;assert.equal(socialPose(a,b,'reunion',.2),false);
    b.pos.x=9;assert.ok(socialPose(a,b,'reunion',.2));
    a.state='fly';draw(a);assert.ok(!a.socialCue);
    clearSocialPose(b);assert.ok(!b.socialCue);
  });
}
