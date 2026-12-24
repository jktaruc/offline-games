import R from '@dimforge/rapier3d-compat'
import { Vector3, Quaternion } from 'three'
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
    this.world = new R.World(V(0, -9.81))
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
function anatomy(type) {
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
      V(0, 0.135),
      0.107,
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
  constructor(arena, c, muddy) {
    this.arena = arena
    arena.dolls.add(this)
    this.parts = {}
    c.body.setEnabled(false)
    const mask = 16 << c.index
    const yaw = Q().setFromAxisAngle(up, c.yaw)
    const origin = V(c.x, 0, c.z)
    const tilt = c.state === 'dive' ? 0.69 : c.state === 'grip' ? 0.78 : 0.21
    for (const [name, pivot, offset, r, h, m, parent, min, max] of anatomy(
      c.type,
    )) {
      const prev = this.parts[parent]
      const angle =
        name === 'chest'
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
      const body = arena.world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(p.x, p.y, p.z)
          .setRotation(q)
          .setLinvel(c.vx, 0, c.vz)
          .setAngvel(V(2.6 * Math.cos(c.yaw), 0.23, -2.6 * Math.sin(c.yaw)))
          .setAngularDamping(1.75)
          .setLinearDamping(muddy ? 0.31 : 0.87)
          .setAdditionalSolverIterations(3)
          .setCcdEnabled(true),
      )
      const shape = name.startsWith('foot')
        ? R.ColliderDesc.cuboid(r, 0.05, h)
        : R.ColliderDesc.capsule(h, r)
      const collider = arena.world.createCollider(
        shape
          .setMass(m)
          .setFriction(muddy ? 0.045 : 0.49)
          .setRestitution(0.015)
          .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS)
          .setCollisionGroups(groups(mask, 65535 ^ mask)),
        body,
      )
      arena.owners.set(collider.handle, c)
      const part = {
        body,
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
        part.joint = joint
      }
      this.parts[name] = part
    }
    this.list = Object.values(this.parts)
    // Hold the pelvis to the last running trajectory while the upper body
    // pitches forward on a trip. Release it when the support foot gives way.
    this.support = c.state === 'stumble' ? 9 : 0
    if (this.support)
      this.parts.pelvis.body.setBodyType(
        R.RigidBodyType.KinematicVelocityBased,
        true,
      )
  }
  sync() {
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
  }
  free() {
    for (const { body } of this.list) {
      this.arena.owners.delete(body.collider(0).handle)
      this.arena.world.removeRigidBody(body)
    }
    this.arena.dolls.delete(this)
  }
}
