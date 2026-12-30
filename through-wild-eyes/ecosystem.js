// Daily movements are game scenarios. Only the paths and terrain come from V2.
// One choice per group per simulated minute, independent of render rate, camera
// or quality. Re-entering a saved minute produces the same activity.
function visitorLoop(points, speed, offset) {
  const legs = [];
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1];
    const dx = points[i][0] - x,
      dz = points[i][1] - z;
    const distance = Math.hypot(dx, dz);
    if (!distance) continue;
    legs.push({ start: length, x, z, dx: dx / distance, dz: dz / distance });
    length += distance;
  }
  return (minute) => {
    const step = minute * 0.5 * speed + offset;
    const s = ((step % length) + length) % length;
    let i = legs.length - 1;
    while (i && s < legs[i].start) i--;
    const l = legs[i];
    return {
      x: l.x + (s - l.start) * l.dx,
      z: l.z + (s - l.start) * l.dz,
      yaw: Math.atan2(l.dx, l.dz),
      step,
      speed,
    };
  };
}

// Short, repeatable gusts. The start shifts each day. Resting flocks prefer
// the lee of the same grove, leaving ordinary crops available elsewhere.
function windWindow(minutes) {
  const day = Math.floor(minutes / 1440);
  const local = ((minutes + day * 37) % 180 + 180) % 180;
  return local >= 115 && local < 128;
}

function dailyActivity(roads, perches, sites, profiles) {
  // The two pedestrian circuits are identified by their closing nodes, not
  // road indices. A future map without either circuit can still run the game.
  const loops = [];
  for (const [x, z, speed, offset] of [
    [248.5, 233.1, 1.42, -17],
    [404.6, 279.4, 2.9, 48],
  ]) {
    const road = roads.find(
      ([p, w]) =>
        w <= 4 &&
        p.length > 2 &&
        p[0][0] === x &&
        p[0][1] === z &&
        p[p.length - 1][0] === x &&
        p[p.length - 1][1] === z,
    );
    if (road) loops.push(visitorLoop(road[0], speed, offset));
  }
  const bridge = roads.find(([p]) => p[0][0] === 234.3 && p[0][1] === 71)?.[0];
  const crossing = bridge && visitorLoop([...bridge,...bridge.slice(0,-1).reverse()],1.65,0);
  const zones = [
    [0, 3, 16, 19, 10, 21, 14],
    [2, 8, 5],
    [1, 22, 13, 11, 12, 20],
    [4, 18, 17, 6, 7, 9],
  ].map((ids) => ids.map((id) => sites.find((s) => s.id === id)));
  function visitors(minutes, river, freeLight) {
    const local = minutes % 1440;
    if (freeLight ? freeLight === "night" : local < 360 || local >= 1140) return [];
    const people = loops.map((loop) => loop(minutes - 420));
    if (river && crossing && (freeLight || local % 180 < 78)) {
      // In Free Roam walk continuously from the 06:00 opening, so the
      // first crossing is already near both river starts at 07:00.
      const walker = crossing(freeLight ? minutes - 360 : local % 180);
      people.push({...walker, bridge:true});
    }
    return people;
  }
  function sample(world) {
    const people = visitors(world.minutes);
    const day = world.light === "day";
    const heat = day && world.hour >= 10 && world.hour < 15;
    const gust = windWindow(world.minutes);
    const wind = !day && (world.hour >= 20 || world.hour < 2);
    // The save clock supplies the seed. Each 90 minute window shifts the
    // starting tree. Local disturbances and depletion can override it.
    const seed = Math.floor((world.minutes - (day ? 420 : 1080)) / 90);
    const groups = zones.slice(day ? 0 : 2, day ? 2 : 4).map((zone, i) => {
      const start = (((seed * 5 + i) % zone.length) + zone.length) % zone.length;
      let target = null,
        best = Infinity,
        disturbed = null;
      for (let j = 0; j < zone.length; j++) {
        const site = zone[(j + start) % zone.length];
        if (!world.available(site, day ? profiles.cockatoo : profiles.fox)) continue;
        const p = perches[site.id].pos;
        const busy = people.some((v) => Math.hypot(v.x - p.x, v.z - p.z) < (v.speed > 2 ? 13 : 9));
        if (busy && !j) disturbed = site;
        const prefer = (heat && site.kind !== "berries") || (wind && site.kind !== "fruit");
        const score = j + (gust && j !== zone.length - 1 ? 12 : 0) + (busy ? 20 : 0) + (prefer ? 10 : 0);
        if (score < best) {
          best = score;
          target = site;
        }
      }
      return { target, disturbed };
    });
    return { groups, day, seed, heat, wind, gust };
  }
  return { visitors, sample };
}

// One instanced draw for nearby visitors, including sun caps and swinging
// arms. Travel distance drives each stride, so slowing the clock keeps contact.
function pathUsers(park) {
  const T = THREE,
    shape = new T.SphereGeometry(1, 8, 6),
    batch = new T.InstancedMesh(shape, new T.MeshLambertMaterial(), 80);
  // Round the ends of longer sections but keep sleeves and trousers full
  // through the joints. Reuse this one small buffer for both walkers.
  const pos = shape.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    pos.setY(i, Math.sign(y) * Math.pow(Math.abs(y) < 1e-6 ? 0 : Math.abs(y), 0.62));
  }
  shape.computeVertexNormals();
  batch.name = "Path visitors";
  // Three r128 sizes its first colour allocation from the current draw
  // count, which can be zero after a night start or a hidden group.
  batch.instanceColor = new T.InstancedBufferAttribute(new Float32Array(batch.instanceMatrix.count * 3), 3);
  batch.frustumCulled = false;
  batch.visible = false;
  park.scene.add(batch);
  const transform = new T.Object3D(),
    color = new T.Color(),
    up = new T.Vector3(0, 1, 0),
    axis = new T.Vector3();
  let count;
  function limb(a, b, r, tint, depth = r) {
    axis.subVectors(b, a);
    transform.position.copy(a).lerp(b, 0.5);
    transform.scale.set(r, axis.length() * 0.55, depth);
    transform.quaternion.setFromUnitVectors(up, axis.normalize());
    transform.updateMatrix();
    batch.setMatrixAt(count, transform.matrix);
    batch.setColorAt(count++, color.setHex(tint).convertSRGBToLinear());
  }
  // Each limb is copied straight into the instance buffer. Reuse points
  // across people and frames instead of allocating per joint.
  const points = [], end = new T.Vector3();
  function draw({ x, z, yaw, step, speed, bridge }) {
    let cursor = 0;
    const running = speed > 2,
      y = bridge ? Math.max(park.H(x,z),park.obstacle(x,z) - 1.26) : park.H(x, z),
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    const phase = (step * Math.PI) / (running ? 1.07 : 0.72);
    const hip = 0.91 - 0.04 * Math.cos(phase * 2);
    const hair = 0x432b21,
      skin = running ? 0x975e45 : 0xc98462,
      top = running ? 0xc85239 : 0x236574,
      pants = 0x2e3747;
    const lean = running ? 0.14 : 0.04;
    const point = (a, h, f = 0) => {
      if (cursor === points.length) points.push(new T.Vector3());
      return points[cursor++].set(x + c * a + s * f, y + h, z + c * f - s * a);
    };
    limb(point(0, hip - 0.105), point(0, hip + 0.06), 0.166, pants, 0.152);
    limb(point(0, hip - 0.056), point(0, hip + 0.47, lean), 0.195, top, 0.153);
    limb(point(0, hip + 0.3, lean), point(0, hip + 0.476, lean), 0.226, top, 0.14);
    limb(point(0, hip + 0.41, lean), point(0, hip + 0.565, lean), 0.069, skin);
    limb(point(0, hip + 0.586, lean + 0.133), point(0, hip + 0.629, lean + 0.135), 0.02, skin);
    limb(point(0, hip + 0.44, lean), point(0, hip + 0.74, lean + 0.035), 0.105, skin, 0.114);
    limb(point(0, hip + 0.62, lean), point(0, hip + 0.79, lean), 0.12, hair, 0.124);
    limb(
      point(0, hip + 0.68, lean + 0.11),
      point(0, hip + 0.72, lean + 0.11),
      0.118,
      0xe9d6ad,
      0.116,
    );
    limb(point(0, hip + 0.67, lean), point(0, hip + 0.8, lean), 0.126, 0xe9d6ad, 0.136);
    for (const side of [-1, 1]) {
      const eye = point(side * 0.041, hip + 0.636, lean + 0.132);
      limb(eye, end.copy(eye).addScaledVector(up, 0.016), 0.011, hair);
      const stride = side * Math.cos(phase),
        lift = Math.max(0, side * Math.sin(phase));
      const toe = (running ? 0.45 : 0.36) * stride;
      const sole = 0.064 + (running ? 0.31 : 0.13) * lift;
      const knee = point(side * 0.103, (hip + sole) / 2, toe * 0.5 + 0.08 + lift * 0.16);
      const ankle = point(side * 0.103, sole, toe);
      limb(point(side * 0.095, hip + 0.025), knee, 0.093, pants);
      limb(knee, ankle, 0.066, running ? skin : pants);
      limb(
        point(side * 0.103, sole - 0.01, toe - 0.07),
        point(side * 0.103, sole - 0.01, toe + 0.18),
        0.059,
        0xefece4,
      );
      const elbow = point(side * 0.218, hip + 0.139, lean - 0.1 - stride * 0.15);
      const shoulder = point(side * 0.175, hip + 0.42, lean);
      limb(shoulder, elbow, 0.055, skin);
      limb(shoulder, end.copy(shoulder).lerp(elbow, 0.68), 0.083, top);
      const wrist = point(
        side * 0.22,
        hip + (running ? 0.16 : -0.12),
        lean + (running ? 0.21 : 0.035) - stride * 0.29,
      );
      limb(elbow, wrist, 0.046, skin);
      limb(wrist, end.copy(wrist).addScaledVector(up, -0.075), 0.039, skin);
    }
  }
  return (people, eye, range) => {
    count = 0;
    for (const v of people) if (Math.hypot(eye.x - v.x, eye.z - v.z) < range) draw(v);
    batch.count = count;
    batch.visible = count > 0;
    if (count) batch.instanceMatrix.needsUpdate = batch.instanceColor.needsUpdate = true;
  };
}

// Transfer between feeding trees, then circle just above the branch. Only
// bind the nearest group. Sleep and zone changes discard the old approach.
function localFliers(park) {
  const T = THREE,
    birds = [],
    centre = new T.Vector3(),
    goal = new T.Vector3(),
    delta = new T.Vector3();
  let fox,
    zone,
    daytime,
    poseAge = 0,
    drive = 0;
  function hide() {
    for (const bird of birds) bird.visible = false;
    if (fox) fox.root.visible = false;
    drive = poseAge = 0;
    zone = null;
  }
  function fly(state, eye, minutes, dt, range) {
    let nearest = null,
      distance = range;
    for (const [index, group] of state.groups.entries()) {
      if (!group.target) continue;
      // A distant destination should not make the group vanish mid-departure.
      const d = Math.min(
        eye.distanceTo(park.perches[group.target.id].pos),
        index === zone && daytime === state.day ? eye.distanceTo(centre) : Infinity,
      );
      if (d < distance) {
        distance = d;
        nearest = index;
      }
    }
    if (nearest === null) {
      hide();
      return;
    }
    const { day } = state;
    const group = state.groups[nearest];
    const tree = park.perches[group.target.id].pos;
    const reset = daytime !== day || nearest !== zone;
    if (reset) {
      hide();
      zone = nearest;
      daytime = day;
      centre.copy(tree);
      if (day && !birds.length) {
        const leader = flockBird(park);
        leader.name = "Foraging cockatoo";
        birds.push(leader);
        if (park.quality > 0) birds.push(leader.clone());
        park.scene.add(...birds);
      }
      if (!day && !fox) {
        fox = flyingFox(park.scene);
        fox.root.name = "Foraging flying fox";
      }
    }
    delta.subVectors(tree, centre);
    const gap = delta.length();
    const speed = day ? 8 : 10;
    centre.addScaledVector(delta, Math.min(1, (dt * speed) / Math.max(gap, 1)));
    const time = minutes / 2;
    const agents = day ? birds : [fox.root];
    // Wings are evaluated less often away from the player.
    drive = T.MathUtils.damp(drive, gap > 1 ? 1 : 0, 6, dt);
    poseAge += dt;
    const animate = reset || distance < 24 || poseAge >= 1 / 15;
    for (const [i, animal] of agents.entries()) {
      const phase = time * (day ? 1.22 : 0.96) - i * 0.55;
      // Stagger visits to the food instead of maintaining a constant orbit.
      const visit = gap < 2 ? T.MathUtils.smoothstep(Math.sin(time * 0.6 - i * 1.9), -0.3, 0.86) : 0;
      const radius = (day ? 4.6 + i : 6) * (1 - visit * (state.gust ? 0.72 : 0.57));
      goal.set(
        centre.x + Math.sin(phase) * radius,
        centre.y + 1.65 - visit * 1.06 + i * 0.5 + 0.4 * Math.sin(phase * 2),
        centre.z - Math.cos(phase) * radius,
      );
      goal.y = Math.max(
        goal.y,
        park.H(goal.x, goal.z) + 2,
        park.obstacle(goal.x, goal.z) + 1,
        -0.4 + 2,
      );
      if (reset) {
        animal.position.copy(goal);
        animal.rotation.set(0, -phase - Math.PI / 2, 0, "YXZ");
      }
      animal.visible = true;
      const p = animal.position;
      delta.subVectors(goal, p);
      const heading = Math.atan2(delta.x, -delta.z);
      const turn = Math.atan2(
        Math.sin(heading + animal.rotation.y),
        Math.cos(heading + animal.rotation.y),
      );
      if (delta.lengthSq() > 0.00001) animal.rotation.y -= turn * (1 - Math.exp(-dt * 7));
      animal.rotation.z = T.MathUtils.clamp(-turn * 0.86, -0.6, 0.6);
      animal.rotation.x = T.MathUtils.clamp(delta.y * 0.24, -0.32, 0.32);
      p.lerp(goal, 1 - Math.exp(-dt * 6));
      if (!animate) continue;
      const effort = Math.max(
        drive,
        T.MathUtils.smoothstep(Math.sin(phase * 1.8 + i), -0.42, 0.42),
      );
      if (day) beatFlockBird(animal, time * (17 + i * 0.77) + i, effort);
      else fox.pose(reset ? 1 : poseAge, time, false, effort > 0.5, 0, 0, 0, false);
    }
    if (animate) poseAge = 0;
  }
  return { fly, hide };
}

function createEcosystem(park) {
  const activity = dailyActivity(park.roads, park.perches, forageSites, wildlife);
  const people = pathUsers(park),
    animals = localFliers(park);
  const range = [42, 62, 82, 98][park.quality];
  // Free Roam uses short flights between mapped branches. These are ambient
  // routes, independent of the player's stored time and food supplies.
  const routes = [[0, 3, 16], [2, 7, 15], [1, 14, 22], [13, 11], [5, 6, 8], [21, 10, 20]];
  const roaming = { day: true, gust: false, groups: routes.map(() => ({ target: { id: 0 } })) };
  let state, last, river, nearby = false, visitorAge = 1;
  const lastEye = new THREE.Vector3(Infinity,0,0);
  function hide() {
    people([]);
    animals.hide();
    state = last = null;
    visitorAge = 1;
  }
  function update(world) {
    if (last != null && Math.abs(world.minutes - last) > 1) animals.hide();
    river = world.species.id === "duck";
    state = activity.sample(world);
    last = world.minutes;
  }
  function draw(eye, dt, elapsed, freeLight) {
    const minutes = (freeLight ? 420 : last) + 2 * elapsed;
    visitorAge += dt;
    if (visitorAge >= (nearby ? 1 / 30 : 1 / 15) || lastEye.distanceToSquared(eye) > 4) {
      visitorAge = 0;
      lastEye.copy(eye);
      const visitors = activity.visitors(minutes, river, freeLight);
      nearby = visitors.some(v => Math.hypot(v.x - eye.x, v.z - eye.z) < (v.bridge ? 21 : 13));
      people(visitors, eye, range);
    }
    animals.fly(state, eye, minutes, dt, range);
  }
  function roam(eye, dt, elapsed, light) {
    if (state !== roaming || roaming.light !== light) {
      animals.hide();
      state = roaming;
      roaming.light = light;
      roaming.day = light === "day";
      visitorAge = 1;
    }
    // Only the nearest group is drawn. Stagger their departures.
    for (let i = 0; i < routes.length; i++) {
      const route = routes[i];
      roaming.groups[i].target.id = route[Math.floor((elapsed + i * 3) / 24) % route.length];
    }
    river = true;
    draw(eye, dt, elapsed, light);
  }
  function rich(site) {
    return !!site && state?.groups.some((g) => g.target === site);
  }
  function movedFrom(site) {
    return !!site && state.groups.some((g) => g.disturbed === site && g.target !== site);
  }
  return { update, draw, roam, hide, rich, movedFrom, get nearby() { return !!state && nearby; }, get night() { return state && !state.day; }, get gust() { return !!state?.gust; } };
}

if (typeof module !== "undefined") module.exports = { dailyActivity, visitorLoop, windWindow };
