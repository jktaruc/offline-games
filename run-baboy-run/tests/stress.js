import { Round } from '../src/round.js'
import { ready } from '../src/physics.js'
import assert from 'node:assert/strict'
await ready
const game = new Round()
const steps = []
for (let round = 0; round < 24; round++) {
  game.reset()
  game.spawn()
  for (const c of game.actors) {
    const a = (c.index * Math.PI) / 2
    c.x = Math.sin(a) * 1.1
    c.z = Math.cos(a) * 1.1
    c.yaw = a + Math.PI
    c.vx = -c.x * 5
    c.vz = -c.z * 5
    c.state = 'dive'
    game.fall(c, 'collision')
  }
  for (let i = 0; i < 150; i++) {
    const start = performance.now()
    game.step()
    if (round > 2 && i < 80) steps.push(performance.now() - start)
    for (const doll of game.arena.dolls) {
      for (const p of doll.list) {
        assert(
          p.p.length() < 13 &&
            p.p.y > -0.25 &&
            p.p.y < 4 &&
            Math.abs(p.q.length() - 1) < 0.001,
        )
      }
    }
  }
  assert.equal(game.arena.dolls.size, 0)
  assert.equal(game.arena.world.bodies.len(), 8)
  assert.equal(game.arena.world.impulseJoints.len(), 0)
}
steps.sort((a, b) => a - b)
console.log(
  steps.length,
  'four-doll simulation ticks (ms), p50/p95/max',
  ...[0.5, 0.95, 1].map((x) =>
    steps[Math.floor(x * (steps.length - 1))].toFixed(2),
  ),
)
game.arena.free()
