import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Scene, Vector3 } from 'three'
import { rig, runner } from '../src/actors.js'
import { Arena, Fall, ready } from '../src/physics.js'
import { flight } from '../src/dive.js'

await ready
test('rendered dive keeps its pose at the ragdoll handoff on all four rigs', async () => {
  const arena = new Arena()
  for (let type = 0; type < 4; type++) {
    const data = readFileSync(
      new URL('../assets/runner' + type + '.glb', import.meta.url),
    )
    const { scene } = await new GLTFLoader().parseAsync(
      data.buffer.slice(data.byteOffset, data.byteOffset + data.length),
      '',
    )
    const model = rig(new Scene(), scene)
    const c = {
      type,
      index: type,
      x: 0,
      z: -2,
      yaw: Math.PI / 2,
      oldX: 0,
      oldZ: -2,
      oldYaw: Math.PI / 2,
      vx: 6.5,
      vz: 0,
      state: 'dive',
      phase: 0,
      recoil: 0,
      dirt: 0,
      lead: type % 2 ? 1 : -1,
    }
    c.body = arena.controller(c, c.x, c.z)
    for (const timer of [flight * 0.6, 0]) {
      c.state = 'dive'
      c.timer = timer
      runner(model, c, 1)
      const points = ['pelvis', 'head', 'fore1', 'fore-1', 'foot1', 'foot-1']
      const pose = points.map((name) =>
        model.b[name].getWorldPosition(new Vector3()),
      )
      if (!timer) {
        assert(pose[1].x > pose[0].x + 0.52)
        assert(pose[2].x > pose[1].x + 0.12)
        assert(pose[4].x < pose[0].x - 0.45)
      }
      c.doll = new Fall(arena, c, 'miss')
      c.state = 'fall'
      c.timer = 1.36
      runner(model, c, 1)
      points.forEach((name, i) => {
        const delta = model.b[name]
          .getWorldPosition(new Vector3())
          .distanceTo(pose[i])
        assert(delta < 0.002, name + ' moved ' + delta)
      })
      c.doll.free()
      c.doll = null
    }
  }
  arena.free()
})
