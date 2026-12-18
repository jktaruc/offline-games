// Two companion birds, sharing five low-detail surfaces. The full player rig
// stays reserved for the camera subject. Local flight direction is -Z.
function makeFlock(park) {
  const T = THREE,
    V = T.Vector3,
    { sin, cos } = Math;
  const mat = new T.MeshLambertMaterial({ vertexColors: true });
  const white = 0xfffdf0,
    gold = 0xffcf27,
    feather = 0xf0efe6,
    dark = 0x31303b;
  const form = new T.SphereGeometry(1, 8, 6);
  function surface(build) {
    const positions = [],
      colors = [],
      indices = [];
    build((tint, x, y, z, w, h, d, rx = 0, ry = 0) => {
      const start = positions.length / 3;
      const c = new T.Color(tint).convertSRGBToLinear();
      const geom = form.clone().scale(w, h, d).rotateX(rx).rotateY(ry).translate(x, y, z);
      positions.push(...geom.attributes.position.array);
      for (let i = 0; i < geom.attributes.position.count; i++) colors.push(c.r, c.g, c.b);
      for (const j of geom.index.array) indices.push(start + j);
    });
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return new T.Mesh(g, mat);
  }
  const template = surface((add) => {
    add(white, 0, 0, 0, 0.071, 0.077, 0.175);
    add(white, 0, 0.025, -0.145, 0.056, 0.061, 0.07);
    add(dark, 0, 0.014, -0.21, 0.028, 0.032, 0.031);
    add(gold, 0, 0.078, -0.108, 0.018, 0.012, 0.068, -0.16);
    for (const s of [-1, 1]) add(dark, s * 0.05, 0.048, -0.168, 0.008, 0.009, 0.009);
    for (let i = -3; i <= 3; i++)
      add(i % 2 ? feather : white, i * 0.015, 0, 0.18, 0.019, 0.01, 0.12, -0.04, i * 0.07);
  });
  const arm = surface((add) => {
    add(white, 0.105, 0, -0.01, 0.145, 0.028, 0.082);
    for (let k = 0; k < 7; k++)
      add(k % 2 ? white : feather, 0.047 + k * 0.025, 0, 0.024, 0.021, 0.012, 0.094, 0, 0.19);
  });
  const hand = surface((add) => {
    add(white, 0.046, 0, 0, 0.094, 0.022, 0.06);
    for (let i = 0; i < 9; i++) {
      const a = 0.22 + i * 0.144;
      add(
        i % 2 ? feather : white,
        0.116 * cos(a),
        -0.004,
        0.116 * sin(a) - 0.056,
        0.139 - 0.006 * i,
        0.009,
        0.018,
        0,
        -a,
      );
    }
  });
  hand.position.set(0.21, 0, -0.018);
  arm.add(hand);
  const left = arm.clone();
  left.scale.x = -1;
  template.add(arm, left);
  const birds = [template, template.clone()];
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
      for (const arm of b.children) {
        arm.rotation.z = arm.scale.x * (0.13 + 0.72 * drive * sin(beat));
        arm.children[0].rotation.z = -0.12 + 0.52 * drive * sin(beat - 0.87);
      }
    }
    active = true;
  };
}
