import { Arena, Fall, dt } from './physics.js'
import { dashDuration, drive } from './movement.js'
import { steer, mud, clamp } from './pursuit.js'
const { hypot, sin, cos } = Math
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
      load: 0,
      drive: 0,
      heading: 0,
      bump: 0,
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
    // Don't introduce a collider on top of the player at a wave change.
    let entry = a
    if (
      hypot(
        sin(entry) * 4.45 - this.player.x,
        -cos(entry) * 6.17 - this.player.z,
      ) < 2
    )
      entry += Math.PI
    const c = {
      ...actor(sin(entry) * 4.45, -cos(entry) * 6.17, -entry),
      index,
      type: [1, 0, 2, 3, 1, 0, 2][index],
      state: 'run',
      timer: 0,
      cd: 1.6,
      think: 0,
      recoil: 0,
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
      p.dash = dashDuration
      p.heading = p.yaw
      p.safe = 0.55
      this.notify('DASH!', p)
    }
  }
  grab(c) {
    this.holder = c
    c.grabTimer = c.timer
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
    c.doll = new Fall(this.arena, c, reason)
    c.state = 'fall'
    c.timer = 1.36
    c.dirt = Math.min(1, c.dirt + (wet ? 0.12 : 0.045))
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
      // Keep the articulated contacts until the slide has slowed. Bound
      // the extra time if another contestant keeps pushing the pile.
      if (c.doll.diving && c.timer > -0.44 && hypot(c.vx, c.vz) > 0.78) return
      const chest = c.doll.parts.chest.p
      if (hypot(chest.x - c.x, chest.z - c.z) > 0.17)
        c.yaw = Math.atan2(chest.x - c.x, chest.z - c.z)
      c.state = 'rise'
      c.timer = 0.88
      // Keep the final bone poses for the get-up blend, but remove their
      // colliders before enabling the capsule in the same space.
      c.doll.free()
      c.x = clamp(c.x, -5.61, 5.61)
      c.z = clamp(c.z, -8.6, 8.6)
      // Hand contact back to the controller at the start of get-up.
      // Let other bodies move the rising contestant out of the way.
      c.body.setTranslation({ x: c.x, y: 0.5, z: c.z }, true)
      c.body.setEnabled(true)
      c.body.setLinvel({ x: c.vx, y: 0, z: c.vz }, true)
    } else {
      c.doll = null
      c.state = 'run'
      c.vx = c.vz = c.think = 0
      c.cd = 0.93
    }
  }
  impact(a, b) {
    // Rapier already resolved the impact. Only contestants can trip or fall.
    if (a === this.player || b === this.player) {
      const c = a === this.player ? b : a
      const p = this.player
      if (c === this.holder) return
      const v = p.body.linvel()
      const loss = (p.vx - v.x) * sin(p.yaw) + (p.vz - v.z) * cos(p.yaw)
      if (loss > 2.1) {
        p.bump = 0.16
        p.dash = 0
        p.drive = p.load = 0
        if (!c.doll && c.state === 'run' && loss > 4.2) {
          c.recoil = 0.24
          c.think = 0.24
        }
      }
      return
    }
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
        sync(runner)
        if (runner.state !== 'dive') runner.state = 'stumble'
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
    p.safe = Math.max(0, p.safe - dt)
    const wet = mud(p.x, p.z)
    p.slip = clamp(p.slip + dt * (wet ? 0.36 : -0.015), 0.19, 1)
    if (wet) p.dirt = Math.min(1, p.dirt + dt * 0.58)
    const len = Math.max(1, hypot(x, z))
    x /= len
    z /= len
    drive(p, x, z, wet, !!this.holder, dt)
    this.arena.facePig(p.body, p.yaw)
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
    for (const c of this.actors) {
      if (c.state === 'fall') {
        c.doll.sync()
        const { p } = c.doll.parts.pelvis
        c.x = p.x
        c.z = p.z
        c.vx = c.doll.velocity.x
        c.vz = c.doll.velocity.z
        if (c.doll.skim) c.dirt = Math.min(1, c.dirt + dt * 2.8)
      } else {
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
