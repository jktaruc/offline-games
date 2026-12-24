import { flight } from './dive.js'
export const pools = [
  [-3.2, -4.1, 1.72, 1.07],
  [2.6, 3.5, 1.7, 1],
  [-2.8, 5.3, 1.3, 1.4],
  [3.1, -3.9, 1.25, 1.25],
  [0, 0, 1.1, 0.7],
].map(([x, z, rx, rz]) => ({ x, z, rx, rz }))
export function mud(x, z) {
  for (const p of pools)
    if (((x - p.x) / p.rx) ** 2 + ((z - p.z) / p.rz) ** 2 < 1) return true
  return false
}
export const clamp = (x, l, h) => Math.max(l, Math.min(h, x))
const { atan2, sin, cos, hypot } = Math
export const angle = (a, b) => atan2(sin(b - a), cos(b - a))
// reaction, top speed, acceleration, lead, error, dive, balance
const styles = [
  [0.14, 3.41, 5, 0.16, 0.21, 7.8, 1],
  [0.42, 2.68, 3.8, 0.06, 0.68, 5.9, 0.71],
  [0.21, 3.04, 4.7, 0.32, 0.15, 6.5, 1.26],
  [0.28, 2.63, 3.1, 0.19, 0.31, 6, 1.14],
]
export function steer(game, c, dt) {
  const [delay, speed, accel, lead, error, dive, balance] = styles[c.type]
  const { player: p, time, actors } = game
  const dx = p.x - c.x,
    dz = p.z - c.z,
    dist = hypot(dx, dz)
  c.timer -= dt
  c.cd -= dt
  c.think -= dt
  const wet = mud(c.x, c.z)
  if (wet) c.dirt = Math.min(1, c.dirt + dt * 0.47)
  if (c.state === 'fall' || c.state === 'rise') {
    if (c.state === 'rise') {
      c.vx *= 0.86
      c.vz *= 0.86
      c.body.setLinvel({ x: c.vx, y: 0, z: c.vz }, true)
    }
    if (c.timer <= 0) game.recover(c)
    return
  }
  if (c.recoil > 0) {
    c.recoil = Math.max(0, c.recoil - dt)
    c.vx *= 0.94
    c.vz *= 0.94
  } else if (c.state === 'grip') {
    c.vx *= 0.82
    c.vz *= 0.82
    c.yaw += angle(c.yaw, atan2(dx, dz)) * 0.24
  } else if (c.state === 'aim') {
    // Load the last step, then push off over several ticks. Once airborne
    // the diver cannot steer or restore speed lost in a collision.
    const push = clamp(1 - c.timer / 0.1, 0, 1)
    const speed = c.launch ?? dive
    c.vx += (sin(c.yaw) * speed * push - c.vx) * (0.11 + 0.89 * push)
    c.vz += (cos(c.yaw) * speed * push - c.vz) * (0.11 + 0.89 * push)
    c.yaw += angle(c.yaw, atan2(c.tx - c.x, c.tz - c.z)) * 0.28
    if (c.timer <= 0) {
      c.state = 'dive'
      c.timer = flight
      c.dodged = false
    }
  } else if (c.state === 'dive') {
    const forward = dx * sin(c.yaw) + dz * cos(c.yaw)
    const side = dx * cos(c.yaw) - dz * sin(c.yaw)
    // Swept reach envelope of both hands, in the diver's local frame.
    if (
      !game.holder &&
      !c.dodged &&
      p.safe <= 0 &&
      c.timer < 0.34 &&
      forward > 0.18 &&
      forward < 1.17 &&
      Math.abs(side) < 0.45 &&
      forward > Math.abs(side)
    ) {
      game.grab(c)
      return
    }
    if (dist < 1.43) c.near = true
    if (c.near && p.safe > 0) c.dodged = true
    // Let Rapier resolve the hands and shoulders against the bamboo
    // before the torso controller can carry them through the fence.
    const reach = Math.min(1.26, 0.42 + (flight - c.timer) * 4)
    const fence =
      Math.abs(c.x + reach * sin(c.yaw)) > 5.9 ||
      Math.abs(c.z + reach * cos(c.yaw)) > 8.9
    if (c.timer <= 0 || fence) {
      if (c.near && !game.holder) game.near++
      game.fall(c, 'miss')
      return
    }
  } else if (c.state === 'stumble') {
    c.vx *= 0.955
    c.vz *= 0.955
    if (c.timer <= 0) {
      game.fall(c, 'trip')
      return
    }
  } else {
    if (c.think <= 0) {
      c.think = delay
      c.tx = p.x + p.vx * lead + (Math.random() - 0.5) * error * 2
      c.tz = p.z + p.vz * lead + (Math.random() - 0.5) * error * 2
    }
    let tx = c.tx - c.x,
      tz = c.tz - c.z
    const len = hypot(tx, tz) || 1
    tx /= len
    tz /= len
    for (const o of actors) {
      if (o === c || o.doll) continue
      const x = c.x - o.x,
        z = c.z - o.z,
        d = hypot(x, z) || 0.001
      if (d < 1.43) {
        tx += (x / d) * (1.43 - d)
        tz += (z / d) * (1.43 - d)
      }
    }
    if (c.type === 2 && !wet && mud(c.x + tx, c.z + tz)) {
      const x = tx
      tx -= tz * 0.87
      tz += x * 0.87
    }
    // Give the pig an exit from a crowd after a successful escape.
    if (p.safe > 0 && dist < 1.55) {
      tx -= (1.5 * dx) / Math.max(0.01, dist)
      tz -= (1.5 * dz) / Math.max(0.01, dist)
    }
    const turn = angle(c.yaw, atan2(tx, tz))
    const v = hypot(c.vx, c.vz)
    if (wet && v > 2.1 && Math.abs(turn) * v > 5.1 * balance && c.cd < 0.45) {
      game.fall(c, 'slip')
      return
    }
    c.yaw += turn * Math.min(1, dt * 8)
    const pace =
      ((speed + time * 0.021) *
        clamp((time - 0.35) / 4, 0, 1) *
        (wet ? 0.84 : 1)) /
      (hypot(tx, tz) || 1)
    const traction = dt * accel * (wet ? 0.47 : 1)
    c.vx += (tx * pace - c.vx) * traction
    c.vz += (tz * pace - c.vz) * traction
    if (
      time > 3.4 &&
      dist < dive * 0.39 &&
      c.cd <= 0 &&
      !game.holder &&
      p.safe < 0.32
    ) {
      c.state = 'aim'
      c.launch =
        dive * 0.78 + 0.46 * clamp(c.vx * sin(c.yaw) + c.vz * cos(c.yaw), 0, 4)
      c.lead = sin(c.phase) > 0 ? 1 : -1
      c.windup = c.timer = 0.54 - time * 0.0028
      c.near = false
      c.think = 1
    }
  }
  c.body.setLinvel({ x: c.vx, y: 0, z: c.vz }, true)
}
