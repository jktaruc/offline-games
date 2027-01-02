import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene, Vector3 } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { FilmScenes } from '../js/film-scenes.js';
import { makeFilmPark } from '../js/film-park.js';
import { makeFilmRiver } from '../js/film-river.js';

const game = () => ({scene:new Scene(), rig:{reduced:false}, env:{waterLevel:0}});

test('The first visible spray and the single splash share a frame on the river', t => {
  const g=game(), river=makeFilmRiver(g), eye=new Vector3(), aim=new Vector3();
  t.after(()=>river.dispose());
  let splashes=0;
  g.voices={splash(){splashes++;}};
  const film=new FilmScenes({g,track:{others:[]}});
  for (let frame=9*30; frame<=12*30; frame++) {
    const time=frame/30;
    river.pose('skim',time,.5,eye,aim);
    film.sound(120+time,'skim',time);
    assert.equal(splashes,river.drops.count>0?1:0);
  }
  assert.equal(splashes,1);
  g.rig.reduced=true;
  river.pose('skim',0,.5,eye,aim);
  const offset=eye.clone().sub(aim);
  river.pose('skim',12,.5,eye,aim);
  assert.ok(eye.sub(aim).distanceTo(offset)<1e-6);
});

test('Cut away from the eggs at “Weeks later”, then switch feeding turns smoothly', t => {
  const stage=makeFilmPark(game()), eye=new Vector3(), aim=new Vector3();
  t.after(()=>stage.dispose());
  const chicks=[1,2].map(i=>stage.root.getObjectByName('Nestling '+i));
  const pose=time=>stage.pose('nest',time,16/9,eye,aim);
  pose(19.99);
  const close=eye.distanceTo(aim);
  assert.equal(chicks[0].parent.visible,false);
  pose(20);
  assert.equal(chicks[0].parent.visible,true);
  assert.ok(eye.distanceTo(aim)>close*1.5);
  for (const turn of [25,30,35]) {
    pose(turn-.001);
    const previous=chicks.map(chick=>chick.position.clone());
    pose(turn+.001);
    chicks.forEach((chick,i)=>assert.ok(chick.position.distanceTo(previous[i])<.0001));
    pose(turn+2);
    const feeding=Math.floor(turn/5)%2;
    assert.ok(chicks[feeding].position.y>chicks[1-feeding].position.y);
  }
});
