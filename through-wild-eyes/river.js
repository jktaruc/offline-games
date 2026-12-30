// Use the water plane and interpolated triangles from the same V2 scene.
// The five feeding patches are authored gameplay locations, not surveys.
const riverLevel = -0.4;
const riverBeds = [
  [192, 96, 1.91],
  [252, 105, 1.86],
  [160, 55, 2.18],
  [208, 84, -1.06],
  [284, 136, -1.43],
];

function swimmingChannel(park, margin) {
  const { sin, cos, PI, hypot } = Math;
  function wet(x, z) {
    if (margin(x, z) < 0.5 || park.H(x, z) > riverLevel - 0.13) return false;
    // Leave room for bill, stern and the tip-up pose.
    for (const [dx, dz] of [
      [0.42, 0],
      [-0.42, 0],
      [0, 0.42],
      [0, -0.42],
    ])
      if (park.H(x + dx, z + dz) > riverLevel - 0.06) return false;
    return true;
  }
  function clear(x, z) {
    return wet(x, z) && park.obstacle(x, z) === -Infinity;
  }
  function runway(p, h) {
    // Fan out from the chosen heading. Check the entire water run and
    // clearance past the first wingbeat, especially under the footbridge.
    for (let i = 0; i <= 24; i++) {
      const a = h + ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * PI) / 12;
      let safe = true;
      for (let d = 0; d <= 9; d += 0.45)
        if (!clear(p.x + sin(a) * d, p.z - cos(a) * d)) {
          safe = false;
          break;
        }
      if (safe) return a;
    }
    return null;
  }
  function landing(p, h) {
    const reach = Math.max(9, Math.min(38, 9 + 1.45 * (p.y - riverLevel)));
    let best = Infinity,
      goal;
    function consider(x, z) {
      const dx = x - p.x,
        dz = z - p.z,
        d = hypot(dx, dz);
      const score = Math.abs(d - reach) + 0.75 * (d - dx * sin(h) + dz * cos(h));
      if (score >= best || !clear(x, z) || d < 4) return;
      // The final metres must be over open water in the approach direction.
      for (let t = 1; t <= 4; t++) if (!clear(x - (dx * t) / d, z - (dz * t) / d)) return;
      best = score;
      goal = new THREE.Vector3(x, riverLevel, z);
    }
    for (let i = 0; i < 24; i++) {
      const a = h + (i * PI) / 12;
      for (let d = 6; d <= 42; d += 2) consider(p.x + sin(a) * d, p.z - cos(a) * d);
    }
    // Long return from dry land. Only run this search on a landing request.
    if (!goal)
      for (let x = 127; x <= 407; x += 4) for (let z = 35; z <= 170; z += 4) consider(x, z);
    return goal;
  }
  return { wet, runway, landing };
}

function riverWake() {
  const T = THREE;
  const wake = new T.Mesh(
    new T.PlaneGeometry(2.8, 3.8),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { t: { value: 0 }, speed: { value: 0 }, splash: { value: 0 } },
      vertexShader: `varying vec2 v;
      void main(){
        v=uv;
        vec4 point=vec4(position,1.);
        #ifdef USE_INSTANCING
          point=instanceMatrix*point;
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*point;
      }`,
      fragmentShader: `varying vec2 v;
    uniform float speed,t,splash;
    void main(){
      vec2 p=(v-.5)*vec2(2.8,-3.8);
      p.y+=.85;
      float d=length(p*vec2(1.,.74));
      float wave=sin(34.*d-t*5.);
      float ring=smoothstep(.74,1.,wave)*(1.-smoothstep(.1,.43+splash*.53,d));
      float arm=abs(p.x)-.092-max(0.,p.y)*.38+.01*sin(31.*p.y-9.*t);
      float trail=(1.-smoothstep(.0,.044,abs(arm)))*smoothstep(-.21,.12,p.y)*(1.-smoothstep(.1,2.56,p.y));
      float contact=1.-smoothstep(.5,1.,length(p*vec2(6.3,3.5)));
      float wash=sin(45.*d-7.*t+sin(23.*p.x)*.45);
      float splashRing=smoothstep(.46,.98,wash)*smoothstep(.16,.34,d)
        *(1.-smoothstep(.26,.73,d))*splash*(.66+.32*sin(16.*p.x+15.*p.y+t));
      float fade=.13*ring+.31*trail*speed+.125*splashRing;
      vec3 waveColor=mix(vec3(.63,.78,.74),vec3(.95),splash);
      gl_FragColor=vec4(mix(waveColor,vec3(.04,.07,.04),contact),max(fade,.43*contact));
    }`,
    }),
  );
  wake.rotation.order = "YXZ";
  wake.rotation.x = -Math.PI / 2;
  return wake;
}

function riverSurface(park) {
  const T = THREE;
  const wake = riverWake();
  const leaves = new T.InstancedMesh(
    new T.CircleGeometry(1, 12, 0.14, 6.0),
    new T.MeshLambertMaterial({ side: T.DoubleSide }),
    riverBeds.length * 63,
  );
  leaves.frustumCulled = false;
  const piece = new T.Object3D(),
    color = new T.Color();
  park.scene.add(wake, leaves);
  wake.visible = leaves.visible = false;
  function plants(sites) {
    let i = 0;
    for (const site of sites) {
      for (let j = 0; j < 63; j++) {
        const a = j * 2.4 + site.id,
          r = 0.26 + (1.28 * (j % 21)) / 21;
        piece.position.set(
          site.pos.x + Math.cos(a) * r,
          riverLevel + 0.008 + 0.005 * (j % 4),
          site.pos.z + Math.sin(a) * r,
        );
        piece.rotation.set(-1.5, 0.14 * Math.sin(a), a);
        piece.scale.set(0.038 + 0.014 * Math.cos(j), 0.026, 1);
        piece.updateMatrix();
        leaves.setMatrixAt(i, piece.matrix);
        leaves.setColorAt(
          i++,
          color.setHex([0x758843, 0x899f5a, 0x466c38][j % 3]).convertSRGBToLinear(),
        );
      }
    }
    leaves.count = i;
    leaves.visible = i > 0;
    if (i) leaves.instanceMatrix.needsUpdate = leaves.instanceColor.needsUpdate = true;
  }
  function draw(p, yaw, time, water) {
    wake.visible = p.y < riverLevel + 0.15;
    if (!wake.visible) return;
    wake.position.set(p.x - 0.85 * Math.sin(yaw), riverLevel + 0.005, p.z + 0.85 * Math.cos(yaw));
    wake.rotation.y = -yaw;
    const u = wake.material.uniforms;
    u.t.value = time;
    u.speed.value = Math.min(1, Math.abs(water.speed));
    u.splash.value = Math.max(water.dip, water.run, water.splash);
  }
  return {
    plants,
    draw,
    hide() {
      wake.visible = leaves.visible = false;
    },
  };
}

// Authored swimming loops in V2 metres. Keep the two central loops on
// opposite sides of the footbridge. tests/duck.test.js checks the banks.
function duckRoutes() {
  return [
    [[164, 58], [176, 68], [180, 76], [169, 72], [156, 60], [153, 52]],
    [[201, 99], [190, 91], [192, 86], [207, 92], [214, 101], [211, 104]],
    [[240, 110], [232, 104], [245, 105], [261, 115], [265, 124], [251, 119]],
    [[292, 134], [281, 129], [288, 125], [306, 129], [319, 139], [311, 144]],
    [[362, 136], [343, 134], [337, 129], [352, 125], [373, 131], [380, 141], [367, 145]],
  ].map(points => new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, riverLevel, z)), true,
  ));
}

// The trail is measured in metres along a curve. Young birds follow bends
// instead of cutting straight across the inside of a turn.
function swimmingFamilies(park) {
  const T = THREE, paths = duckRoutes();
  const point = new T.Vector3(), ahead = new T.Vector3(), pose = new T.Object3D();
  const passing = paths.map(() => ({ shift: new T.Vector3(), amount: 0 }));
  const range = [55, 68, 82, 98][park.quality];
  // Metres back and to the side of the leader, then relative size.
  const formation = [
    [0, 0, 1],
    [0.74, -0.23, 1.1],
    [1.19, 0.23, 1.04],
    [1.64, -0.23, 1.15],
    [1.9, 1.18, 0.94],
  ];
  const batches = [];
  let adults, chicks, wakes, last = -Infinity;
  function batch(name, geometry, material, capacity) {
    const mesh = new T.InstancedMesh(geometry, material, paths.length * capacity);
    mesh.name = name;
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batches.push(mesh);
    park.scene.add(mesh);
    return mesh;
  }
  function prepare() {
    const model = blackDuck(park.scene, true), wake = riverWake();
    adults = batch("River ducks", model.adult, model.material, 2);
    chicks = batch("River ducklings", model.young, model.material, 3);
    wakes = batch("Swimming wakes", wake.geometry, wake.material, 5);
    wakes.material.uniforms.speed.value = 0.6;
  }
  function hide() {
    for (const mesh of batches) mesh.visible = false;
    for (const pass of passing) {
      pass.shift.set(0, 0, 0);
      pass.amount = 0;
    }
    last = -Infinity;
  }
  function place(mesh) {
    pose.updateMatrix();
    mesh.setMatrixAt(mesh.count++, pose.matrix);
  }
  // Choose a passing side once per encounter. Move the whole family together
  // so its young stay in formation and the player's own trail stays clear.
  function giveRoom(eye, path, distance, length, shift) {
    path.getPointAt(((distance - 1.9) % length) / length, ahead);
    const dx = eye.x - (point.x + ahead.x) / 2, dz = eye.z - (point.z + ahead.z) / 2;
    const separation = Math.hypot(dx, eye.y - riverLevel, dz);
    if (separation >= 6) {
      shift.set(0, 0, 0);
      return 0;
    }
    if (!shift.lengthSq()) {
      shift.set(ahead.z - point.z, 0, point.x - ahead.x).normalize();
      // The second adult swims to the right of the leader.
      shift.multiplyScalar(dx * shift.x + dz * shift.z > 0.45 ? -2.65 : 1.75);
    }
    return 1 - T.MathUtils.smoothstep(separation, 2.3, 6);
  }
  function draw(eye, time, duck = false) {
    const dt = time - last;
    if (dt < 1 / 30) return;
    last = time;
    for (const mesh of batches) mesh.count = 0;
    for (let i = 0; i < paths.length; i++) {
      const path = paths[i], length = path.getLength();
      // Start one lap ahead so the whole trail wraps even at time zero.
      const distance = length + time * (0.72 + i * 0.045) + 0.48 * Math.sin(time * 0.73 + i);
      path.getPointAt((distance % length) / length, point);
      const gap = eye.distanceToSquared(point);
      const pass = passing[i], shift = pass.shift;
      if (gap > 8 * 8) {
        shift.set(0, 0, 0);
        pass.amount = 0;
      }
      if (gap > range * range) continue;
      if (!adults) prepare();
      const amount = duck && gap <= 8 * 8 ? giveRoom(eye, path, distance, length, shift) : 0;
      const rate = (amount - pass.amount) / dt;
      pass.amount = amount;
      for (let j = 0; j < formation.length; j++) {
        const adult = j === 0 || j === 4;
        const beat = time * (adult ? 4.2 : 6.6) + i * 2 + j * 1.7;
        const [behind, offset, size] = formation[j];
        const side = offset + 0.09 * Math.sin(time * 1.3 + j * 2);
        const d = distance - behind;
        path.getPointAt((d % length) / length, point);
        path.getPointAt(((d + 0.12) % length) / length, ahead);
        const course = Math.atan2(point.x - ahead.x, point.z - ahead.z);
        const rightX = Math.cos(course), rightZ = -Math.sin(course);
        const x = point.x + side * rightX + amount * shift.x;
        const z = point.z + side * rightZ + amount * shift.z;
        // Turn the bill and wake into the change of course.
        const yaw = course - Math.atan(rate * (shift.x * rightX + shift.z * rightZ));
        pose.position.set(x, riverLevel + (adult ? 0.017 : 0.006) + 0.005 * Math.sin(beat), z);
        pose.rotation.set(0.03 * Math.sin(beat), yaw, 0.04 * Math.cos(beat), "YXZ");
        pose.scale.setScalar(size);
        place(adult ? adults : chicks);
        // A 5 mm separation disappeared against the large water plane on Low.
        const scale = adult ? 1 : 0.5;
        pose.position.set(x + 0.85 * scale * Math.sin(yaw), riverLevel + 0.016,
          z + 0.85 * scale * Math.cos(yaw));
        pose.rotation.set(-Math.PI / 2, yaw, 0, "YXZ");
        pose.scale.setScalar(scale);
        place(wakes);
      }
    }
    for (const mesh of batches) {
      mesh.visible = mesh.count > 0;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true;
    }
    if (wakes) wakes.material.uniforms.t.value = time;
  }
  return { draw, hide };
}

// Shared flight and cameras call this guide for water-specific interactions.
// The river clock pauses with the game. Free Roam uses its own replenishment.
function createRiverGuide(park, sandbox, book, save, margin) {
  let world, journey, survival, recovering, lastHour, atSite, player, bearing;
  function focusGoal() {
    if (journey?.goal) notify(journey.goal.tip, 5);
  }
  function canLaunch() {
    return (
      !journey ||
      (!journey.family &&
        journey.stage !== "Duckling" &&
        !["paddle", "guide"].includes(journey.goal?.event))
    );
  }
  function showChapter() {
    const goal = journey?.goal;
    $("chapter").hidden = !goal;
    if (!goal) return;
    $("objective").textContent = goal.title;
    $("progress").textContent = survival
      ? "Day " + (journey.days + 1) + " · " + Math.ceil(journey.health) + "♥"
      : journey.index + 1 + "/" + journey.steps.length;
    $("chapter").setAttribute("aria-pressed", "true");
  }
  function progress(event, site) {
    if (!journey?.goal) return false;
    const wasFamily = journey.family,
      day = journey.days;
    if (!journey.advance(event, site)) return false;
    auto = null;
    if (journey.family && !wasFamily) familyMeal(site, player, bearing);
    if (event === "share" || (survival && wasFamily && journey.days !== day)) {
      book.duck.family = true;
      audio.chirp("duck", 0.02);
    }
    if (survival && day !== journey.days) {
      leaveBrood();
      minutes = world.minutes;
      notify("Safe return · Day " + (journey.days + 1) + " begins", 4);
    } else if (!journey.goal) queueMicrotask(completed);
    else if (event === "guide") notify("Both caught up · " + journey.goal.title, 4);
    else if (!journey.family || wasFamily) notify(journey.goal.title, 4);
    showChapter();
    save();
    return true;
  }
  const surface = riverSurface(park),
    channel = swimmingChannel(park, margin);
  const sites = riverBeds.map(([x, z, yaw], id) => ({
    id,
    yaw,
    pos: new THREE.Vector3(x, riverLevel, z),
  }));
  const { sin, cos, atan2, abs } = Math;
  const water = { run: 0, dip: 0, speed: 0, splash: 0, turn: 0 };
  let live,
    notify,
    minutes,
    elapsed,
    drift,
    runHeading,
    dabble,
    meal,
    auto,
    nearest,
    open,
    deadlines;
  let ecosystem;
  let swimming = false,
    time = 0;
  // Sample the parent's wake by distance. Following this short trail keeps
  // the pair on the same side of bends as the adult, even at low frame rates.
  let brood,
    origin = null;
  const trail = [];
  function leaveBrood() {
    origin = null;
    if (brood) for (const chick of brood) chick.visible = false;
  }
  function familyMeal(site, p, h) {
    if (!brood) {
      const chick = park.rigs.get("duck").duckling();
      brood = [chick, chick.clone()];
      park.scene.add(...brood);
    }
    if (origin === null) {
      origin = site;
      trail.length = 0;
      for (let i = 0; i <= 22; i++) {
        const point = p.clone();
        point.x -= sin(h) * 0.044 * i;
        point.z += cos(h) * 0.044 * i;
        if (!channel.wet(point.x, point.z)) break;
        trail.push(point);
      }
      for (const chick of brood) {
        chick.visible = true;
        chick.rotation.y = -h;
      }
      audio.chirp("duck", 0.024);
      if (!live) {
        notify("Two ducklings are swimming with you", 4);
        return;
      }
      notify(
        journey
          ? "Two ducklings answered · Stay on water together"
          : "Two ducklings! Paddle to Plants and dabble again",
        5,
      );
    } else if (!live) {
      notify("Dabbled · Aquatic plants eaten");
    } else if (site !== origin) {
      book.duck.family = true;
      origin = site;
      notify("Family fed · Both ducklings made it!", 5);
    } else notify("Try another patch with your ducklings");
  }
  function followBrood(p, dt) {
    if (origin === null) return;
    if (trail[0].distanceToSquared(p) > 0.044 ** 2) {
      const point = trail.length >= 23 ? trail.pop() : p.clone();
      point.copy(trail[0]).lerp(p, 0.044 / trail[0].distanceTo(p));
      trail.unshift(point);
    }
    for (const [i, chick] of brood.entries()) {
      const k = Math.min(i ? 17 : 9, trail.length - 1);
      const point = trail[k],
        ahead = trail[Math.max(0, k - 4)];
      const turn = atan2(ahead.x - point.x, point.z - ahead.z) + chick.rotation.y;
      if (k) chick.rotation.y -= atan2(sin(turn), cos(turn)) * (1 - Math.exp(-10 * dt));
      const offset = (i ? 1 : -1) * (0.135 + 0.024 * sin(time * 2 + i));
      const x = point.x + offset * cos(chick.rotation.y),
        z = point.z - offset * sin(chick.rotation.y);
      const safe = channel.wet(x, z);
      chick.position.set(
        safe ? x : point.x,
        riverLevel + 0.003 * sin(time * 5 + i),
        safe ? z : point.z,
      );
      chick.rotation.x = -0.8 * water.dip + 0.045 * sin(time * 6 + i);
    }
  }
  function refresh() {
    const next = sites.filter((s) => !(deadlines[s.id] > minutes));
    if (!open || next.length !== open.length || next.some((s, i) => s !== open[i]))
      surface.plants(next);
    open = next;
    if (!live) return;
    ecosystem.update(world);
    if (lastHour !== world.hour) {
      lastHour = world.hour;
      park.setLight(world.light, world.hour);
    }
    if (survival) showChapter();
    for (const id of ["food", "water", "energy"]) {
      const value = Math.round(world.animal[id]);
      $(id).querySelector("span").textContent = value;
      $(id).setAttribute(
        "aria-label",
        id +
          " " +
          value +
          " percent. " +
          (id === "food"
            ? "Find aquatic plants"
            : id === "water"
              ? "Drink on the river"
              : "Float to rest"),
      );
      $(id).classList.toggle("low", value < 20);
      $(id).setAttribute("aria-pressed", String(id === "food"));
    }
  }
  function select(profile, enabled, hint, route) {
    journey = route;
    survival = journey?.kind === "survival";
    world = journey?.world || sandbox;
    recovering = false;
    atSite = lastHour = null;
    showChapter();
    leaveBrood();
    open = null;
    live = enabled;
    notify = hint;
    if (live) {
      world.select(profile);
      // Reuse the same population after changing species.
      ecosystem = park.ecosystem ??= createEcosystem(park);
    }
    minutes = live ? world.minutes : 0;
    deadlines = live ? (world.animal.beds ??= {}) : {};
    $("needs").hidden = !live;
    $("cue").hidden = false;
    $("sleep").hidden = true;
    refresh();
    return live ? world.animal.branch : 0;
  }
  function start(i) {
    if (!live) leaveBrood();
    const bed = sites[i] || sites[0];
    near = true;
    nearest = null;
    swimming = true;
    drift = dabble = elapsed = water.dip = water.speed = water.splash = water.run = water.turn = 0;
    runHeading = meal = auto = null;
    const p = live && world.animal.pond;
    const spawn =
      p && channel.wet(p[0], p[1])
        ? { pos: new THREE.Vector3(p[0], riverLevel, p[1]), yaw: p[2] }
        : bed;
    if (journey?.family) {
      familyMeal(bed.id, spawn.pos, spawn.yaw);
      followBrood(spawn.pos, 0);
    }
    return spawn;
  }
  function launch(p, h) {
    if (!canLaunch()) {
      notify(journey.family ? "Stay with both ducklings" : "Paddle to the next patch");
      return false;
    }
    const a = channel.runway(p, h);
    if (a === null) {
      notify("Paddle into open water to take off");
      return false;
    }
    auto = meal = null;
    dabble = water.dip = 0;
    leaveBrood();
    runHeading = a;
    notify("Running on water · Hold to climb");
    return true;
  }
  function swim(dt, p, h, x, y) {
    water.splash = Math.max(0, water.splash - dt * 1.4);
    const startYaw = h;
    const angle = (a) => atan2(sin(a), cos(a));
    const approach = (a) => THREE.MathUtils.clamp(angle(a - h), -2.6 * dt, 2.6 * dt);
    if (runHeading !== null) {
      h += approach(runHeading);
      if (Math.abs(angle(runHeading - h)) < 0.02) water.run = Math.min(1, water.run + dt / 0.97);
      water.speed = water.run * (2 + 5.6 * water.run);
      if (water.run === 1) {
        runHeading = null;
        swimming = false;
        water.run = 0;
        return { h, air: true };
      }
    } else if (dabble > 0) {
      dabble = Math.max(0, dabble - dt);
      water.speed = 0;
      water.dip = Math.sin((Math.PI * dabble) / 1.72) ** 2;
      if (!dabble) {
        book.duck.meals++;
        book.visit("duck", meal.id, false);
        deadlines[meal.id] = minutes + 120;
        if (live) {
          const a = world.animal;
          world.visit(meal.id);
          a.food = Math.min(100, a.food + 38);
          a.water = 100;
          a.meals++;
        }
        if (journey) progress(journey.goal?.event === "share" ? "share" : "meal", meal.id);
        else familyMeal(meal.id, p, h);
        meal = null;
        refresh();
        save();
      }
    } else {
      if (abs(x) + abs(y) > 0.12) auto = null;
      if (auto) {
        const a = atan2(auto.pos.x - p.x, p.z - auto.pos.z);
        h += approach(a);
        y = abs(angle(a - h)) < 0.55 ? 1 : 0;
        if (p.distanceTo(auto.pos) < 1.25) {
          auto = null;
          y = 0;
          if (!journey) notify("Feeding patch · Tap Dabble");
        }
      } else h += x * dt * (1.98 - 0.33 * abs(water.speed));
      const thrust = y > 0 ? 2.34 * y : 0.74 * y;
      water.speed = THREE.MathUtils.damp(water.speed, thrust, y ? 2.25 : 1.37, dt);
    }
    const rudder = THREE.MathUtils.clamp((h - startYaw) / (dt * 2.6), -1, 1);
    water.turn = THREE.MathUtils.damp(water.turn, rudder, 7, dt);
    drift = THREE.MathUtils.damp(drift, runHeading === null ? abs(water.speed) * 0.047 : 0, 3, dt);
    const dx = dt * (sin(h) * water.speed + drift),
      dz = dt * (-cos(h) * water.speed + 0.36 * drift);
    if (channel.wet(p.x + dx, p.z + dz)) {
      p.x += dx;
      p.z += dz;
      if (runHeading === null) book.duck.swim += Math.hypot(dx, dz);
    } else {
      if (channel.wet(p.x + dx, p.z)) p.x += dx;
      else if (channel.wet(p.x, p.z + dz)) p.z += dz;
      if (auto) notify("Bank ahead · Steer around the bend");
      auto = null;
      water.speed *= 0.78;
    }
    followBrood(p, dt);
    if (live && runHeading === null) world.animal.pond = [p.x, p.z, angle(h)];
    return {
      h,
      state: runHeading !== null ? "Water run" : dabble ? "Dabbling" : "Swimming",
    };
  }
  function landed(site, drink, spawn, p, h) {
    if (live) world.animal.pond = [p.x, p.z, Math.atan2(Math.sin(h), Math.cos(h))];
    swimming = true;
    water.speed = 1.45;
    water.splash = 1;
    drift = 0;
    book.duck.flights++;
    const goal = journey?.goal;
    if (goal?.event === "fly" && p.distanceTo(sites[goal.site].pos) < 3) {
      world.visit(goal.site);
      progress("fly", goal.site);
    } else notify("Splashed down · Push forward to paddle");
    save();
  }
  function step(dt, rest, powered, approach, speed) {
    time += dt;
    elapsed += dt;
    if (!rest && !powered && !approach) book.duck.glide += dt * speed;
    if (journey?.goal) {
      journey.seconds += dt;
      journey.distance += abs(speed) * dt;
    }
    if (elapsed < 0.5) return;
    elapsed -= 0.5;
    if (survival) {
      const before = journey.weather;
      if (
        !recovering &&
        journey.minute(
          rest && abs(speed) < 0.4,
          powered,
          atSite,
          ecosystem.nearby,
          book.efficiency("duck"),
        )
      ) {
        recovering = true;
        queueMicrotask(() => {
          if (recovering) recoverRun();
        });
        return;
      }
      if (journey.weather !== before)
        notify(
          journey.weather +
            " · " +
            (journey.weather === "Heat"
              ? "Drink to cool down"
              : journey.weather === "Calm"
                ? "Good paddling conditions"
                : "Float in cover to recover"),
          4,
        );
    } else if (live)
      world.step(
        rest && abs(speed) < 0.4,
        powered,
        rest ? 0.52 : 1,
        journey ? book.efficiency("duck") : 1,
      );
    minutes = live ? world.minutes : minutes + 1;
    if (live || sites.some((s) => deadlines[s.id] === minutes)) refresh();
    if (minutes % 20 === 0) save();
  }
  let near = false;
  function update(p, heading, rest, approach, dt, yaw) {
    player = p;
    bearing = yaw;
    if (live) ecosystem.draw(p, dt, elapsed);
    atSite = rest ? sites.find((s) => p.distanceToSquared(s.pos) < 5.5225)?.id : null;
    if (journey?.goal && atSite === journey.goal.site && !approach && runHeading === null) {
      const event = journey.goal.event;
      if (
        event === "paddle" ||
        (event === "guide" &&
          origin !== null &&
          brood.every((chick) => chick.position.distanceToSquared(p) < 2.25))
      ) {
        world.visit(atSite);
        progress(event, atSite);
      }
    }
    surface.draw(p, yaw, time, water);
    const cue = $("cue");
    cue.hidden = !!approach || runHeading !== null;
    $("sleep").hidden = !live || !rest || dabble > 0 || runHeading !== null;
    if (cue.hidden) return;
    const goal = journey?.goal;
    nearest = goal
      ? sites[goal.site]
      : open.reduce(
          (a, b) => (!a || p.distanceToSquared(a.pos) > p.distanceToSquared(b.pos) ? b : a),
          null,
        );
    const d = nearest ? p.distanceTo(nearest.pos) : Infinity;
    near = rest && d <= 2.35;
    cue.classList.toggle("ready", near);
    cue.disabled = !nearest || dabble > 0;
    const waiting =
      goal && ["meal", "share"].includes(goal.event) && deadlines[goal.site] > minutes;
    const label = dabble
      ? "Dabbling…"
      : goal?.event === "fly" && rest
        ? "Take off"
        : near && waiting
          ? "Rest for plants"
          : near && goal
            ? { nest: "Call young", rest: "Settle", drink: "Drink", guide: "Wait for both" }[
                goal.event
              ] || "Dabble"
            : near
              ? "Dabble"
              : nearest
                ? (auto ? "Paddling" : goal ? riverNames[goal.site] : "Plants") +
                  " · " +
                  Math.round(d) +
                  " m"
                : "Plants renewing";
    const detail =
      (live ? world.time + " · " : "") +
      (goal?.event === "fly" && rest
        ? "Flight lesson"
        : near && goal
          ? riverNames[goal.site]
          : near
            ? "Water plants"
            : rest
              ? auto
                ? "Tap to stop"
                : "Tap to paddle"
              : "Tap to land");
    if ($("actionText").textContent !== label) $("actionText").textContent = label;
    if ($("time").textContent !== detail) $("time").textContent = detail;
    const dir = $("direction"),
      icon = near
        ? { rest: "moon", drink: "water", nest: "duck", fly: "wing", guide: "duck" }[goal?.event] ||
          "food"
        : "arrow";
    if (dir.dataset.river !== icon) {
      dir.innerHTML = svg(icon);
      dir.dataset.river = icon;
    }
    dir.style.transform =
      near || !nearest
        ? ""
        : "rotate(" + (atan2(nearest.pos.x - p.x, p.z - nearest.pos.z) - heading) + "rad)";
  }
  function interact(rest, approach) {
    if (!nearest || dabble || approach || runHeading !== null) return;
    if (!rest) return { water: true, pos: nearest.pos };
    const event = journey?.goal?.event;
    if (event === "fly") return { launch: true };
    if (near && event) {
      if (event === "drink") return track("water");
      if (event === "rest" || (deadlines[nearest.id] > minutes && event !== "nest"))
        return restHere();
      if (event === "nest") {
        world.visit(nearest.id);
        progress(event, nearest.id);
        followBrood(player, 0);
        return;
      }
      if (event === "guide" || event === "paddle") return;
    }
    if (near) {
      meal = nearest;
      auto = null;
      dabble = 1.72;
    } else auto = auto ? null : nearest;
  }
  function restHere() {
    if (!swimming || runHeading !== null || dabble) return;
    water.speed = 0;
    auto = null;
    if (journey?.goal?.event === "rest" && atSite === journey.goal.site) {
      if (survival && ecosystem.nearby) {
        notify("Footsteps · Wait until the bank is quiet");
        return;
      }
      world.visit(atSite);
      if (!survival) world.sleep();
      progress("rest", atSite);
      minutes = world.minutes;
      refresh();
      return;
    }
    if (live) {
      world.sleep();
      minutes = world.minutes;
      refresh();
      save();
    }
    notify(live ? "Rested on the river" : "Floating");
  }
  function track(id) {
    if (!live) return;
    if (id === "food") notify("Follow the arrow · Dabble at a patch");
    else if (!swimming || runHeading !== null || dabble) notify("Land on water first");
    else if (id === "energy") restHere();
    else {
      world.drink();
      book.duck.drinks++;
      if (journey?.goal?.event === "drink" && atSite === journey.goal.site)
        progress("drink", atSite);
      refresh();
      save();
      notify("Drank from the river");
    }
  }
  function summary(ok) {
    const a = world.animal;
    $("schedule").textContent = world.time + " · River forager";
    $("condition").textContent =
      "Food " +
      Math.round(a.food) +
      " · Water " +
      Math.round(a.water) +
      " · Energy " +
      Math.round(a.energy);
    $("journal").textContent =
      Math.floor(book.duck.swim) +
      " m paddled · " +
      book.duck.meals +
      " meals · " +
      book.duck.flights +
      " splashdowns";
    $("checkpoint").textContent = ok ? "Saved at your last water position" : "Session only";
    $("runStats").hidden = !journey;
    if (journey)
      $("runStats").textContent = survival
        ? difficulties[journey.difficulty][0] +
          " · " +
          journey.weather +
          " · Best " +
          journey.best +
          " · Health " +
          Math.ceil(journey.health) +
          " · Security " +
          Math.round(journey.security)
        : journey.route.title + " · " + journey.stage + " · " + journey.goal?.title;
  }
  function markMap(c, p) {
    if (journey?.goal) {
      const target = sites[journey.goal.site].pos;
      c.beginPath();
      c.moveTo(p.x, p.z);
      c.lineTo(target.x, target.z);
      c.strokeStyle = "#ffda60";
      c.lineWidth = 2;
      c.stroke();
      c.beginPath();
      c.arc(target.x, target.z, 9, 0, 2 * Math.PI);
      c.stroke();
    }
    for (const site of open) {
      c.beginPath();
      c.arc(site.pos.x, site.pos.z, 5, 0, 2 * Math.PI);
      c.fillStyle = "#b2f595";
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = site === nearest ? "white" : "#264633";
      c.stroke();
    }
  }
  return {
    get gust() {
      return live && ecosystem.gust;
    },
    water,
    select,
    start,
    swim,
    launch,
    landed,
    step,
    interact,
    restHere,
    track,
    summary,
    update,
    markMap,
    landing: channel.landing,
    get escorting() {
      return origin !== null;
    },
    hide() {
      leaveBrood();
      ecosystem?.hide();
      surface.hide();
      delete $("direction").dataset.river;
    },
    steering() {
      return null;
    },
    focusGoal,
    canLaunch,
    get young() {
      return journey?.stage === "Duckling";
    },
    get tired() {
      return live && world.animal.energy < 10;
    },
  };
}
if (typeof module !== "undefined") module.exports = { swimmingChannel, riverBeds, riverLevel };
