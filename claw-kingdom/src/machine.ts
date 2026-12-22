import R from "@dimforge/rapier3d-compat";
import { Vector3 as V, Quaternion, MathUtils } from "three";
import type { Prize } from "./prizes";
export const dt = 1 / 90;
export const chute = new V(-1.035, 1.89, 0.635);
export const home = new V(0, 1.89, 0.12);
const up = new V(0, 1, 0);
const v = (p: R.Vector) => new V(p.x, p.y, p.z);
const rot = (p: R.Rotation) => new Quaternion(p.x, p.y, p.z, p.w);
const clamp = MathUtils.clamp;
export type State =
  | "READY"
  | "POSITIONING"
  | "DESCENDING"
  | "CONTACT"
  | "CLOSING"
  | "GRIPPING"
  | "LIFTING"
  | "TRANSPORTING"
  | "RELEASING"
  | "RETURNING"
  | "COMPLETE"
  | "RECOVERING";
export type Toy = {
  body: R.RigidBody;
  spec: Prize;
  spawn: V;
  rotation: Quaternion;
};
type Grip = {
  toy: Toy;
  local: V;
  offset: V;
  force: number;
  limit: number;
  fingers: number;
};
export class Machine {
  world = new R.World({ x: 0, y: -9.81, z: 0 });
  state: State = "READY";
  clock = 0;
  claw = home.clone();
  from = home.clone();
  previous = home.clone();
  toys: Toy[] = [];
  grips: Grip[] = [];
  awards: string[] = [];
  recovered = 0;
  touched = false;
  touchedStack = false;
  lifted = false;
  private turnTarget = 0;
  private angle = 0;
  private twist = 0;
  private emptyReturn = false;
  private liftStart = new Map<Toy, number>();
  close = [0, 0, 0];
  // The pad sleeves retract while parked to clear the top layer.
  private give = [0, 0, 0];
  private parked = 0;
  nudgeTravel = 0;
  moved = false;
  private neutral = false;
  private contactHeight = 0;
  private startPositions = new Map<Toy, V>();
  links = Array.from({ length: 9 }, () => {
    const body = this.world.createRigidBody(
      R.RigidBodyDesc.kinematicPositionBased(),
    );
    const col = this.world.createCollider(
      R.ColliderDesc.capsule(0.1, 0.029)
        .setFriction(0.48)
        .setCollisionGroups(0x00020001),
      body,
    );
    return { body, col, a: new V(), b: new V() };
  });
  hub = this.world.createRigidBody(
    R.RigidBodyDesc.kinematicPositionBased().setTranslation(...home.toArray()),
  );
  private bed: R.Collider[];
  readonly rearHeight: number;
  constructor(rearHeight = 0.2) {
    this.rearHeight = rearHeight;
    const w = this.world;
    w.timestep = dt;
    w.numSolverIterations = 7;
    w.createCollider(
      R.ColliderDesc.ball(0.106)
        .setTranslation(0, 0.055, 0)
        .setCollisionGroups(0x00020001),
      this.hub,
    );
    const block = (
      x: number,
      y: number,
      z: number,
      width: number,
      height: number,
      depth: number,
    ) =>
      w.createCollider(
        R.ColliderDesc.cuboid(width / 2, height / 2, depth / 2)
          .setTranslation(x, y, z)
          .setFriction(0.75)
          .setCollisionGroups(0x00040001),
      );
    this.bed = [
      block(0, rearHeight / 2, -0.774, 3, rearHeight, 0.672),
      block(0, 0.059, -0.144, 3, 0.118, 0.588),
      block(0.465, -0.07, 0, 2.07, 0.14, 2.22),
      block(-1.035, -0.07, -0.475, 0.93, 0.14, 1.27),
      block(-1.035, 0.003, 0.16, 0.93, 0.304, 0.035),
      block(-0.57, 0.003, 0.635, 0.035, 0.304, 0.95),
    ];
    for (const s of [-1, 1]) {
      block(s * 1.55, 0.95, 0, 0.1, 3.3, 2.5);
      block(0, 0.95, s * 1.16, 3, 3.3, 0.1);
    }
    block(0, 2.47, 0, 3, 0.1, 2.22);
    this.pose(true);
  }
  add(
    spec: Prize,
    x: number,
    z: number,
    y = 0.4,
    angle: number | Quaternion = 0,
  ) {
    const rotation =
      typeof angle === "number"
        ? new Quaternion().setFromAxisAngle(up, angle)
        : angle;
    const body = this.world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(x, y, z)
        .setRotation(rotation)
        .setCcdEnabled(true)
        .setAngularDamping(2.8)
        .setLinearDamping(0.32),
    );
    for (const [a, b, c, r] of spec.balls)
      this.world.createCollider(
        R.ColliderDesc.ball(r)
          .setTranslation(a, b, c)
          .setCollisionGroups(0x00010007)
          .setDensity(0)
          .setFriction(spec.friction)
          .setRestitution(spec.bounce),
        body,
      );
    const i = 0.039 * spec.mass;
    body.setAdditionalMassProperties(
      spec.mass,
      new V(0, spec.com, 0),
      new V(i, i, i),
      new Quaternion(),
      true,
    );
    // Leave the sleeves fully extended over a low bed. Only retract for
    // stock reaching the parked tips (including 18 mm of clearance).
    if (
      this.ready &&
      !this.parked &&
      spec.balls.some(
        ([bx, by, bz, r]) =>
          y + new V(bx, by, bz).applyQuaternion(rotation).y + r >
          home.y - 0.623 - 0.029 - 0.018,
      )
    ) {
      this.parked = 0.06;
      this.give.fill(this.parked);
    }
    const toy = { body, spec, spawn: new V(x, y, z), rotation };
    this.toys.push(toy);
    return toy;
  }
  // A refill is an idle-only operation. Clear handles and the last delivery
  // together so an old observation cannot count against the next pile.
  clearBed() {
    if (!this.ready || this.turning) return false;
    for (const toy of this.toys) this.world.removeRigidBody(toy.body);
    this.toys.length = this.awards.length = this.grips.length = 0;
    this.startPositions.clear();
    this.liftStart.clear();
    this.claw.copy(home);
    this.previous.copy(home);
    this.parked = this.turnTarget = this.angle = this.twist = 0;
    this.close.fill(0);
    this.give.fill(0);
    this.change("READY");
    this.pose(true);
    return true;
  }
  get ready() {
    return this.state === "READY" || this.state === "POSITIONING";
  }
  aim(x: number, z: number) {
    if (!this.ready) return;
    this.claw.x = clamp(x, -1.035, 1.035);
    this.claw.z = clamp(z, -0.64, 0.64);
    this.state = "POSITIONING";
  }
  private change(state: State) {
    if (state === "CONTACT") this.contactHeight = this.claw.y;
    this.state = state;
    this.clock = 0;
    this.from.copy(this.claw);
  }
  get turning() {
    return this.angle < this.turnTarget;
  }
  // Three fingers repeat every 120 degrees. Four settings let a player
  // route a finger through a gap without changing the grip force.
  turn() {
    if (!this.ready || this.turning) return false;
    this.turnTarget += Math.PI / 6;
    this.state = "POSITIONING";
    return true;
  }
  drop() {
    if (!this.ready) return false;
    this.emptyReturn = false;
    this.nudgeTravel = 0;
    this.moved = this.neutral = false;
    this.startPositions.clear();
    for (const t of this.toys) this.startPositions.set(t, v(t.body.worldCom()));
    this.awards = [];
    this.touched = this.lifted = this.touchedStack = false;
    this.liftStart.clear();
    this.change("DESCENDING");
    return true;
  }
  private pose(init = false) {
    this.hub.setNextKinematicTranslation(this.claw);
    this.close.forEach((t, f) => {
      const a = (f * 2 * Math.PI) / 3 + Math.PI / 6 + this.angle + this.twist;
      const at = (r: number, h: number) =>
        new V(Math.cos(a) * r, -h, Math.sin(a) * r).add(this.claw);
      const points = [
        at(0.113, 0),
        at(0.416 - 0.158 * t, 0.222 + 0.095 * t),
        at(0.428 - 0.262 * t, 0.53 + 0.03 * t - this.give[f] * 0.65),
        at(0.332 - 0.302 * t, 0.623 - 0.028 * t - this.give[f]),
      ];
      for (let i = 0; i < 3; i++) {
        const link = this.links[f * 3 + i],
          { body, col } = link;
        link.a.copy(points[i]);
        link.b.copy(points[i + 1]);
        const dir = link.b.clone().sub(link.a);
        const p = link.a.clone().lerp(link.b, 0.5),
          q = new Quaternion().setFromUnitVectors(up, dir.clone().normalize());
        // Reset the fully extended pad to its exact original geometry.
        // The looser in-motion tolerance can leave a residual length error.
        const tolerance = t === 0 && this.give[f] === 0 ? 1e-7 : 0.0002;
        if (Math.abs(col.halfHeight() - dir.length() / 2) > tolerance)
          col.setHalfHeight(dir.length() / 2);
        if (init) {
          body.setTranslation(p, true);
          body.setRotation(q, true);
        }
        body.setNextKinematicTranslation(p);
        body.setNextKinematicRotation(q);
      }
    });
  }
  contacts(t: Toy, gap = 0.006, stop?: () => void) {
    const points = new Map<number, V>();
    for (let j = 0; j < t.body.numColliders(); j++)
      for (let i = 0; i < 9; i++) {
        const hit = this.links[i].col.contactCollider(t.body.collider(j), gap);
        if (hit) {
          points.set(Math.floor(i / 3), v(hit.point2));
          // One obstructed pad can compress the fleece, but the cable
          // must stop feeding before the link buries itself in the toy.
          if (hit.distance < -0.018) stop?.();
        }
      }
    return points;
  }
  private capture() {
    for (const toy of this.toys) {
      const pts = this.contacts(toy);
      if (pts.size < 2) continue;
      const centre = new V();
      for (const p of pts.values()) centre.add(p);
      centre.divideScalar(pts.size);
      const local = centre
        .clone()
        .sub(v(toy.body.translation()))
        .applyQuaternion(rot(toy.body.rotation()).invert());
      let spread = 0;
      // Only opposing pad pressure can sustain static friction. When the
      // contacts bunch up on one side, their lateral forces no longer cancel.
      const com = v(toy.body.worldCom());
      const lateral = new V();
      for (const p of pts.values()) {
        spread += p.distanceTo(centre);
        const direction = p.clone().sub(com);
        direction.y = 0;
        lateral.add(direction.normalize());
      }
      const opposition = clamp(1 - lateral.length() / pts.size, 0, 1);
      // A load hanging off the cable axis uses some of the motor torque
      // to resist tipping. Use the measured mass centre at closure and
      // the 113 mm hinge radius. This does not alter the contact test.
      const eccentricity = Math.hypot(com.x - this.claw.x, com.z - this.claw.z);
      const limit =
        (((2.35 * spread) / 0.22) *
          toy.spec.grip *
          toy.spec.friction *
          opposition) /
        Math.hypot(1, eccentricity / 0.113);
      this.grips.push({
        toy,
        local,
        offset: centre.sub(this.claw),
        force: 0,
        limit,
        fingers: pts.size,
      });
    }
  }
  // Model back-driving a finite-torque motor. A rigid kinematic cage by itself
  // would carry arbitrary loads even when the fleece spring has slipped.
  private yieldUnderLoad() {
    let lever = 0;
    const load = [0, 0, 0];
    this.links.forEach(({ col }, i) => {
      this.world.contactPairsWith(col, (other) => {
        this.world.contactPair(col, other, (manifold) => {
          for (let j = 0; j < manifold.numContacts(); j++) {
            load[Math.floor(i / 3)] += manifold.contactImpulse(j) / dt;
            // A trapped outside pad may have no opening travel left. A deep
            // contact can twist the suspended wrist in the direction of
            // its reaction, even when there is no spring-supported grip.
            if (manifold.contactDist(j) < -0.055) {
              const hit = col.contactCollider(other, 0);
              if (hit) {
                const p = hit.point1,
                  n = hit.normal1;
                lever += (p.z - this.claw.z) * n.x - (p.x - this.claw.x) * n.z;
              }
            }
          }
        });
      });
    });
    // Limit deflection to 15 degrees and unwind on the way home.
    this.twist = clamp(
      this.twist + dt * clamp(6 * lever, -1.5, 1.5),
      -0.26,
      0.26,
    );
    this.close = this.close.map((q, i) =>
      Math.max(0, q - dt * clamp((load[i] - 2.6) * 0.52, 0, 3)),
    );
  }
  private support() {
    const vel = this.claw.clone().sub(this.previous).divideScalar(dt);
    this.grips = this.grips.filter((g) => {
      const b = g.toy.body,
        p = g.local
          .clone()
          .applyQuaternion(rot(b.rotation()))
          .add(v(b.translation()));
      const d = this.claw.clone().add(g.offset).sub(p);
      if (d.length() > 0.103 || this.contacts(g.toy, 0.035).size < 2)
        return false;
      const force = d
        .multiplyScalar(130)
        .addScaledVector(vel.sub(v(b.velocityAtPoint(p))), 7);
      g.force = Math.min(force.length(), g.limit);
      b.applyImpulseAtPoint(
        force.clampLength(0, g.limit).multiplyScalar(dt),
        p,
        true,
      );
      return true;
    });
  }
  // A prize can be held by the metal alone. Only bypass the chute if
  // the entire claw is clear at the top of the lift, including its tips.
  private clearAtHeight() {
    if (this.grips.length) return false;
    for (const { body } of this.toys) {
      for (let j = 0; j < body.numColliders(); j++) {
        const c = body.collider(j),
          p = c.translation();
        if (
          p.y + c.radius() >= this.claw.y - 0.68 &&
          Math.hypot(p.x - this.claw.x, p.z - this.claw.z) <= 0.46 + c.radius()
        )
          return false;
      }
    }
    return true;
  }
  // A short, slow carriage movement lets the pads push a toy. Keep the
  // travel budget even on a reversal. No impulse is applied to a prize.
  private nudge(x: number, z: number) {
    const power = Math.hypot(x, z);
    const d = Math.min(0.15 - this.nudgeTravel, dt * 0.24 * Math.min(1, power));
    const tx = clamp(this.claw.x + (d * x) / power, -1.035, 1.035);
    const tz = clamp(this.claw.z + (d * z) / power, -0.64, 0.64);
    this.nudgeTravel += Math.hypot(tx - this.claw.x, tz - this.claw.z);
    this.claw.set(tx, this.claw.y, tz);
  }
  step(pushX = 0, pushZ = 0) {
    this.clock += dt;
    this.previous.copy(this.claw);
    if (this.turning) {
      this.angle = Math.min(this.turnTarget, this.angle + dt * 2.5);
      if (this.angle >= 2 * Math.PI) {
        this.angle -= 2 * Math.PI;
        this.turnTarget -= 2 * Math.PI;
      }
    }
    const move = (to: V, duration: number) => {
      const t = Math.min(1, this.clock / duration);
      this.claw.lerpVectors(this.from, to, t * t * (3 - 2 * t));
      return t === 1;
    };
    const blocked = new Set<number>();
    let obstructed = false;
    let crosswise = false;
    const pushing = this.state === "CONTACT" || this.state === "CLOSING";
    if ((this.state === "DESCENDING" || pushing) && !pushX && !pushZ)
      this.neutral = true;
    if (pushing || this.state === "DESCENDING") {
      for (const t of this.toys) {
        for (const k of this.contacts(t, 0.002, () => {
          obstructed = true;
        }).keys()) {
          blocked.add(k);
          if (t.body.worldCom().y > 0.6) this.touchedStack = true;
          const q = t.body.rotation();
          // The local Y axis has tipped over 60 degrees from vertical.
          // A crosswise body can brace one pad above the others.
          crosswise ||= Math.abs(1 - 2 * (q.x * q.x + q.z * q.z)) < 0.5;
        }
        if (this.state === "DESCENDING" || pushX || pushZ)
          for (let i = 0; i < t.body.numColliders(); i++) {
            if (this.hub.collider(0).contactCollider(t.body.collider(i), 0.009))
              obstructed = true;
          }
      }
    }
    if (blocked.size || obstructed) this.touched = true;
    if (
      pushing &&
      this.touched &&
      this.neutral &&
      Math.hypot(pushX, pushZ) >= 0.08 &&
      this.nudgeTravel < 0.15
    ) {
      if (!obstructed) this.nudge(pushX, pushZ);
      else {
        // A loaded pad brakes the carriage. Ease the cable up a few cm
        // before trying to sweep again, instead of pushing through a stack.
        const room = Math.min(home.y, this.contactHeight + 0.055) - this.claw.y;
        if (room > 0) this.claw.y += Math.min(room, dt * 0.19);
      }
    }
    switch (this.state) {
      case "DESCENDING":
        if (this.turning) break;
        if (
          this.claw.y <= 0.663 ||
          this.links.some(
            ({ col }, i) =>
              i % 3 === 2 &&
              this.bed.some((tile) => col.contactCollider(tile, 0.008)),
          ) ||
          obstructed ||
          blocked.size >= 2
        )
          this.change("CONTACT");
        else {
          // The one loaded sleeve can shorten with the cable. The other
          // two pads keep descending. Normal compression brakes still apply.
          if (crosswise && blocked.size === 1) {
            for (const f of blocked)
              if (this.give[f] < 0.112) this.give[f] += dt * 0.65;
          }
          if (this.claw.y > 1.67 && !blocked.size)
            this.give = this.give.map((g) => Math.max(0, g - dt * 0.28));
          this.claw.y -= dt * 0.65;
        }
        break;
      case "CONTACT":
        if (this.clock > 0.14) this.change("CLOSING");
        break;
      case "CLOSING":
        this.close = this.close.map((t, i) =>
          blocked.has(i) ? t : Math.min(1, t + dt * 1.42),
        );
        if (this.clock > 0.8) {
          this.capture();
          for (const toy of this.toys)
            this.liftStart.set(toy, toy.body.translation().y);
          this.change("GRIPPING");
        }
        break;
      case "GRIPPING":
        if (this.clock > 0.18) this.change("LIFTING");
        break;
      case "LIFTING":
        if (move(new V(this.from.x, home.y, this.from.z), 1.65)) {
          this.emptyReturn = this.clearAtHeight();
          this.change(this.emptyReturn ? "RETURNING" : "TRANSPORTING");
        }
        break;
      case "TRANSPORTING":
        if (move(chute, 1 + this.from.distanceTo(chute) * 0.61)) {
          this.grips = [];
          this.change("RELEASING");
        }
        break;
      case "RELEASING":
        this.close = this.close.map((t) => Math.max(0, t - dt * 2.3));
        if (this.clock > 1.1) this.change("RETURNING");
        break;
      case "RETURNING":
        if (this.emptyReturn)
          this.close = this.close.map((t) => Math.max(0, t - dt * 2.3));
        if (
          move(
            home,
            this.emptyReturn ? 0.5 + 0.5 * this.from.distanceTo(home) : 1.24,
          )
        )
          this.change("COMPLETE");
        break;
      case "COMPLETE":
        if (this.clock > 0.4) this.change("READY");
        break;
      case "RECOVERING":
        this.grips = [];
        this.close.fill(0);
        if (move(home, 1.6)) this.change("COMPLETE");
        break;
    }
    if (this.state === "LIFTING" || this.state === "TRANSPORTING")
      this.yieldUnderLoad();
    else if (this.state === "RETURNING" || this.state === "RECOVERING")
      this.twist -= clamp(this.twist, -dt, dt);
    if (!this.ready && this.clock > 4) {
      this.recovered++;
      this.change("RECOVERING");
    }
    if (this.state === "LIFTING" || this.state === "RELEASING")
      this.give = this.give.map((x) => Math.max(0, x - dt * 0.23));
    if (this.state === "RETURNING" || this.state === "RECOVERING") {
      this.give = this.give.map(
        (g) => g + clamp(this.parked - g, -dt * 0.3, dt * 0.3),
      );
      if (!this.moved)
        this.moved = this.toys.some((t) => {
          const from = this.startPositions.get(t),
            now = t.body.worldCom();
          return from && Math.hypot(now.x - from.x, now.z - from.z) >= 0.085;
        });
    }
    this.pose();
    if (this.grips.length) this.support();
    this.world.step();
    for (const toy of [...this.toys]) {
      const b = toy.body,
        p = b.translation();
      // Feedback only. Count an observable rise, including a purely
      // mechanical lift with no spring support.
      if (
        this.state === "LIFTING" &&
        p.y - (this.liftStart.get(toy) ?? p.y) > 0.18
      )
        this.lifted = true;
      if (
        p.y < -0.27 &&
        p.x < -0.57 &&
        p.z > 0.16 &&
        p.x >= -1.5 &&
        p.z <= 1.11
      ) {
        this.awards.push(toy.spec.id);
        this.grips = this.grips.filter((g) => g.toy !== toy);
        this.toys.splice(this.toys.indexOf(toy), 1);
        this.world.removeRigidBody(b);
      } else if (
        !Number.isFinite(p.x + p.y + p.z + b.rotation().w) ||
        p.y < -0.55 ||
        p.y > 2.55 ||
        (Math.abs(p.x) > 1.52 && Math.abs(b.worldCom().x) > 1.52) ||
        (Math.abs(p.z) > 1.13 && Math.abs(b.worldCom().z) > 1.13)
      ) {
        // A rolling plush has its origin at its feet. Only recover a
        // lateral escape when its mass centre has also crossed the wall.
        this.recovered++;
        b.setTranslation(toy.spawn, true);
        b.setRotation(toy.rotation, true);
        b.setLinvel(new V(), true);
        b.setAngvel(new V(), true);
        this.change("RECOVERING");
      } else if (!b.isSleeping()) {
        const speed = v(b.linvel());
        if (speed.length() > 5) b.setLinvel(speed.setLength(5), true);
      }
    }
  }
}
