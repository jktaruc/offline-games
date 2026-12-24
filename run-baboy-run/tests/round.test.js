import test from 'node:test'
import assert from 'node:assert/strict'
import {ready} from '../src/physics.js'
import {Round} from '../src/round.js'
await ready
test('round, dash cooldown, ramp, survival and reset',()=>{
 const r=new Round()
 r.action();r.step(1)
 assert(r.player.cool>3);r.action();assert(r.player.cool<3.8)
 r.player.safe=100
 for(let i=1;i<3600;i++)r.step(Math.cos(i/60),Math.sin(i/60))
 assert.equal(r.result,'won');assert.equal(r.time,60)
 assert.equal(r.actors.length,7);assert.equal(r.player.cool,0)
 r.reset();assert.equal(r.time,0);assert.equal(r.actors.length,3)
 r.arena.free()
})
test('physical hold, escaping and capture',()=>{
 const r=new Round()
 for(const escape of [true,false]){
   r.reset()
   for(let i=0;i<900&&!r.holder;i++)r.step()
   assert(r.holder)
   assert(r.arena.joint.isValid())
   if(escape){
     const held=r.holder;for(let i=0;i<10&&r.holder;i++)r.action()
     assert.equal(r.escapes,1)
     assert.equal(r.arena.joint,null)
     for(let i=0;i<150;i++)r.step(1)
     assert(!held.doll)
   }else{
     for(const c of r.actors)if(c!==r.holder){c.state="run";c.cd=10}for(let i=0;i<165;i++)r.step()
     assert.equal(r.result,'caught')
   }
 }
 r.arena.free()
})
