import { Arena, Fall, dt } from './physics.js'
import { steer, mud, angle, clamp } from './pursuit.js'
const { hypot, sin, cos, atan2 } = Math
const actor = (x, z, yaw = 0) => ({
  x,
  z,
  yaw,
  oldX: x,
  oldZ: z,
  oldYaw: yaw,
  vx: 0,
  vz: 0,
  phase: 0,
  dirt: 0,
})
function snapshot(c) {
  c.oldX = c.x
  c.oldZ = c.z
  c.oldYaw = c.yaw
}
function sync(c) {
  const p = c.body.translation(),
    v = c.body.linvel()
  c.x = p.x
  c.z = p.z
  c.vx = v.x
  c.vz = v.z
}
export class Round {
  constructor(notify = () => {}) {
    this.notify = notify
    this.hit = this.impact.bind(this)
    this.reset()
  }
  reset() {
    this.arena?.free()
    this.arena = new Arena()
    this.player = {
      ...actor(0, 0.9),
      safe: 0,
      cool: 0,
      dash: 0,
      slip: 0.45,
      turn: 0,
      slide: 0,
    }
    this.player.body = this.arena.controller(this.player, 0, 0.9, true)
    this.actors = []
    this.time =
      this.frames =
      this.near =
      this.escapes =
      this.falls =
      this.chain =
      this.maxChain =
      this.progress =
        0
    this.lastFall = -10
    this.holder = null
    this.result = null
    for (let n = 0; n < 3; n++) this.spawn()
  }
  get score() {
    return (
      this.near * 50 +
      this.escapes * 150 +
      this.falls * 25 +
      this.maxChain * 40 +
      Math.floor(this.time * 10)
    )
  }
  spawn() {
    const index = this.actors.length
    const a = [-0.97, 0.91, 3.31, 1.99, -2.22, 0.28, -0.21][index]
    const c = {
      ...actor(sin(a) * 4.45, -cos(a) * 6.17, -a),
      index,
      type: [1, 0, 2, 3, 1, 0, 2][index],
      state: 'run',
      timer: 0,
      cd: 1.6,
      think: 0,
    }
    c.body = this.arena.controller(c, c.x, c.z)
    this.actors.push(c)
  }
  action() {
    if (this.result) return
    const p = this.player
    if (this.holder) {
      this.progress +=
        (0.136 + p.slip * 0.163) * (this.holder.type === 3 ? 0.78 : 1)
      if (this.progress >= 1) this.escape()
    } else if (p.cool <= 0) {
      p.cool = 3.8
      p.dash = 0.36
      p.safe = 0.55
      this.notify('DASH!', p)
    }
  }
  grab(c) {
    this.holder = c
    c.state = 'grip'
    c.timer = 2.6
    this.progress = this.player.slip * 0.38
    this.arena.grip(c.body, this.player.body)
    c.vx *= 0.2
    c.vz *= 0.2
    c.body.setLinvel({ x: c.vx, y: 0, z: c.vz }, true)
    this.notify('NAHULI! WIGGLE!', c)
  }
  escape() {
    const c = this.holder,
      remaining = c.timer
    this.arena.release()
    this.holder = null
    this.escapes++
    this.player.safe = 1.4
    this.player.slip = Math.max(0.19, this.player.slip - 0.13)
    c.vx -= sin(c.yaw) * 2
    c.vz -= cos(c.yaw) * 2
    this.fall(c, 'grip')
    this.notify(remaining > 1.1 ? 'PERFECT ESCAPE!' : 'NAKAWALA!', this.player)
  }
  fall(c, reason) {
    if (c.doll || c === this.holder || c.state === 'rise') return
    if (this.arena.dolls.size >= 4) {
      c.state = 'stumble'
      c.timer = 0.16
      return
    }
    const wet = mud(c.x, c.z)
    c.doll = new Fall(this.arena, c, wet)
    c.state = 'fall'
    c.timer = 1.36
    c.dirt = Math.min(1, c.dirt + (wet ? 0.7 : 0.14))
    this.chain = this.time - this.lastFall < 0.68 ? this.chain + 1 : 1
    this.lastFall = this.time
    this.falls++
    this.maxChain = Math.max(this.chain, this.maxChain)
    this.notify(
      this.chain >= 3
        ? 'TRIPLE COLLISION!'
        : this.chain === 2
          ? 'DOUBLE TUMBLE!'
          : reason === 'slip'
            ? 'MUD MASTER!'
            : reason === 'miss'
              ? 'MISSED ME!'
              : 'LAGLAG!',
      c,
    )
  }
  recover(c) {
    if (c.state === 'fall') {
      c.state = 'rise'
      c.timer = 0.88
      for (const p of c.doll.list) p.body.setEnabled(false)
      c.x = clamp(c.x, -5.61, 5.61)
      c.z = clamp(c.z, -8.6, 8.6)
    } else {
      c.doll.free()
      c.doll = null
      c.body.setTranslation({ x: c.x, y: 0.5, z: c.z }, true)
      c.body.setEnabled(true)
      c.body.setLinvel({ x: 0, y: 0, z: 0 }, true)
      c.state = 'run'
      c.vx = c.vz = c.think = 0
      c.cd = 0.93
    }
  }
  impact(a, b) {
    if (a === this.holder || b === this.holder) {
      const other = a === this.holder ? b : a
      if (other.state === 'dive' || other.state === 'fall') this.escape()
      return
    }
    if (a.doll || b.doll) {
      const runner = a.doll ? b : a
      if (
        !runner.doll &&
        runner.state !== 'stumble' &&
        hypot(runner.vx, runner.vz) > 2.3
      ) {
        runner.state = 'stumble'
        runner.timer = 0.15
        this.fall(runner, 'trip')
      }
    } else if (
      (a.state === 'dive' || b.state === 'dive') &&
      hypot(a.vx - b.vx, a.vz - b.vz) > 2.5
    ) {
      sync(a)
      sync(b)
      this.fall(a, 'collision')
      this.fall(b, 'collision')
    }
  }
  move(x, z) {
    const p = this.player
    p.cool = Math.max(0, p.cool - dt)
    p.dash = Math.max(0, p.dash - dt)
    p.safe = Math.max(0, p.safe - dt)
    const wet = mud(p.x, p.z)
    p.slip = clamp(p.slip + dt * (wet ? 0.36 : -0.015), 0.19, 1)
    if (wet) p.dirt = Math.min(1, p.dirt + dt * 0.58)
    const len = Math.max(1, hypot(x, z))
    x /= len
    z /= len
    if (p.dash && hypot(x, z) < 0.08) {
      x = sin(p.yaw)
      z = cos(p.yaw)
    }
    const speed = this.holder ? 1.85 : p.dash ? 9.5 : wet ? 4.75 : 5.3
    const traction = dt * (wet ? 4.6 : 11)
    p.vx += (x * speed - p.vx) * traction
    p.vz += (z * speed - p.vz) * traction
    p.slide = wet
      ? clamp(hypot(p.vx - x * speed, p.vz - z * speed) / 6, 0, 0.84)
      : 0
    p.body.setLinvel({ x: p.vx, y: 0, z: p.vz }, true)
    if (this.holder) {
      this.progress +=
        dt * (0.04 * p.slip + Math.max(0, -(x * p.vx + z * p.vz)) * 0.23)
      if (this.progress >= 1) this.escape()
      else if (this.holder.timer <= 0) this.result = 'caught'
    }
  }
  step(x = 0, z = 0) {
    if (this.result) return
    this.time = ++this.frames * dt
    const p = this.player
    snapshot(p)
    if (this.actors.length < Math.min(7, 3 + Math.floor((this.time + 2) / 12)))
      this.spawn()
    this.move(x, z)
    for (const c of this.actors) {
      snapshot(c)
      steer(this, c, dt)
    }
    this.arena.step(this.hit)
    sync(p)
    const v = hypot(p.vx, p.vz)
    p.phase += v * dt * 4.5
    p.turn = v > 0.18 && !this.holder ? angle(p.yaw, atan2(p.vx, p.vz)) : 0
    p.yaw += p.turn * 0.32
    for (const c of this.actors) {
      if (c.state === 'fall') {
        c.doll.sync()
        const { p } = c.doll.parts.pelvis
        c.x = p.x
        c.z = p.z
      } else if (!c.doll) {
        sync(c)
        c.phase += hypot(c.vx, c.vz) * dt * 3.9
      }
    }
    if (this.frames >= 3600) this.result = 'won'
    if (this.result) {
      this.arena.release()
      this.holder = null
    }
  }
}
