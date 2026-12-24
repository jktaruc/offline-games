import test from 'node:test'
import assert from 'node:assert/strict'
import { Arena, Fall, ready } from '../src/physics.js'
await ready
test('constrained dives carry momentum, stay connected and free every body', () => {
  const a = new Arena()
  const c = {
    type: 0,
    index: 0,
    x: 0,
    z: -2,
    yaw: 0,
    vx: 0,
    vz: 7,
    state: 'dive',
  }
  c.body = a.controller(c, 0, -2)
  const count = a.world.bodies.len()
  for (let n = 0; n < 6; n++) {
    const doll = new Fall(a, c, 'miss')
    let separation = 0
    for (let i = 0; i < 110; i++) {
      a.step(() => {})
      doll.sync()
      for (const p of doll.list) {
        assert(
          p.p.length() < 12 &&
            p.body.linvel().y < 15 &&
            Math.abs(p.q.length() - 1) < 0.001,
        )
        if (!p.parent) continue
        const parent = doll.parts[p.parent]
        const a1 = p.anchor.clone().applyQuaternion(parent.q).add(parent.p)
        const a2 = p.offset.clone().negate().applyQuaternion(p.q).add(p.p)
        separation = Math.max(separation, a1.distanceTo(a2))
      }
    }
    assert(separation < 0.08, 'max gap ' + separation)
    assert(doll.parts.pelvis.p.z > -0.5)
    doll.free()
    assert.equal(a.world.bodies.len(), count)
    assert.equal(a.world.impulseJoints.len(), 0)
  }
  a.free()
})

function slide(z, speed) {
  const a = new Arena()
  const c = {
    type: 2,
    index: 0,
    x: -4.72,
    z,
    yaw: Math.PI / 2,
    vx: speed,
    vz: 0,
    state: 'dive',
    timer: 0,
  }
  c.body = a.controller(c, c.x, c.z)
  const doll = new Fall(a, c, 'miss')
  const { pelvis, chest } = doll.parts
  assert.equal(doll.velocity.x, speed)
  assert(doll.velocity.y < -2.5 && pelvis.p.y < 0.35)
  assert(!doll.landed && !doll.skim)
  let touchdown,
    wet = false,
    speedAtQuarterSecond,
    splitSurface = false
  for (let i = 0; i < 84; i++) {
    a.step(() => {})
    doll.sync()
    if (doll.landed) touchdown ??= pelvis.p.x
    if (doll.skim) wet = true
    if (pelvis.wet && !chest.wet) splitSurface = true
    if (i === 14) speedAtQuarterSecond = doll.velocity.x
    assert(doll.velocity.x > -0.25 && pelvis.p.y > 0.08)
  }
  const distance = pelvis.p.x - touchdown
  assert(distance > 0 && Math.abs(doll.velocity.x) < 0.25)
  assert(!doll.skim && pelvis.collider.friction() > 0.4)
  doll.free()
  a.free()
  return { distance, wet, speedAtQuarterSecond, splitSurface }
}

test('a miss skims across mud, then regains friction on the far bank', () => {
  const dry = slide(-1.35, 6.5)
  const muddy = slide(-4.1, 6.5)
  const slow = slide(-1.35, 4.5)
  assert(!dry.wet && muddy.wet && muddy.splitSurface)
  assert(muddy.speedAtQuarterSecond > 5 && dry.speedAtQuarterSecond < 3.5)
  assert(dry.distance > slow.distance && muddy.distance > dry.distance * 2)
  console.log(
    'slide after ground contact at 6.5 m/s, dirt and mud (m)',
    dry.distance.toFixed(2),
    muddy.distance.toFixed(2),
  )
})
