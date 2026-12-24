import { MathUtils } from 'three'
const { clamp, smoothstep } = MathUtils
// Phase advances by distance travelled. Stance travels backwards exactly
// one stride per cycle. Solve the two links for a level planted hoof.
export function gait(b) {
  let phase = 0,
    speed = 0,
    effort = 0,
    lean = 0
  const legs = []
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      const k = side + '_' + end
      legs.push({
        side,
        end,
        upper: b['leg' + k],
        lower: b['knee' + k],
        foot: b['foot' + k],
      })
    }
  return (dt, t, v, turn = 0, slide = 0, held = false, won = false) => {
    const stride = 0.5 + 0.139 * Math.min(v, 6)
    const run = smoothstep(v, 2.9, 6)
    const moving = smoothstep(v, 0, 0.55)
    const duty = 0.65 - 0.26 * smoothstep(v, 0.4, 4) - 0.12 * run
    phase = (phase + (dt * v * (1 - slide)) / stride) % 1
    const wave = phase * Math.PI * 2
    const bounce = Math.abs(Math.sin(wave)) * moving
    effort += (((v - speed) / dt) * 0.006 - effort) * dt * 10
    speed = v
    lean += (turn - lean) * dt * 9
    const lift = won ? Math.max(0, Math.sin(t * 7)) * 0.24 : held ? 0.16 : 0
    const drop = 0.018 * moving + 0.024 * slide - 0.015 * bounce
    b.spine.position.y = 0.45 - drop + lift
    b.spine.rotation.set(
      clamp(-effort, -0.08, 0.08) - lift * 0.64,
      held ? 0.24 * Math.sin(t * 32) : 0,
      -0.09 * lean,
    )
    b.head.rotation.set(
      0.065 * Math.sin(t * 3) +
        0.028 * Math.sin(15 * t) * (1 - moving) -
        0.09 * run +
        slide * 0.19,
      0.19 * lean,
      0.037 * Math.sin(t * 4),
    )
    b.belly.scale.setScalar(1 + 0.038 * Math.sin(t * 4) + 0.041 * bounce)
    b.tail.rotation.z = 0.25 * Math.sin(t * 10) + 0.4 * lean
    for (const s of [-1, 1])
      b['ear' + s].rotation.z =
        s * (0.075 * Math.sin(t * 6 + s) + 0.21 * bounce - 0.14 * run)
    for (const { side, end, upper, lower, foot } of legs) {
      const q =
        (phase +
          (side === 1 ? 0.5 : 0) +
          (end === 1 ? 0 : 0.74 - 0.24 * smoothstep(v, 0.5, 2) - 0.31 * run)) %
        1
      const u = clamp((q - duty) / (1 - duty), 0, 1)
      const swing = Math.sin(Math.PI * u)
      const z =
        (q < duty
          ? duty * 0.5 - q
          : smoothstep(u, 0, 1) - duty * 0.5 - u * (1 - duty)) *
        stride *
        moving *
        (1 - slide)
      const h =
        0.327 -
        drop +
        side * 0.142 * b.spine.rotation.z -
        (end > 0 ? 0.267 : -0.383) * b.spine.rotation.x -
        swing * (0.07 + 0.055 * run) * moving -
        (held ? 0.05 + 0.034 * Math.sin(22 * t + side + end) : 0)
      const len = Math.hypot(z, h)
      const a = 0.178,
        d = 0.16
      const knee =
        -end *
        Math.acos(clamp((len * len - a * a - d * d) / (2 * a * d), -1, 1))
      upper.rotation.x =
        Math.atan2(-z, h) -
        Math.atan2(d * Math.sin(knee), a + d * Math.cos(knee)) +
        end * 0.238 -
        b.spine.rotation.x
      lower.rotation.x = knee - end * 0.504
      // Extend slightly at full speed to keep the sole grounded.
      upper.scale.setScalar(Math.max(1, len / (a + d)))
      foot.scale.setScalar(1 / upper.scale.x)
      foot.rotation.x =
        -upper.rotation.x -
        lower.rotation.x -
        b.spine.rotation.x +
        0.29 * swing * moving
    }
  }
}
