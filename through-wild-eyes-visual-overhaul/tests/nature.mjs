import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { fixture } from '../../tests/through-wild-eyes-visual-overhaul/wild-fixture.mjs';
import { riverField,horizonLight,ParkLight } from '../js/park-light.js';
import { RiverLight } from '../js/river-light.js';
import { makeFilmRiver } from '../js/film-river.js';
import { FilmScenes } from '../js/film-scenes.js';
import { NatureSound,habitatMix,soundBuffer } from '../js/nature-sound.js';

for(const low of [true,false]) {
  const preset=low?'low':'high';
  test('Water edge and tree cover share a stable map on '+preset,()=>{
    const rings=[[[-40,-10],[100,-10],[100,20],[-40,20],[-40,-10]]];
    const trees=[{x:15,z:21,s:1.5,t:2}];
    const f=riverField(rings,trees,low);
    assert.equal(f.data.length,2*f.width*f.height);
    assert.deepEqual(f.data,riverField(rings,trees,low).data);
    assert.ok(f.distance(-39,0)<3);
    assert.ok(Math.abs(f.distance(12,7)-13)<2);
    assert.equal(f.distance(230,-100),40);
    assert.equal(f.distance(-1000,0),40);
    const {x,z,y,w}=f.transform;
    const canopy=(a,b)=>f.data[2*(Math.floor((a-x)*z*f.width)+Math.floor((b-y)*w*f.height)*f.width)+1];
    assert.ok(canopy(15,21)>220);
    assert.equal(canopy(-34,22),0);
  });
  test('The film uses the dipping bat and the replay clock for its reflection on '+preset,()=>{
    const g=fixture('flyingfox',preset);
    const stage=makeFilmRiver(g),eye=new Vector3(),aim=new Vector3();
    stage.pose('skim',12,.5,eye,aim);
    g.camera={position:stage.root.localToWorld(eye)};
    g.mode='tour';g.t=560;
    const time={value:0};
    g.W.water={userData:{uniforms:{time}}};
    g.tour={replay:{frameTime:132},scenes:{kind:'skim',stage}};
    ParkLight.prototype.update.call({weather:{},W:g.W},g);
    const mirror=new RiverLight(g);
    mirror.update();
    assert.ok(mirror.image.visible);
    assert.equal(mirror.actor,stage.bat.root);
    assert.equal(mirror.parts.length,4);
    assert.equal(mirror.material.uniforms.time.value,132);
    g.tour.scenes.kind='lick';
    mirror.update();
    assert.equal(mirror.image.visible,false);
    stage.dispose();
  });
}

test('Twilight passes through a warm horizon and a dark night',()=>{
  const morning=horizonLight(.75),dusk=horizonLight(-.02),night=horizonLight(-.8);
  assert.equal(morning.night+morning.low+morning.glow,0);
  assert.ok(dusk.night>0&&dusk.night<1&&dusk.glow>.95);
  assert.equal(night.glow,0);
  assert.equal(night.night,1);
});

const ctx={createBuffer(_,n){const data=new Float32Array(n);return {getChannelData:()=>data};}};
test('Generated sounds are short, repeatable and have silent edges',()=>{
  for(const kind of ['chirp','insect','leaves','brush','crack','lap']) {
    const samples=soundBuffer(ctx,kind).getChannelData(0);
    assert.deepEqual(samples,soundBuffer(ctx,kind).getChannelData(0));
    assert.ok(samples.length<=1.4*22050);
    assert.ok(Math.abs(samples[0])<1e-5&&Math.abs(samples.at(-1))<.001);
    assert.ok(samples.every(Number.isFinite));
    assert.ok(samples.some(v=>Math.abs(v)>.08));
  }
});
function listener() {
  const target=()=>({gain:{setTargetAtTime(value){this.target=value;}}});
  const map={x0:0,z0:0,width:1,height:1,ground:[255,0]};
  return {
    started:true,amb:{ctx:{currentTime:1,state:'running'},riverGain:target(),cityGain:target()},
    env:{waterLevel:5,overWater:x=>x===0},W:{atmo:{night:0},vegetation:{field:{map}}},
    parkLight:{field:{distance:()=>40},weather:{w:.7,z:0}}
  };
}
test('Water follows the subject, falls away with height and yields to narration',()=>{
  const g=listener(),s=new NatureSound(g),point={x:0,y:5,z:0},calls=[];
  s.play=(kind,bus)=>calls.push([kind,bus]);
  assert.deepEqual(habitatMix(g,point,0),{river:1,shade:1,life:1});
  s.update(point,0);
  assert.equal(g.amb.riverGain.gain.target,.115);
  assert.deepEqual(calls[0],['chirp','birds']);
  g.W.atmo.night=1;
  g.tourVoice={utterance:{}};
  g.amb.ctx.currentTime+=8;
  s.update(point,0);
  assert.equal(g.amb.riverGain.gain.target,.115*.38);
  assert.ok(calls.some(([k])=>k==='insect'));
  assert.equal(habitatMix(g,{...point,y:48},43).river,0);
  assert.equal(habitatMix(g,{...point,x:100},0).river,0);
  g.paused=true;
  s.update(point,0);
  assert.equal(g.amb.riverGain.gain.target,0);
  g.amb.ctx=null;
  s.update(point,0);
});
test('A cinematic gumnut cracks once on a normal crossing and stays silent on seeks and hold',()=>{
  const g=listener(),s=g.natureSound=new NatureSound(g);
  const tour={g,track:{others:[]}},film=new FilmScenes(tour),sounds=[];
  s.play=kind=>sounds.push(kind);
  const pose=t=>film.sound(120+t,'gumnut',t);
  pose(2.32);pose(2.36);pose(2.36);pose(2.38);
  pose(2.31);tour.hold=true;pose(2.37);tour.hold=false;pose(7.1);
  assert.deepEqual(sounds,['crack']);
  s.action('pup',4.71,.04);s.action('lick',1.21,.05);
  assert.deepEqual(sounds,['crack','brush','lap']);
});
