import R from '@dimforge/rapier3d-compat'
import { Vector3, Quaternion } from 'three'
import { divePose, flight, gravity } from './dive.js'
import { mud, clamp } from './pursuit.js'
export const dt = 1 / 60
export const ready = R.init()
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
const Q = () => new Quaternion()
const right = V(1),
  up = V(0, 1)
const wall = 1,
  pig = 2,
  human = 4,
  prop = 8
const groups = (category, mask = 65535) => (category << 16) | mask
export class Arena {
  constructor() {
    this.world = new R.World(V(0, -gravity))
    this.world.timestep = dt
    this.world.integrationParameters.maxCcdSubsteps = 2
    this.world.numSolverIterations = 7
    this.events = new R.EventQueue(true)
    this.owners = new Map()
    this.facing = Q()
    this.props = []
    this.dolls = new Set()
    for (const [x, y, z, w, h, d] of [
      [0, -0.16, 0, 7, 0.16, 10],
      [-6.22, 0.9, 0, 0.22, 1, 10],
      [6.22, 0.9, 0, 0.22, 1, 10],
      [0, 0.9, -9.22, 7, 1, 0.22],
      [0, 0.9, 9.22, 7, 1, 0.22],
    ]) {
      this.world.createCollider(
        R.ColliderDesc.cuboid(w, h, d)
          .setTranslation(x, y, z)
          .setFriction(0.45)
          .setCollisionGroups(groups(wall)),
      )
    }
    for (const [x, z] of [
      [-4.6, 2],
      [4.8, -1],
      [0.6, -7],
    ]) {
      const b = this.world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(x, 0.22, z)
          .setLinearDamping(0.6)
          .setAngularDamping(0.85)
          .setCcdEnabled(true),
      )
      this.world.createCollider(
        R.ColliderDesc.cylinder(0.21, 0.21)
          .setMass(3)
          .setRestitution(0.23)
          .setCollisionGroups(groups(prop)),
        b,
      )
      this.props.push(b)
    }
  }
  controller(owner, x, z, isPig = false) {
    // The pig's capsule runs along its back, low enough to meet fallen limbs.
    const shape = isPig
      ? R.ColliderDesc.capsule(0.404, 0.289).setRotation(
          Q().setFromAxisAngle(right, Math.PI / 2),
        )
      : R.ColliderDesc.capsule(0.14, 0.326)
    const b = this.world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(x, isPig ? 0.334 : 0.5, z)
        .enabledTranslations(true, false, true)
        .lockRotations()
        .setCcdEnabled(true),
    )
    const c = this.world.createCollider(
      shape
        .setFriction(0.08)
        .setMass(isPig ? 19 : owner.type === 3 ? 94 : 67)
        .setRestitution(0.14)
        .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS)
        .setCollisionGroups(groups(isPig ? pig : human)),
      b,
    )
    this.owners.set(c.handle, owner)
    return b
  }
  facePig(body, yaw) {
    body.setRotation(this.facing.setFromAxisAngle(up, yaw), true)
  }
  grip(body, other) {
    this.release()
    this.joint = this.world.createImpulseJoint(
      R.JointData.spring(0.74, 1480, 144, V(), V()),
      body,
      other,
      true,
    )
  }
  release() {
    if (this.joint) this.world.removeImpulseJoint(this.joint, true)
    this.joint = null
  }
  step(hit) {
    this.world.step(this.events)
    this.events.drainCollisionEvents((i, j, start) => {
      const a = this.owners.get(i),
        b = this.owners.get(j)
      if (start && a && b && a !== b) hit(a, b)
    })
  }
  free() {
    this.events.free()
    this.world.free()
  }
}

// Bind position, collider centre relative to pivot, radius, half-length,
// mass, parent, sagittal limits. Feet use a horizontal box.
export function anatomy(type) {
  const parts = [
    ['pelvis', V(0, 0.926), V(), 0.145, 0.02, 11],
    [
      'chest',
      V(0, 1.035),
      V(0, 0.196),
      0.158,
      0.082,
      22,
      'pelvis',
      -0.42,
      0.96,
    ],
    [
      'head',
      V(0, 1.49, 0.018),
      V(0, 0.135, 0.018),
      0.119,
      0.022,
      5,
      'chest',
      -0.48,
      0.57,
    ],
  ]
  for (const s of [-1, 1]) {
    const scale = [1, 0.94, 0.96, 1.19][type]
    const x = 0.103 * s * scale,
      a = 0.219 * s * scale
    parts.push(
      [
        'arm' + s,
        V(a, 1.383),
        V(0.025 * s, -0.147),
        0.066,
        0.092,
        2.7,
        'chest',
        -2.72,
        1.05,
      ],
      [
        'fore' + s,
        V(a, 1.079),
        V(0.047 * s, -0.175, 0.012),
        0.054,
        0.135,
        2,
        'arm' + s,
        -2.32,
        0.055,
      ],
      [
        'thigh' + s,
        V(x, 0.913),
        V(0, -0.198),
        0.088,
        0.115,
        7.1,
        'pelvis',
        -1.86,
        0.68,
      ],
      [
        'shin' + s,
        V(x, 0.51, 0.016),
        V(0, -0.201),
        0.064,
        0.139,
        3.8,
        'thigh' + s,
        -0.03,
        2.24,
      ],
      [
        'foot' + s,
        V(x, 0.099),
        V(0, -0.048, 0.056),
        0.055,
        0.12,
        1.35,
        'shin' + s,
        -0.51,
        0.61,
      ],
    )
  }
  return parts
}

export class Fall {
  constructor(arena, c, reason) {
    this.arena = arena
    arena.dolls.add(this)
    this.parts = {}
    // A previously active capsule can still have broad-phase pairs as
    // it retires. Don't let it hit the diver or block other runners.
    this.controller = c.body.collider(0)
    this.controller.setCollisionGroups(0)
    c.body.setEnabled(false)
    const mask = 16 << c.index
    const yaw = Q().setFromAxisAngle(up, c.yaw)
    this.age = 0
    this.entrySpeed = Math.hypot(c.vx, c.vz)
    this.diving = c.state === 'dive'
    const air =
      this.diving && divePose({}, flight - (c.timer ?? 0), c.lead ?? 1)
    const origin = V(c.x, air ? air.height - 0.926 : 0, c.z)
    const forward = c.vx * Math.sin(c.yaw) + c.vz * Math.cos(c.yaw)
    const lateral = c.vx * Math.cos(c.yaw) - c.vz * Math.sin(c.yaw)
    const tilt = c.state === 'grip' ? 0.78 : c.state === 'aim' ? 0.55 : 0.21
    // Rotation about the hips also contributes to each limb's linear
    // velocity. A runner's feet skid out from under them on a hard turn.
    const pitch = air
      ? 1.39
      : reason === 'slip'
        ? -2.8
        : clamp(1.85 + forward * 0.48, -3.4, 3.8)
    const spin = V(pitch, 0, clamp(-lateral * 0.83, -2.9, 2.9)).applyQuaternion(
      yaw,
    )
    const hip = V(c.x, air ? air.height : 0.926, c.z)
    const velocity = V(c.vx, air ? air.vy : 0, c.vz)
    for (const [name, pivot, offset, r, h, m, parent, min, max] of anatomy(
      c.type,
    )) {
      const prev = this.parts[parent]
      const angle = air
        ? air[name]
        : name === 'chest'
          ? tilt
          : name.startsWith('arm')
            ? -tilt * 1.69
            : name.startsWith('fore')
              ? -0.43
              : name.startsWith('shin')
                ? 0.25
                : name.startsWith('thigh')
                  ? -0.19
                  : 0
      const q = (prev ? prev.q : yaw)
        .clone()
        .multiply(Q().setFromAxisAngle(right, angle))
      const anchor = prev ? pivot.clone().sub(prev.pivot).sub(prev.offset) : V()
      const p = prev
        ? anchor.clone().applyQuaternion(prev.q).add(prev.p)
        : pivot.clone().add(origin)
      p.add(offset.clone().applyQuaternion(q))
      const v = spin.clone().cross(p.clone().sub(hip)).add(velocity)
      const body = arena.world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(p.x, p.y, p.z)
          .setRotation(q)
          .setLinvel(v.x, v.y, v.z)
          .setAngvel(spin)
          .setAngularDamping(1.75)
          .setLinearDamping(0.08)
          .setAdditionalSolverIterations(3)
          .setCcdEnabled(true),
      )
      const shape = name.startsWith('foot')
        ? R.ColliderDesc.cuboid(r, 0.05, h)
        : R.ColliderDesc.capsule(h, r)
      const collider = arena.world.createCollider(
        shape
          .setMass(m)
          .setFriction(0.45)
          .setFrictionCombineRule(R.CoefficientCombineRule.Min)
          .setRestitution(0.015)
          .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS)
          .setCollisionGroups(groups(mask, 65535 ^ mask)),
        body,
      )
      arena.owners.set(collider.handle, c)
      const part = {
        body,
        collider,
        r,
        h,
        foot: name.startsWith('foot'),
        wet: false,
        grounded: false,
        offset,
        pivot,
        p,
        q,
        parent,
        oldQ: q.clone(),
        oldP: p.clone(),
        anchor,
      }
      if (prev) {
        const joint = arena.world.createImpulseJoint(
          R.JointData.revolute(anchor, offset.clone().negate(), right),
          prev.body,
          body,
          true,
        )
        joint.setLimits(min, max)
        joint.setContactsEnabled(false)
        // Soft neck and elbow resistance keep the chin up and let the
        // elbows give under load without locking the pose to the ground.
        if (name === 'head')
          joint.configureMotorPosition(air ? -0.46 : -0.12, 920, 53)
        if (air && name === 'chest')
          joint.configureMotorPosition(-0.15, 390, 31)
        if (air && name.startsWith('fore'))
          joint.configureMotorPosition(-0.48, 53, 9)
        part.joint = joint
      }
      this.parts[name] = part
    }
    this.list = Object.values(this.parts)
    this.velocity = velocity
    this.landed = false
    this.skim = false
    this.surface()
    // Hold the pelvis to the last running trajectory while the upper body
    // pitches forward on a trip. Release it when the support foot gives way.
    this.support = c.state === 'stumble' ? 9 : 0
    if (this.support)
      this.parts.pelvis.body.setBodyType(
        R.RigidBodyType.KinematicVelocityBased,
        true,
      )
  }
  surface() {
    // A hand can still be on dirt as the chest crosses a puddle edge.
    // Set friction just before contact. Airborne limbs get no ground drag.
    for (const part of this.list) {
      const { p, q, r, h, body, collider } = part
      const extent = part.foot
        ? 2 * r * Math.abs(q.x * q.y + q.w * q.z) +
          0.05 * Math.abs(1 - 2 * (q.x * q.x + q.z * q.z)) +
          2 * h * Math.abs(q.y * q.z - q.w * q.x)
        : r + h * Math.abs(1 - 2 * (q.x * q.x + q.z * q.z))
      const grounded = p.y < extent + 0.035
      const wet = p.y < extent + 0.13 && mud(p.x, p.z)
      if (wet !== part.wet) collider.setFriction(wet ? 0.047 : 0.45)
      if (grounded !== part.grounded || wet !== part.wet)
        body.setLinearDamping(grounded ? (wet ? 0.34 : 1.65) : 0.08)
      part.wet = wet
      part.grounded = grounded
    }
    const { pelvis, chest } = this.parts
    this.landed ||= chest.grounded || pelvis.grounded
    const contact =
      chest.grounded && chest.wet
        ? chest
        : pelvis.grounded && pelvis.wet
          ? pelvis
          : null
    this.skim = contact
  }
  sync() {
    this.age += dt
    if (this.support > 0 && !--this.support) {
      const hip = this.parts.pelvis.body,
        v = hip.linvel()
      hip.setBodyType(R.RigidBodyType.Dynamic, true)
      hip.setLinvel(v, true)
    }
    for (const p of this.list) {
      p.oldP.copy(p.p)
      p.oldQ.copy(p.q)
      p.p.copy(p.body.translation())
      p.q.copy(p.body.rotation())
    }
    this.velocity.copy(this.parts.pelvis.body.linvel())
    this.surface()
  }
  free() {
    for (const { body } of this.list) {
      this.arena.owners.delete(body.collider(0).handle)
      this.arena.world.removeRigidBody(body)
    }
    this.controller.setCollisionGroups(groups(human))
    this.arena.dolls.delete(this)
  }
}
