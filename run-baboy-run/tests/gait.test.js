import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Vector3 } from 'three'
import { gait } from '../src/gait.js'

test('the four hooves take turns bearing weight without sustained skating', async () => {
  const source = readFileSync(new URL('../assets/biik.glb', import.meta.url))
  const { scene } = await new GLTFLoader().parseAsync(
    source.buffer.slice(source.byteOffset, source.byteOffset + source.length),
    '',
  )
  const bones = {}
  scene.traverse((o) => {
    if (o.isBone) bones[o.name] = o
  })
  const feet = Object.values(bones).filter((b) => b.name.startsWith('foot'))
  assert.equal(feet.length, 4)
  for (const speed of [1, 2.6, 5.3]) {
    const tick = gait(bones),
      last = new Map(),
      contacts = [0, 0, 0, 0]
    for (let i = 0; i < 180; i++) {
      tick(1 / 60, i / 60, speed)
      scene.position.z = (i * speed) / 60
      scene.updateMatrixWorld()
      feet.forEach((bone, index) => {
        const sole = bone.localToWorld(new Vector3(0, -0.068, 0.02))
        assert(sole.y > -0.025 && sole.y < 0.18)
        const old = last.get(bone)
        if (sole.y < 0.008 && old?.y < 0.008 && i > 30) {
          assert(Math.abs(sole.z - old.z) < 0.013)
          contacts[index]++
        }
        last.set(bone, sole)
      })
    }
    assert(contacts.every((count) => count > 12))
  }
})

test('dash stays planted during load, then extends into a gallop', async () => {
  const source = readFileSync(new URL('../assets/biik.glb', import.meta.url))
  const { scene } = await new GLTFLoader().parseAsync(
    source.buffer.slice(source.byteOffset, source.byteOffset + source.length),
    '',
  )
  const b = {}
  scene.traverse((o) => {
    if (o.isBone) b[o.name] = o
  })
  const { drive, dashDuration } = await import('../src/movement.js')
  const p = { yaw: 0, heading: 0, vx: 0, vz: 0, dash: dashDuration, bump: 0 }
  const tick = gait(b)
  const soles = Object.values(b).filter((o) => o.name.startsWith('foot'))
  let crouch = 1,
    air = 0
  for (let i = 0; i < 36; i++) {
    drive(p, 0, 1, false, false, 1 / 60)
    tick(1 / 60, i / 60, p.vz, 0, 0, false, false, p)
    scene.updateMatrixWorld()
    if (i < 6) crouch = Math.min(crouch, b.spine.position.y)
    const heights = soles.map(
      (o) => o.localToWorld(new Vector3(0, -0.068, 0.02)).y,
    )
    assert(heights.every((y) => y > -0.028 && y < 0.185))
    if (i < 6) assert(Math.min(...heights) < 0.012)
    if (heights.every((y) => y > 0.009)) air++
  }
  assert(crouch < 0.4 && air > 0 && air < 12)
})
