// Flock birds share the primary fan and bill contours with the player.
// Coarser cross-sections, fixed head and tucked feet keep the pair to ten draws.
function flockBird(park) {
  const kit = wildlifeMesh(park.scene);
  const { grid, build, section, T } = kit,
    { sin, cos, PI } = Math;
  const face = {},
    trunk = {},
    wing = {},
    tip = {};
  parrotFace(kit, face, false, true);
  const skull = build(face);
  skull.geometry.translate(0, 0.042, -0.141);
  grid(trunk, 10, 10, 0xf8f6f0, 0, (t, u) => {
    const s = sin(2 * PI * u),
      r = 0.083 * Math.pow(sin(PI * t) + 0.001, 0.57);
    return [
      cos(2 * PI * u) * r,
      r * s,
      0.314 * t - 0.161,
      375 + s * 138,
      324 + t * 266,
      1.05 - 0.28 * t,
    ];
  });
  for (let i = -3; i <= 3; i++)
    grid(trunk, 4, 2, 0xf3ecd5, 0, (t, u) => [
      0.015 * i * t + 0.047 * (u - 0.5) * sin(PI * t),
      -0.02 * t - 0.002 * Math.abs(i) + 0.005 * u,
      0.064 + 0.213 * t - 0.007 * Math.abs(i),
      275 + 200 * t,
      900 + 190 * t,
      0.94,
    ]);
  grid(trunk, 6, 3, 0xf7d238, 0, (t, u) => [
    (u - 0.5) * 0.036 * sin(PI * t),
    0.076 + 0.015 * sin(PI * t) - 0.011 * t,
    -0.161 + 0.099 * t,
    367 + t * 110,
    63 + t * 36,
    1,
  ]);
  const centre = build(trunk);
  // Combine the two static mesh buffers once before cloning.
  const a = centre.geometry,
    b = skull.geometry,
    n = a.attributes.position.count;
  a.setIndex([...a.index.array, ...Array.from(b.index.array, (k) => k + n)]);
  for (const [key, attribute] of Object.entries(a.attributes))
    a.setAttribute(
      key,
      new T.Float32BufferAttribute(
        [...attribute.array, ...b.attributes[key].array],
        attribute.itemSize,
      ),
    );
  b.dispose();
  parrotFan(kit, wing, tip, true);
  const right = build(wing),
    wrist = build(tip);
  right.position.set(0.045, 0.02, -0.055);
  wrist.position.set(0.183, 0.006, -0.016);
  right.add(wrist);
  const left = right.clone();
  left.scale.x = -1;
  left.position.x *= -1;
  centre.add(right, left);
  return centre;
}
function beatFlockBird(b, beat, drive) {
  const { sin, cos } = Math;
  for (const arm of b.children) {
    arm.rotation.y = -arm.scale.x * 0.09 * drive;
    arm.rotation.z = arm.scale.x * (0.13 + 0.72 * drive * sin(beat));
    arm.children[0].rotation.y = -0.09 - 0.17 * drive * (1 - cos(beat));
    arm.children[0].rotation.z = -0.12 + 0.52 * drive * sin(beat - 0.87);
  }
}
function makeFlock(park) {
  const { sin, cos } = Math,
    T = THREE,
    V = T.Vector3;
  const centre = flockBird(park);
  const birds = [centre, centre.clone()];
  const offset = new V(),
    to = new V();
  let active = false,
    time = 0;
  for (const bird of birds) {
    park.scene.add(bird);
    bird.visible = false;
  }
  return function update(dt, pos, yaw, rest, enabled) {
    if (!enabled) {
      if (active) for (const b of birds) b.visible = false;
      active = false;
      return;
    }
    time += dt;
    for (const [i, b] of birds.entries()) {
      const side = i ? 1 : -1,
        phase = time * (1.1 + 0.09 * i) + i * 2.3;
      const ahead = rest ? cos(phase) * 5 : 3.8 + 0.55 * i + 0.33 * sin(phase);
      const wing = rest ? sin(phase) * 5 : side * (1.03 + 0.1 * cos(phase));
      to.set(
        pos.x + sin(yaw) * ahead + cos(yaw) * wing,
        pos.y + (rest ? 1.4 : 0.2) + 0.18 * sin(phase),
        pos.z - cos(yaw) * ahead + sin(yaw) * wing,
      );
      if (!active) {
        b.visible = true;
        b.position.copy(to);
        b.position.y += 2;
        b.position.z -= side * 6;
      }
      offset.subVectors(to, b.position);
      const speed = offset.length();
      const heading = Math.atan2(offset.x, -offset.z);
      const delta = heading + b.rotation.y;
      const turn = Math.atan2(sin(delta), cos(delta));
      b.rotation.order = "YXZ";
      b.rotation.y -= turn * (1 - Math.exp(-dt * 7));
      b.rotation.z = T.MathUtils.clamp(-turn * 0.7, -0.7, 0.7);
      b.rotation.x = T.MathUtils.clamp(offset.y * 0.12, -0.32, 0.32);
      b.position.lerp(to, 1 - Math.exp(-dt * (rest ? 4 : 10)));
      const p = b.position;
      p.y = Math.max(p.y, Math.max(park.H(p.x, p.z), park.obstacle(p.x, p.z), -0.4) + 0.62);
      const beat = time * (17.4 + i * 0.72) + i * 2;
      const drive = T.MathUtils.clamp((speed - 0.6) * 0.63 + 0.48 * sin(phase) + 0.25, 0, 1);
      beatFlockBird(b, beat, drive);
    }
    active = true;
  };
}

// A pair joins from outside the chase view. Their motion uses the flight
// heading, never camera drag, and has no effect on controls or saved progress.
function makeRoamFlock(park, id) {
  const { sin, cos, exp, atan2 } = Math;
  const { clamp, smoothstep, damp } = THREE.MathUtils;
  const fox = id === "fox";
  const birds = [];
  for (let i = 0; i < 2; i++) {
    const rig = fox ? flyingFox(park.scene, false, true) : null;
    const root = fox ? rig.root : i ? birds[0].root.clone() : flockBird(park);
    if (!fox) park.scene.add(root);
    root.name = fox ? "Flying fox companion" : "Cockatoo companion";
    root.scale.setScalar(i ? 0.91 : 0.97);
    root.visible = false;
    birds.push({ root, rig, power: 0, lead: 0, span: 0, course: 0, bank: 0 });
  }
  let age = 0, visit = 0;
  function hide() {
    age = visit = 0;
    for (const bird of birds) {
      bird.root.visible = false;
      if (bird.guest) bird.guest.root.visible = false;
    }
  }
  // Circle in from either side after the player lands. The branch top
  // runs along site.out. Keep both feet fixed there while the head moves.
  function perch(dt, site, profile, facing, sinceCall) {
    const arriving = !visit;
    visit += dt;
    age = 0;
    const { out, pos } = site;
    for (const [i, bird] of birds.entries()) {
      if (!bird.guest) {
        bird.guest = bird.rig || cockatoo(park.scene, false, true);
        bird.guest.root.name = bird.root.name;
        bird.guest.root.scale.copy(bird.root.scale);
      }
      bird.root.visible = false;
      const { root, head, pose } = bird.guest;
      const side = i ? 1 : -1;
      const t = clamp((visit - 0.12 - i * 0.36) / 1.25, 0, 1);
      const away = (1 - t) ** 2;
      const fold = smoothstep(t, 0.64, 1);
      const arc = sin(Math.PI * t) * (1 - t);
      root.position.copy(pos).addScaledVector(out, side * (0.35 + 3.8 * away));
      root.position.x += out.z * arc * 1.25;
      root.position.z -= out.x * arc * 1.25;
      root.position.y += profile.grip * root.scale.y + (fox ? -1 : 1) * (0.98 * away + 0.58 * arc);
      const inward = atan2(side * out.x, side * out.z);
      const angle = atan2(sin(facing - inward), cos(facing - inward));
      root.rotation.set(0, inward + angle * smoothstep(t, 0.42, 0.98), 0);
      const reply = Math.max(0, 1 - Math.abs(sinceCall - (0.71 + i * 0.49)) / 0.39);
      pose(arriving ? 1 : dt, visit + i * 1.63, t >= 0.8, t < 0.71, fold,
        side * 0.32 * arc, (fox ? 0.14 : -0.12) * arc, false, false, reply);
      head.rotation.y += side * fold * (0.13 + 0.29 * reply);
      if (fox) head.rotation.x += 0.24 * reply;
      root.visible = t > 0;
    }
    return visit >= 1.82;
  }
  function fly(dt, pos, heading, roll, pitch, powered, first, landing, sinceCall = Infinity) {
    if (visit) {
      // Unfold at the grip before rejoining the airborne formation.
      age += dt;
      if (age < 0.42) {
        for (const [i, { guest }] of birds.entries()) {
          const t = Math.min(1, age / 0.42);
          guest.pose(dt, visit + age + i, false, true, 0, 0, 0, false);
          guest.root.position.y += (fox ? -1 : 1) * t * dt * 4;
          guest.root.position.x += dt * (sin(heading) + (i ? 1 : -1) * cos(heading)) * 4;
          guest.root.position.z += dt * (-cos(heading) + (i ? 1 : -1) * sin(heading)) * 4;
        }
        return;
      }
      hide();
    }
    const joining = age === 0;
    age += dt;
    // Give the pair more lead in a narrow portrait lens and in first person.
    const width = 1 / park.camera.projectionMatrix.elements[0];
    const spread = 1.25 + 0.5 * smoothstep(width, 0.38, 1.05);
    const lead = Math.max(first ? 2.65 : 1.35, (spread + 0.64) / width - (first ? 0 : 1.32));
    const peel = smoothstep(landing, 0.15, 0.8);
    for (const [i, bird] of birds.entries()) {
      const side = i ? 1 : -1, root = bird.root;
      const phase = age * (fox ? 1.24 : 1.63) + i * 2.9;
      const enter = 1 - smoothstep(age, 0.12 + i * 0.12, (fox ? 1.46 : 1.15) + i * 0.21);
      const reply = Math.max(0, 1 - Math.abs(sinceCall - (0.71 + i * 0.49)) / 0.65);
      const ahead = lead + 0.28 * sin(phase) + i * 0.28 + reply * 0.24;
      const span = spread + 0.13 * cos(phase * 0.73) - 0.22 * reply;
      const turn = atan2(sin(heading - bird.course), cos(heading - bird.course));
      bird.course = joining ? heading : bird.course + turn * (1 - exp(-dt * (i ? 6 : 8)));
      bird.bank = joining ? roll : damp(bird.bank, roll, 6, dt);
      bird.lead = joining ? ahead : damp(bird.lead, ahead, 4, dt);
      bird.span = joining ? span : damp(bird.span, span, 4, dt);
      const wing = side * (bird.span + (enter + peel) * (2.2 + width * 2.5));
      const dx = sin(bird.course), dz = -cos(bird.course);
      const p = root.position;
      p.x = pos.x + dx * bird.lead - dz * wing;
      p.z = pos.z + dz * bird.lead + dx * wing;
      const height = pos.y + 0.18 + 0.23 * sin(phase * 0.9) + bird.lead * (pitch * 0.7 - 0.13)
        + 0.32 * bird.bank * side + 1.2 * peel;
      // Slide around trunks, then anticipate the bridge deck and rooflines.
      for (const tree of park.trees) {
        const x = p.x - tree.x, z = p.z - tree.z;
        if (Math.abs(x) > 2 || Math.abs(z) > 2 || height > tree.y + 10 * tree.scale) continue;
        const radius = (tree.kind === 2 ? 0.79 : 0.55) * tree.scale + 0.44;
        const d = Math.hypot(x, z);
        if (d < radius) {
          p.x = tree.x + radius * (d ? x / d : -dz * side);
          p.z = tree.z + radius * (d ? z / d : dx * side);
        }
      }
      const floor = Math.max(park.H(p.x, p.z), park.obstacle(p.x, p.z), -0.4) + 0.63;
      const target = Math.max(height, floor, park.obstacle(p.x + dx * 3, p.z + dz * 3) + 0.5);
      p.y = joining ? target : Math.max(floor, damp(p.y, target, 8, dt));
      const sweep = side * (peel - enter);
      const yaw = heading + clamp(-bird.bank * bird.lead * 0.13 + sweep * 0.48, -0.75, 0.75);
      const bank = clamp(bird.bank - sweep * 0.42, -0.8, 0.8);
      const climb = clamp(pitch + (target - p.y) * 0.12, -0.45, 0.46);
      const flap = powered || reply > 0.55 || enter > 0 || peel > 0 || target > p.y + 0.38 || sin(phase * 1.41) > 0.83;
      root.visible = true;
      if (fox) {
        root.rotation.set(0, -yaw, 0);
        // Open both membranes before entering view, then offset individual rhythms.
        bird.rig.pose(joining ? 1 + i * 0.14 : dt * (i ? 0.97 : 1.03), age + i, false, flap, 0, bank, climb, false);
      } else {
        root.rotation.set(climb, -yaw, bank, "YXZ");
        bird.power = joining ? 1 : damp(bird.power, flap ? 1 : 0, 8, dt);
        beatFlockBird(root, age * (17.4 + i * 0.72) + i * 2, bird.power);
      }
    }
  }
  return { fly, perch, hide };
}
