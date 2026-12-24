// Test-only module served by profile.py in place of the release entry point.
import { ready, dt } from '../src/physics.js'
import { Round } from '../src/round.js'
import { view } from '../src/render.js'
await ready
const arena = await view(document.querySelector('#scene'))
const opts = { quality: 'low', shake: false }
arena.resize(opts)
document.querySelector('#overlay').hidden = true
const r = new Round((_, c) => arena.react(c))
r.spawn()
for (const c of r.actors) {
  const a = (c.index * Math.PI) / 2 + 0.58
  c.x = Math.sin(a) * 2.52
  c.z = Math.cos(a) * 2.52
  c.yaw = a + Math.PI
  c.oldYaw = c.yaw
  c.vx = -c.x * 1.9
  c.vz = -c.z * 1.9
  c.state = 'dive'
  r.fall(c, 'collision')
}
let ticks = []
for (let i = 0; i < 32; i++) {
  const now = await new Promise(requestAnimationFrame)
  if (i >= 6) ticks.push(now)
  r.step()
  if (i % 4 === 0) arena.react(r.actors[(i / 4) % 4])
  arena.render(r, 1, dt, 'play', opts)
}
globalThis.result = {
  frames: ticks.length - 1,
  fps: 25000 / (ticks.at(-1) - ticks[0]),
  heap: performance.memory.usedJSHeapSize,
  draws: arena.stats.render.calls,
  triangles: arena.stats.render.triangles,
  dolls: r.arena.dolls.size,
}
