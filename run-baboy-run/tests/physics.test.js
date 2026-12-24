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
    const doll = new Fall(a, c, n % 2)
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
