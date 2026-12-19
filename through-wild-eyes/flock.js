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
