import { angle, clamp } from './pursuit.js'
const { sin, cos, atan2, hypot } = Math
export const dashDuration = 0.48
const ease = (t) => {
  t = clamp(t, 0, 1)
  return t * t * (3 - 2 * t)
}

// Load the hind legs, push off, then coast. Drive toward a velocity rather
// than translating the body, so contacts keep their momentum in every phase.
export function drive(p, x, z, wet, held, dt) {
  const input = hypot(x, z)
  const running = wet ? 4.75 : 5.3
  let speed = held ? 1.85 : running
  let traction = wet ? 4.6 : 11
  p.bump = Math.max(0, p.bump - dt)
  p.drive = p.load = 0
  if (p.dash > 0) {
    const t = dashDuration - p.dash
    const aim = input > 0.08 ? atan2(x, z) : p.heading
    if (t < dt * 0.5) p.heading = aim
    // Committed direction during push-off, more steering on landing.
    const rate = (wet ? 1.6 : 2.65) + ease((t - 0.25) / 0.23) * 4
    p.heading += clamp(angle(p.heading, aim), -rate * dt, rate * dt)
    p.load = ease((t + dt) / 0.07) * (1 - ease((t - 0.07) / 0.085))
    p.drive = ease((t - 0.052) / 0.087) * (1 - ease((t - 0.26) / 0.22))
    const cruise = running * (1 - 0.38 * p.load)
    const target = cruise + (wet ? 3.6 : 4.35) * p.drive
    const carry = ease(t / 0.105)
    speed = target * (input + (1 - input) * carry)
    x = sin(p.heading)
    z = cos(p.heading)
    traction += p.drive * (wet ? 5.6 : 8)
    p.dash = Math.max(0, p.dash - dt)
  }
  if (p.bump > 0) traction *= 0.46
  const gain = 1 - Math.exp(-dt * traction)
  p.vx += (x * speed - p.vx) * gain
  p.vz += (z * speed - p.vz) * gain
  p.slide = wet
    ? clamp(hypot(p.vx - x * speed, p.vz - z * speed) / 6, 0, 0.84)
    : 0
  const yaw = p.load > 0 ? p.heading : atan2(p.vx, p.vz)
  p.turn =
    !held && !p.bump && (p.load > 0 || hypot(p.vx, p.vz) > 0.18)
      ? angle(p.yaw, yaw)
      : 0
  const maxTurn = dt * (p.load > 0 ? 24 : 15)
  p.yaw += clamp(p.turn * (p.load > 0 ? 0.6 : 0.32), -maxTurn, maxTurn)
}
