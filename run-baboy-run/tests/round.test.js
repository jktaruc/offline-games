import test from 'node:test'
import assert from 'node:assert/strict'
import { ready } from '../src/physics.js'
import { Round } from '../src/round.js'
await ready
test('round, dash cooldown, ramp, survival and reset', () => {
  const r = new Round()
  r.action()
  r.step(1)
  assert(r.player.cool > 3)
  r.action()
  assert(r.player.cool < 3.8)
  r.player.safe = 100
  for (let i = 1; i < 3600; i++) r.step(Math.cos(i / 60), Math.sin(i / 60))
  assert.equal(r.result, 'won')
  assert.equal(r.time, 60)
  assert.equal(r.actors.length, 7)
  assert.equal(r.player.cool, 0)
  r.reset()
  assert.equal(r.time, 0)
  assert.equal(r.actors.length, 3)
  r.arena.free()
})
test('physical hold, escaping and capture', () => {
  const r = new Round()
  for (const escape of [true, false]) {
    r.reset()
    for (let i = 0; i < 900 && !r.holder; i++) r.step()
    assert(r.holder)
    assert(r.arena.joint.isValid())
    if (escape) {
      const held = r.holder
      for (let i = 0; i < 10 && r.holder; i++) r.action()
      assert.equal(r.escapes, 1)
      assert.equal(r.arena.joint, null)
      for (let i = 0; i < 150; i++) r.step(1)
      assert(!held.doll)
    } else {
      for (const c of r.actors)
        if (c !== r.holder) {
          c.state = 'run'
          c.cd = 10
        }
      for (let i = 0; i < 165; i++) r.step()
      assert.equal(r.result, 'caught')
    }
  }
  r.arena.free()
})

function stage(c, x, z, vx, vz, state = 'run') {
  Object.assign(c, {
    x,
    z,
    vx,
    vz,
    yaw: Math.atan2(vx, vz),
    state,
    timer: 0.38,
    cd: 0,
    think: 1,
    tx: x + vx,
    tz: z + vz,
  })
  c.body.setTranslation({ x, y: 0.5, z }, true)
}
test('two diving contestants make contact, third trips on the moving bodies', () => {
  const r = new Round(),
    [a, b, c] = r.actors
  stage(a, -0.385, -3, 7, 0, 'dive')
  stage(b, 0.385, -3, -6, 0, 'dive')
  stage(c, 0, -4.55, 0, 4)
  r.frames = 500
  r.step()
  r.step()
  assert(a.doll && b.doll)
  assert.equal(r.chain, 2)
  assert(a.doll.parts.pelvis.body.linvel().x < 6)
  for (let i = 0; i < 36; i++) r.step()
  assert(c.doll)
  assert.equal(r.maxChain, 3)
  r.arena.free()
})
test('mud extends braking distance and a hard pivot causes a slip', () => {
  const r = new Round(),
    p = r.player
  p.vx = 4
  r.move(0, 0)
  const dry = p.vx
  p.x = p.z = 0
  p.vx = 4
  r.move(0, 0)
  assert(p.vx > dry && p.slide > 0)
  const a = r.actors[0]
  stage(a, -3.2, -4.1, 3, 0)
  a.tx = -5
  r.step()
  assert(a.doll)
  r.arena.free()
})
test('passing behind a diver cannot initiate a grip, and a miss slides', () => {
  const r = new Round(),
    a = r.actors[0]
  stage(a, 0.29, 0.9, 6, 0, 'dive')
  a.timer = 0.12
  for (let i = 0; i < 22; i++) r.step()
  assert(!r.holder && a.doll && a.x > 1.47)
  r.arena.free()
})
