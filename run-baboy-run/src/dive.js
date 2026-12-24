// Metres, seconds and local X rotations. Sample the same skeleton for flight
// and the first Rapier pose, including a dive interrupted by another runner.
export const flight = 0.39
export const gravity = 9.81
const mix = (a, b, t) => a + (b - a) * t
export function ease(x) {
  x = Math.max(0, Math.min(1, x))
  return x * x * (3 - 2 * x)
}

export function divePose(out, seconds, lead) {
  const t = Math.max(0, Math.min(flight, seconds))
  const reach = ease(t / 0.29)
  const pitch = t / flight
  out.height = 0.72 + 0.81 * t - (gravity * t * t) / 2
  out.vy = 0.81 - gravity * t
  out.pelvis = 0.14 + 1.29 * pitch * (1.58 - 0.58 * pitch)
  out.chest = mix(0.55, 0.1, reach)
  out.head = mix(-0.32, -0.46, reach)
  for (const s of [-1, 1]) {
    const front = s === lead
    const kick = ease(t / (front ? 0.24 : 0.16))
    const stretch = ease(t / (front ? 0.25 : 0.31))
    out['thigh' + s] = mix(front ? -1.07 : -0.6, front ? 0.0 : 0.16, kick)
    out['shin' + s] = mix(1.46, front ? 1.12 : 0.7, kick)
    out['foot' + s] = mix(-0.48, 0.32, kick)
    out['arm' + s] = mix(front ? 0.14 : -0.66, front ? -2.71 : -2.57, stretch)
    out['fore' + s] = mix(-1.12, front ? -0.19 : -0.42, stretch)
  }
  return out
}
