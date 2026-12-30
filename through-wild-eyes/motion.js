function flightMargin(x, z) {
  return Math.min(x - 121, 517 - x, z - 31, 351 - z, (z - 0.73 * (x - 284) - 33) * 0.81);
}
// Position is the foot contact point. Heading is clockwise from geographic north.
function flight(park, audio, settings, guide) {
  // An already open older menu may load this controller after a worker upgrade.
  // Refresh that obsolete menu before a flight starts.
  if (!document.getElementById("duck") || typeof wildlifeMesh !== "function") {
    location.reload();
    return;
  }
  const { scene, camera, renderer, nature, H, perches, trees, obstacle } = park;
  const T = THREE,
    V = T.Vector3,
    { PI, sin, cos, atan2, hypot, exp } = Math;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const ease = (t) => t * t * (3 - 2 * t);
  const smooth = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
  const delta = (a) => atan2(sin(a), cos(a));
  // Keep the chase lens below a hanging branch until the animal
  // has dropped clear. Otherwise the branch occludes the first downstroke.
  let droppedAt = -Infinity,
    grippedAt = -Infinity;
  let juvenileStory;
  let bot,
    species,
    controls,
    lens,
    restBlend = 1;
  let river, chick, roamTime, riverFamilies;
  const roamFlocks = new Map();
  const callButton = $("callFlock");
  let branch, together = false, settled = false, frameTurn = 0;
  let called = -Infinity, replies = 0;
  const social = () => !settings.living && !river;
  function callFlock() {
    if (!social() || approach || clock - called < 2.4) return;
    called = clock;
    replies = 2;
    if (state === species.rest && branch) together = true;
    audio.chirp(species.id, 0.064, 0.88);
    hint(species.id === "fox" ? "Calling your colony…" : "Calling your flock…", 1);
    callButton.setAttribute("aria-disabled", "true");
  }
  function answer() {
    const elapsed = clock - called;
    if (replies && elapsed >= (replies === 2 ? 0.55 : 1.04)) {
      audio.chirp(species.id, 0.036, replies === 2 ? 1.04 : 0.78);
      replies--;
      if (!replies) hint(species.id === "fox" ? "Two flying foxes answer" : "Two cockatoos answer", 1.6);
    }
    if (elapsed >= 2.4) {
      callButton.removeAttribute("aria-disabled");
      called = -Infinity;
    }
  }
  const branchGuide = guide;
  function select(profile, journey, riverGuide) {
    guide = riverGuide || branchGuide;
    river = guide.water;

    if (bot) bot.root.visible = false;
    if (chick) chick.visible = false;
    species = profile;
    controls = species.controller();
    lens = species.camera;
    juvenileStory = journey?.stage === "Juvenile" ? journey : null;
    bot = animalRig(park, species, !!juvenileStory);
    bot.root.scale.setScalar(juvenileStory ? 0.93 : 1);
    $("hud").dataset.species = species.id;
    $("state").querySelector("i").innerHTML = svg(
      river ? "duck" : species.id === "fox" ? "bat" : "feather",
    );
    perch.querySelector("span").textContent = species.action;
    perch.setAttribute("aria-label", species.action + " on nearby branch");
    marker.setAttribute("aria-label", species.action + " on marked branch");
    land.querySelector("span").textContent = species.movement.includes("land") ? "Land" : "Return";
    land.querySelector("i").innerHTML = svg(species.movement.includes("land") ? "down" : "home");
    land.setAttribute(
      "aria-label",
      species.movement.includes("land") ? "Land on the ground" : "Return to nearest roost",
    );
    if (river) {
      land.querySelector("span").textContent = "Land";
      land.querySelector("i").innerHTML = svg("water");
      land.setAttribute("aria-label", "Land on water");
    }
    park.ecosystem?.hide();
    riverFamilies?.hide();
    reset(guide.select(species, settings.living, hint, journey));
    if (!settings.living) {
      park.ecosystem ??= createEcosystem(park);
      roamTime = 0;
    }
    startLesson(!journey && settings.living);
  }
  const position = new V(),
    desired = new V(),
    aim = new V(),
    familyOffset = new V(),
    projection = new V();
  const stick = $("stick"),
    nub = $("nub"),
    flap = $("flap"),
    land = $("land"),
    perch = $("perch"),
    marker = $("target"),
    canvas = $("world");
  let running = false,
    first = false,
    state,
    heading,
    velocity,
    rise,
    roll,
    pitch,
    clock = 0,
    boost = 0,
    approach,
    focus;
  let stance = 1.18,
    steer = 0,
    lift = 0,
    yawDrag = 0,
    tilt = 0,
    chaseYaw = 0,
    chaseDist = 0,
    freeSight = 1,
    usedLook = false,
    turnBack = false;
  let flapId = null,
    stickId = null,
    viewId = null,
    px,
    py,
    raf,
    then,
    hintUntil = 0;
  const keys = new Set();
  const onFoot = () =>
    state === species.rest || state === "Landed" || state === "Water run" || state === "Dabbling";
  const powering = () =>
    !approach && !onFoot() && (flapId !== null || keys.has("Space") || boost > 0);
  function hint(s, seconds = 3) {
    $("hint").textContent = s;
    hintUntil = clock + seconds;
  }
  // Place the two feet along the real branch instead of facing the same
  // direction on every tree. Compensate at the orbit camera so the portrait
  // remains three-quarter. The default launch bearing is unchanged.
  let gripOffset = 0,
    orbit = 0,
    perchHeading = 0;
  function branchAngle(site) {
    if (!site || species.id !== "cockatoo") return 0;
    const offset = atan2(-site.out.z, site.out.x) + site.yaw - lens.yaw;
    return offset - PI * Math.round(offset / PI);
  }
  function reset(site) {
    for (const flock of roamFlocks.values()) flock.hide();
    const p = river ? guide.start(site) : perches[site];
    branch = social() ? p : null;
    together = settled = false;
    frameTurn = replies = 0;
    called = -Infinity;
    callButton.removeAttribute("aria-disabled");
    callButton.hidden = !social();
    callButton.setAttribute("aria-label", species.id === "fox" ? "Call your colony" : "Call your flock");
    grippedAt = droppedAt = -Infinity;
    position.copy(p.pos);
    position.y += species.grip;
    heading = chaseYaw = p.yaw;
    gripOffset = orbit = river ? lens.yaw : branchAngle(p);
    perchHeading = heading;
    stance = lens.yaw + gripOffset;
    restBlend = 1;
    state = species.rest;
    yawDrag = tilt = pitch = roll = velocity = rise = boost = 0;
    turnBack = false;
    usedLook = false;
    approach = null;
    focus = null;
    familyOffset.set(0, 0, 0);
    chaseDist = lens.close;
    freeSight = 1;
    if (river) {
      hint("Push forward to paddle · Tap Dabble", 4);
      bot.pose(1, clock, true, false, 0, 0, 0, first, false, river);
      return;
    }
    guide.landed(p, false, true);
    hint(
      (["Hillside", "Riverbank", "Garden gate"][site] || "Canopy") +
        (species.rest === "Hanging" ? " · Drop to fly" : " · Hold to take off"),
      4,
    );
    bot.pose(1, clock, true, false, 0, 0, 0, first);
  }
  function launch() {
    if (river && onFoot()) {
      if (state !== "Water run" && guide.launch(position, heading)) state = "Water run";
      return;
    }
    if (onFoot()) {
      together = settled = false;
      branch = null;
      droppedAt = species.grip < 0 ? clock : -Infinity;
      ({ velocity, rise, boost } = controls.launch());
      if (usedLook) heading += yawDrag - (first ? 0 : orbit - frameTurn);
      frameTurn = 0;
      chaseYaw = heading;
      yawDrag = tilt = 0;
      hint("Hold to climb · Release to glide", 3);
    } else {
      if (approach) controls.resume?.(velocity, rise);
      boost = Math.max(boost, 0.42);
    }
    approach = null;
    state = "Flying";
  }
  function view() {
    first = !first;
    $("camera").querySelector("span").textContent = first ? "1st" : "3rd";
    $("camera").setAttribute("aria-pressed", String(first));
    yawDrag = tilt = 0;
    usedLook = false;
    chaseYaw = heading;
    hint(first ? "First person" : "Third person", 1.4);
  }
  // The flight envelope follows the gate / hill / river corridor with a soft turn at its edges.
  const margin = flightMargin;
  function nearest(limit = species.range) {
    let best = Infinity,
      found = null;
    for (const p of perches) {
      const d = position.distanceTo(p.pos);
      if (d > limit) continue;
      const angle = delta(atan2(p.pos.x - position.x, position.z - p.pos.z) - heading - yawDrag);
      const score = limit === Infinity ? d : d * (1.2 - 0.71 * cos(angle)) + (d < 5 ? 13 : 0);
      if (score < best) {
        best = score;
        found = p;
      }
    }
    return found;
  }
  function groundSite() {
    // Look for a clear strip ahead. A request above water can divert to either bank.
    const range = clamp(velocity * (position.y - H(position.x, position.z)) * 0.16, 5, 26);
    let best = Infinity,
      goal;
    for (let r = 2; r <= 42; r += 2) {
      for (let k = 0; k < 24; k++) {
        const a = heading + (k * PI) / 12,
          x = position.x + r * sin(a),
          z = position.z - r * cos(a);
        let score = Math.abs(r - range) + r * (1 - cos(a - heading)) * 1.4;
        if (score >= best || margin(x, z) < 1 || obstacle(x, z) > -Infinity) continue;
        const y = H(x, z);
        if (y < -0.12 || trees.some((t) => (x - t.x) ** 2 + (z - t.z) ** 2 < 3 * t.scale * t.scale))
          continue;
        // Prefer open ground with room to flare after passing a building.
        for (const radius of [3, 7, 11]) {
          for (let i = 0; i < 8; i++) {
            if (obstacle(x + radius * sin((i * PI) / 4), z + radius * cos((i * PI) / 4)) > y) {
              score += 2 * (12 - radius);
              break;
            }
          }
        }
        if (score < best) {
          best = score;
          goal = new V(x, y, z);
        }
      }
    }
    return goal;
  }
  function descend(branch, destination) {
    if (onFoot() || approach) return;
    if (river && !destination) {
      const pos = guide.landing(position, heading);
      if (!pos) {
        hint("Fly closer to the river");
        return;
      }
      destination = { water: true, pos };
    }
    const returning = !branch && species.movement.includes("return");
    const drink = destination?.water;
    const site = drink
      ? null
      : destination || (returning ? nearest(Infinity) : branch ? focus : null);
    const to = drink
      ? destination.pos.clone()
      : site
        ? site.pos.clone()
        : branch
          ? null
          : groundSite();
    if (site) to.y += species.grip;
    if (!to) {
      hint(branch ? "Fly closer to a tree" : "Fly closer to the bank");
      return;
    }
    const start = position.clone(),
      dx = to.x - start.x,
      dz = to.z - start.z,
      len = hypot(dx, dz);
    // Ease the bird into alignment. The final segment flares and settles exactly at the feet.
    const path = new T.QuadraticBezierCurve3(
      start,
      new V(
        start.x + sin(heading) * len * 0.39,
        (to.y + start.y) * 0.5,
        start.z - cos(heading) * len * 0.39,
      ),
      to,
    );
    // Form a clearance profile along the curve. A single parabolic arc
    // would require an extreme climb to clear a roof near either endpoint.
    const arc = (species.grip < 0 ? -1 : 1) * Math.min(1.85, len * 0.11),
      profile = [start.y];
    const count = 80;
    for (let i = 1; i < count; i++) {
      const t = i / count,
        v = path.getPoint(t);
      const floor = Math.max(-0.4, H(v.x, v.z), obstacle(v.x, v.z));
      profile.push(
        Math.max(
          v.y + arc * sin(PI * t),
          floor + Math.min(0.54, len * (1 - t) * 0.19, len * t * 0.19),
        ),
      );
    }
    profile.push(to.y);
    const slope = Math.max(7, len * 0.78) / count;
    for (let i = 1; i < count; i++) profile[i] = Math.max(profile[i], profile[i - 1] - slope);
    for (let i = count - 1; i > 0; i--) profile[i] = Math.max(profile[i], profile[i + 1] - slope);
    // Round the shoulders of the profile without ever dropping below the envelope.
    for (let j = 0; j < 6; j++) {
      const copy = profile.slice();
      for (let i = 1; i < count; i++)
        profile[i] = Math.max(copy[i], (copy[i - 1] + 2 * copy[i] + copy[i + 1]) * 0.25);
    }
    const peak = Math.max(...profile);
    approach = {
      drink,
      site,
      path,
      profile,
      t: 0,
      duration: Math.max(1.17, len / 10 + 0.65, (2 * peak - start.y - to.y) / 6.7),
    };
    state = site
      ? species.approach
      : drink && species.movement.includes("skim")
        ? "Skimming"
        : "Landing";
    boost = 0;
    clearFlap();
    hint("Flap to cancel", 1.3);
  }
  function follow(dt) {
    const a = approach;
    a.t = Math.min(1, a.t + dt / a.duration);
    // Let the bank unwind into the flare instead of snapping level on tap.
    roll = smooth(roll, 0, 6.8, dt);
    const t = a.t < 0.7 ? a.t / 0.85 : 1 - (1 - a.t) ** 2 / 0.51;
    const next = a.path.getPoint(t);
    const u = t * (a.profile.length - 1),
      i = Math.min(a.profile.length - 2, Math.floor(u));
    next.y = a.profile[i] + (a.profile[i + 1] - a.profile[i]) * (u - i);
    const dx = next.x - position.x,
      dz = next.z - position.z;
    rise = (next.y - position.y) / dt;
    velocity = hypot(dx, dz) / dt;
    position.copy(next);
    if (a.site && a.t > 0.73) heading += delta(a.site.yaw - heading) * (1 - exp(-dt * 16));
    else if (velocity > 0.3) heading += delta(atan2(dx, -dz) - heading) * (1 - exp(-6 * dt));
    pitch = smooth(pitch, clamp(atan2(rise, velocity) * 0.42, -0.37, 0.34), 7, dt);
    if (a.t >= 1) {
      state = a.site || river ? species.rest : "Landed";
      if (a.site && species.grip < 0) grippedAt = clock;
      position.copy(a.path.v2);
      approach = null;
      velocity = rise = pitch = roll = 0;
      if (a.site) heading = a.site.yaw;
      branch = social() ? a.site : null;
      together = !!branch;
      settled = false;
      gripOffset = branchAngle(a.site);
      perchHeading = heading;
      yawDrag = tilt = 0;
      usedLook = false;
      if (a.drink && species.movement.includes("skim")) {
        // Leave the water in motion with enough speed for a new wingbeat.
        controls.resume(6, 0);
        velocity = 6;
        boost = 0.85;
        state = "Flying";
      } else hint("Drag to look around · Tap " + species.launch, 2.7);
      if (river) audio.splash();
      guide.landed(a.site, a.drink, false, position, heading);
    }
  }
  function physics(dt) {
    guide.step(dt, onFoot(), powering(), !!approach, velocity);
    if (!settings.living) roamTime += dt;
    clock += dt;
    if (called !== -Infinity) answer();
    if (clock > hintUntil && $("hint").textContent) $("hint").textContent = "";
    let x = clamp(
      steer * settings.sensitivity +
        Number(keys.has("KeyD") || keys.has("ArrowRight")) -
        Number(keys.has("KeyA") || keys.has("ArrowLeft")),
      -1,
      1,
    );
    let y = clamp(
      lift * settings.sensitivity +
        Number(keys.has("KeyW") || keys.has("ArrowUp")) -
        Number(keys.has("KeyS") || keys.has("ArrowDown")),
      -1,
      1,
    );
    if (lesson) {
      if (!onFoot() && !approach && Math.abs(x) > 0.18) lesson.turned = true;
      if (river && (position.distanceToSquared(lesson.start) > 0.16 || Math.abs(y) > 0.18))
        lesson.paddled = true;
    }
    if (river && onFoot()) {
      const next = guide.swim(dt, position, heading, x, y);
      heading = next.h;
      velocity = river.speed;
      if (next.air) {
        ({ velocity, rise, boost } = controls.launch());
        state = "Flying";
        yawDrag = tilt = 0;
        usedLook = false;
        hint("Hold to climb · Release to glide", 2);
      } else state = next.state;
      if (viewId === null && (velocity > 0.3 || state === "Water run")) {
        yawDrag = smooth(yawDrag, 0, 5, dt);
        tilt = smooth(tilt, 0, 5, dt);
      }
      return;
    }
    if (onFoot()) {
      heading += x * dt * 1.65;
      tilt = clamp(tilt + y * dt, -0.98, 0.86);
      return;
    }
    if (viewId === null) {
      yawDrag = smooth(yawDrag, 0, 4, dt);
      tilt = smooth(tilt, 0, 4, dt);
    }
    if (approach) {
      follow(dt);
      return;
    }
    const { x: X, y: Y, z: Z } = position;
    const course = guide.steering(Math.abs(x) > 0.08);
    if (course) {
      const angle = delta(atan2(course.x - X, Z - course.z) - heading);
      x = clamp(angle * 1.6, -1, 1);
    }
    if (!turnBack && margin(X + sin(heading) * 9, Z - cos(heading) * 9) < 2) {
      turnBack = true;
      hint("Turning back into the park", 2.2);
    }
    if (turnBack) {
      const home = X > 370 ? [331, 268] : Z > 177 ? [270, 241] : [230, 125];
      const a = delta(atan2(home[0] - X, Z - home[1]) - heading);
      if (Math.abs(a) < 0.32) turnBack = false;
      else x = clamp(a * 2, -1, 1);
    }
    boost = Math.max(0, boost - dt);
    const flapNow = powering();
    state = flapNow ? "Flying" : y < -0.35 ? "Diving" : "Gliding";
    let yawRate;
    [velocity, rise, roll, yawRate] = controls.step(
      dt,
      x,
      y,
      flapNow,
      velocity,
      rise,
      roll,
      turnBack,
    );
    // Lower powered climb for a tired animal. Retain clearance and a safe approach.
    if (guide.tired && flapNow && rise > 0) rise = Math.min(rise, 1.4);
    heading += yawRate * dt;
    let U = X + sin(heading) * velocity * dt,
      W = Z - cos(heading) * velocity * dt;
    if (margin(U, W) < 0) {
      U = X;
      W = Z;
    }
    let altitude = Y + rise * dt;
    // Clearance assistance anticipates rising terrain, the two heritage buildings and deck.
    for (let i = 0; i <= 18; i++) {
      const px = U + sin(heading) * i,
        pz = W - cos(heading) * i;
      const req = Math.max(obstacle(px, pz), H(px, pz), -0.4) + 0.56 - i * 0.69;
      if (
        req > altitude &&
        req > Y &&
        !(river && rise > 0 && Y < 0.04 && req <= riverLevel + 0.57) &&
        !(i === 0 && Y - H(X, Z) < 0.55 && rise > 0)
      ) {
        altitude = Math.max(altitude, Math.min(req, Y + dt * 7.4));
        rise = Math.max(0, rise);
      }
    }
    // Slide around stems while allowing a pass through soft foliage.
    for (const t of trees) {
      const a = U - t.x,
        b = W - t.z;
      if (Math.abs(a) > 2 || Math.abs(b) > 2 || Y > t.y + 10 * t.scale) continue;
      const r = (t.kind === 2 ? 0.79 : 0.55) * t.scale + 0.27,
        d = hypot(a, b);
      if (d < r && d > 0.0001) {
        U = t.x + (r * a) / d;
        W = t.z + (r * b) / d;
      }
    }
    const ground = H(U, W),
      rock = obstacle(U, W);
    if (river && !flapNow && y < -0.5 && altitude < 0.44 && ground < -0.55 && rock === -Infinity) {
      descend(false);
      return;
    }
    // Take-off starts at the water plane. Ease into the airborne floor
    // using vertical speed instead of stepping up to the normal glide height.
    const min =
      river && rise > 0 && Y < 0.04 && ground < riverLevel && rock === -Infinity
        ? riverLevel
        : rise > 0 && Y - H(X, Z) < 0.55
          ? Math.max(ground, rock, 0.04)
          : Math.max(ground + 0.31, rock + 0.22, 0.04);
    position.set(U, clamp(altitude, min, 51), W);
    if (position.y >= 51) {
      rise = Math.min(0, rise);
      if (clock > hintUntil) hint("At the top of the flight area", 2);
    }
    if (
      !flapNow &&
      species.movement.includes("land") &&
      position.y - ground <= 0.32 &&
      ground > -0.12 &&
      rock === -Infinity &&
      y < -0.5
    ) {
      descend(false);
    }
    pitch = smooth(pitch, clamp(atan2(rise, velocity) * 0.7, -0.42, 0.43), 5, dt);
  }
  const shadowMap = document.createElement("canvas");
  shadowMap.width = shadowMap.height = 64;
  const ctx = shadowMap.getContext("2d"),
    shade = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  shade.addColorStop(0, "#101b12");
  shade.addColorStop(1, "#101b1200");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 64, 64);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shadowMap),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -PI / 2;
  scene.add(shadow);
  function draw(dt) {
    const rest = onFoot(),
      { x, y, z } = position,
      flapping = powering();
    const ground = H(x, z),
      clearance = y - Math.max(-0.4, ground);
    const flare =
      approach && state !== "Skimming" ? ease(clamp((approach.t - 0.69) / 0.31, 0, 1)) : 0;
    restBlend = smooth(restBlend, rest ? 1 : flare, 9, dt);
    if (juvenileStory && juvenileStory.stage !== "Juvenile") {
      // Independence happens on a feeding branch, at the story's time skip.
      juvenileStory = null;
      bot.root.visible = false;
      bot = animalRig(park, species, false);
      bot.pose(1, clock, true, false, 0, 0, 0, first);
    }
    bot.root.position.copy(position);
    if (river && (Math.abs(velocity) > 0.08 || state === "Water run")) gripOffset = 0;
    const offset = rest ? gripOffset : branchAngle(approach?.site);
    orbit = smooth(orbit, (rest ? 1 : flare) * offset, 9, dt);
    const planted = state === "Perched";
    const targetAngle = (rest ? 1 : flare) * (lens.yaw + offset);
    const turn = planted ? heading - perchHeading : 0;
    if (river) stance = 0;
    else if (species.id !== "cockatoo") stance = smooth(stance, targetAngle, rest ? 7 : 14, dt);
    else if (planted) stance = targetAngle + turn;
    else stance += delta(targetAngle - stance) * (1 - exp(-dt * 14));
    bot.root.rotation.y = -heading + stance;
    bot.pose(
      dt,
      clock,
      rest,
      flapping || !!(approach && rise > 1),
      flare,
      roll,
      pitch,
      first,
      state === "Landed",
      river || (social() ? Math.max(0, 1 - Math.abs(clock - called - 0.25) / 0.36) : 0),
    );
    if (social() && species.id === "fox")
      bot.head.rotation.x += 0.26 * Math.max(0, 1 - Math.abs(clock - called - 0.25) / 0.36);
    if (river && guide.young) {
      if (!chick) {
        chick = bot.duckling();
        scene.add(chick);
      }
      bot.root.visible = false;
      chick.visible = !first;
      chick.position.copy(position);
      chick.position.y += 0.004 * sin(clock * 5);
      chick.rotation.set(-0.93 * river.dip, -heading, -0.07 * river.turn, "YXZ");
    } else if (chick) chick.visible = false;
    if (guide.feeding) species.feedPose(bot, guide.feeding);
    shadow.visible = !river && ground > -0.23 && clearance < 5;
    if (shadow.visible) {
      shadow.position.set(x, ground + 0.013, z);
      shadow.scale.setScalar((rest ? 0.48 : 0.85) + clearance * 0.2);
      shadow.material.opacity = 0.52 / (1 + clearance);
    }
    chaseYaw += delta(heading - chaseYaw) * (1 - exp(-dt * (first ? 40 : 7)));
    // Frame the whole branch from its nearest broad side, leaving manual
    // look and the launch bearing independent of the social camera.
    const groupView = together && !first && clock - grippedAt > 0.5;
    if (groupView) {
      const angle = atan2(branch.out.z, branch.out.x) - (perchHeading - gripOffset);
      frameTurn = smooth(frameTurn, angle - Math.PI * Math.round(angle / Math.PI), 4.5, dt);
    }
    const a = (first ? heading : chaseYaw - orbit + frameTurn) + yawDrag;
    // Frame both animals on a shared branch, then ease back to the player on departure.
    const shared = rest && !first && guide.familyBranch;
    const blend = 1 - exp(-dt * 7);
    familyOffset.multiplyScalar(1 - blend);
    if (shared) familyOffset.addScaledVector(shared.out, -0.205 * blend);
    const dist = rest
      ? groupView
        ? Math.max(1.22, 0.61 * camera.projectionMatrix.elements[0])
        : guide.escorting
        ? 1.92
        : river && guide.young ? 0.58 : lens.close * (shared ? 1.34 : 1)
      : Math.max(lens.chase, (lens.chase * 0.86) / Math.min(1, camera.aspect * 1.16));
    // Ease into the landing view. Keep the full distance for the inverted grip
    // so the hanging branch stays above the lens as the body rotates.
    const landingZoom = rest || species.grip < 0 ? 0 : flare * 0.42;
    chaseDist = smooth(chaseDist, T.MathUtils.lerp(dist, lens.close, landingZoom), 3.6, dt);
    const airHeight = species.grip < 0 ? 0.115 : 0.228;
    const sway = settings.reduced ? 0 : 1;
    aim.set(x, y + T.MathUtils.lerp(airHeight, river && guide.young ? 0.045 : lens.centre, restBlend), z);
    if (first) {
      const beat = !sway ? 0 : river && rest
        ? 0.005 * sin(clock * 3.25) - 0.066 * river.dip
        : flapping ? sin(clock * 19) * 0.007 : 0;
      camera.position.set(x, y + T.MathUtils.lerp(airHeight, river && guide.young ? 0.094 : lens.eye, restBlend) + beat, z);
      camera.rotation.set(
        tilt + (rest ? -0.14 : pitch * (sway ? 0.78 : 0.38) - 0.14),
        -a,
        roll * 0.36 * sway,
        "YXZ",
      );
    } else {
      aim.add(familyOffset);
      const slope = clamp(
        T.MathUtils.lerp(
          species.grip < 0 ? 0.43 : 0.355,
          guide.escorting ? 0.39 : river ? 0.23 : species.id === "cockatoo" ? 0.036 : 0.12,
          restBlend,
        ) -
          tilt -
          pitch * (sway ? 0.58 : 0.27),
        -0.94,
        1.17,
      );
      desired
        .set(-sin(a) * cos(slope), sin(slope), cos(a) * cos(slope))
        .multiplyScalar(chaseDist)
        .add(aim);
      if (species.grip < 0) {
        const release = 1 - ease(clamp((clock - droppedAt - 0.32) / 0.34, 0, 1));
        desired.y = T.MathUtils.lerp(desired.y, Math.min(desired.y, y - 0.09), release);
        // The inner branch slopes down from the grip point. Stay below
        // it while the camera completes the turn into the resting view.
        const arriving = approach
          ? ease(clamp((approach.t - 0.55) / 0.3, 0, 1))
          : rest
            ? 1 - ease(clamp((clock - grippedAt) / 0.5, 0, 1))
            : 0;
        desired.y = T.MathUtils.lerp(desired.y, Math.min(desired.y, y - 0.64), arriving);
      }
      desired.y = Math.max(
        desired.y,
        H(desired.x, desired.z) + 0.22,
        river ? riverLevel + 0.12 : -Infinity,
      );
      // Obstructions pull the lens in immediately. Ease out when a trunk clears
      // the sight line. A mid-path ground test also catches the crest of a bank.
      let sight = 1;
      for (let j = 1; j <= 8; j++) {
        const t = j / 8,
          px = x + (desired.x - x) * t,
          pz = z + (desired.z - z) * t,
          py = aim.y + (desired.y - aim.y) * t;
        if (
          py < H(px, pz) + 0.06 ||
          (!(river && rest) && py < obstacle(px, pz)) ||
          trees.some(
            (q) =>
              Math.abs(q.x - px) < 1.2 &&
              Math.abs(q.z - pz) < 1.2 &&
              py < q.y + 9 * q.scale &&
              hypot(px - q.x, pz - q.z) < 0.53 * q.scale,
          )
        ) {
          sight = Math.max(0.32, t - 0.14);
          break;
        }
      }
      freeSight = Math.min(sight, smooth(freeSight, sight, settings.reduced ? 4 : 7.5, dt));
      camera.position.copy(aim).lerp(desired, freeSight);
      aim.y += rest ? 0.02 : 0.055;
      camera.lookAt(aim);
      camera.rotateZ(roll * 0.19 * sway);
    }
    camera.updateMatrixWorld();
    park.updateLight(clock);
    guide.update(
      position,
      heading + (rest && usedLook ? yawDrag - (first ? 0 : orbit) : 0),
      rest,
      approach,
      dt,
      heading,
    );
    if (!settings.living) {
      park.ecosystem.roam(position, dt, roamTime, $("light").value);
      riverFamilies ??= swimmingFamilies(park);
      riverFamilies.draw(position, roamTime, !!river);
      if (!river) {
        if (rest && !together) roamFlocks.get(species.id)?.hide();
        else {
          if (!roamFlocks.has(species.id)) roamFlocks.set(species.id, makeRoamFlock(park, species.id));
          const flock = roamFlocks.get(species.id);
          if (together) {
            const facing = atan2(-branch.out.z, branch.out.x);
            const yaw = facing + Math.PI * Math.round((lens.yaw + gripOffset - perchHeading - facing) / Math.PI);
            if (flock.perch(dt, branch, species, yaw, clock - called) && !settled) {
              settled = true;
              hint(species.id === "fox" ? "Roosting together" : "Perched together", 2);
            }
          } else {
            const landing = approach && state !== "Skimming" ? approach.t : 0;
            flock.fly(dt, position, heading, roll, pitch, flapping, first, landing, clock - called);
          }
        }
      }
    }
    renderer.render(scene, camera);
    audio.tick(Math.abs(velocity), flapping || state === "Water run",
      (river && rest) || (position.z < 140 && position.y < 6 && H(position.x,position.z) < -0.4),
      guide.gust, park.ecosystem?.nearby, park.ecosystem?.night ?? ($("light").value !== "day"));
    updateHud(rest, river ? y - Math.max(ground, riverLevel) : clearance);
    if (lesson) coach(rest);
  }
  function updateHud(rest, h) {
    const status = $("state").querySelector("strong");
    if (status.textContent !== state) {
      status.textContent = state;
      flap.querySelector("span").textContent = rest ? species.launch : "Flap";
      $("hud").dataset.state = state;
    }
    const altitudeText = Math.max(0,h).toFixed(1), speedText = String(Math.round(velocity * 3.6));
    if ($("alt").textContent !== altitudeText) $("alt").textContent = altitudeText;
    if ($("vel").textContent !== speedText) $("vel").textContent = speedText;
    const movable = !rest && !approach;
    callButton.hidden = !social() || !!approach;
    const blockLaunch = !!river && !guide.canLaunch();
    if (flap.hidden !== blockLaunch) flap.hidden = blockLaunch;
    land.hidden = !movable;
    perch.hidden = river || !movable;
    if (state === "Water run") flap.querySelector("span").textContent = "Hold";
    focus = movable && !river ? guide.branch || nearest() : null;
    perch.classList.toggle("far", !focus);
    marker.hidden = true;
    if (focus) {
      const d = position.distanceTo(focus.pos);
      projection.copy(focus.pos);
      projection.y += species.grip < 0 ? -0.25 : 0.27;
      projection.project(camera);
      const left = (innerWidth * (1 + projection.x)) / 2,
        top = (innerHeight * (1 - projection.y)) / 2;
      if (
        projection.z < 1 &&
        projection.z > 0 &&
        left > 30 &&
        left < innerWidth - 30 &&
        top > (settings.living && innerWidth < 670 ? 155 : 90) &&
        top < innerHeight - 86 &&
        (left > 155 || top < innerHeight - 190) &&
        (left < innerWidth - 185 || top < innerHeight - 210) &&
        d > 3.2
      ) {
        marker.hidden = false;
        marker.style.transform = "translate(" + (left - 22) + "px," + (top - 22) + "px)";
        marker.querySelector("span").textContent = Math.round(d) + " m";
      }
    }
  }
  // Each lesson observes play. It never takes control of steering or commits a
  // landing. Players can discover actions out of order or skip the whole lesson.
  let lesson;
  function startLesson(enabled) {
    lesson = null;
    $("lesson").hidden = true;
    if (!enabled || settings.lessons & introductions[species.id]) return;
    lesson = { launched: false, meals: book[species.id].meals, start: position.clone() };
    $("lesson").hidden = false;
    $("hint").textContent = "";
  }
  function endLesson(message) {
    settings.lessons |= introductions[species.id];
    lesson = null;
    $("lesson").hidden = true;
    hint(message, 4);
    save();
  }
  $("skipLesson").onclick = () => endLesson("Explore at your own pace");
  function coach(rest) {
    const fox = species.id === "fox";
    const label = $("instruction");
    const looked = usedLook || first || Math.abs(tilt) > 0.12;
    let line;
    if (river) {
      if (book.duck.meals > lesson.meals) {
        endLesson("First meal · Guide the ducklings to another patch");
        return;
      }
      if (!rest) line = "Land on the river to find food";
      else if (state === "Dabbling") line = "Tail up, bill down…";
      else if (!lesson.paddled && !looked) line = "Drag the river to look around";
      else if (!lesson.paddled) line = "Push the stick forward to paddle";
      else line = $("cue").classList.contains("ready") ? "Tap Dabble to feed" : "Tap Plants to paddle to food";
    } else if (rest) {
      if (lesson.launched && lesson.turned && lesson.glided && state === species.rest) {
        endLesson(fox ? "Safe at the roost · Your first return" : "First flight complete · A perfect grip");
        return;
      }
      line = !looked && !lesson.launched ? "Drag the scenery to look around"
        : fox ? "Tap Drop to unfold your wings" : "Tap Take off to leave the branch";
    } else if (approach) {
      line = fox ? "Feet up for the grip" : "Wings wide for landing";
    } else {
      lesson.launched = true;
      if (state === "Gliding") lesson.glided = true;
      line = !lesson.turned ? "Move the stick sideways to turn"
        : !lesson.glided ? "Release Flap to glide"
        : !focus ? (fox ? "Tap Return to find a roost" : "Follow the food arrow towards a tree")
        : (fox ? "Tap Hang to grip a branch" : "Tap Perch to land on a branch");
    }
    if (label.textContent !== line) label.textContent = line;
  }
  function clearStick() {
    stickId = null;
    steer = lift = 0;
    nub.style.transform = "";
  }
  function clearFlap() {
    flapId = null;
    flap.classList.remove("held");
  }
  function release() {
    clearStick();
    clearFlap();
    keys.clear();
    viewId = null;
  }
  document.addEventListener("ronin:input-reset", release);
  function pointer(el, start, move, end) {
    el.onpointerdown = (e) => {
      if (!running || e.button !== 0) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      start(e);
    };
    el.onpointermove = move;
    el.onpointercancel = el.onpointerup = el.onlostpointercapture = end;
  }
  function adjust(e) {
    if (stickId !== e.pointerId) return;
    const b = stick.getBoundingClientRect();
    const x = e.clientX - b.left - b.width / 2,
      y = e.clientY - b.top - b.height / 2;
    const r = (b.width - 28) * 0.38,
      k = Math.max(r, hypot(x, y));
    steer = x / k;
    lift = -y / k;
    nub.style.transform = "translate(" + r * steer + "px," + -r * lift + "px)";
  }
  pointer(
    stick,
    (e) => {
      stickId = e.pointerId;
      adjust(e);
    },
    adjust,
    (e) => {
      if (stickId === e.pointerId) clearStick();
    },
  );
  pointer(
    flap,
    (e) => {
      flapId = e.pointerId;
      launch();
      flap.classList.add("held");
    },
    null,
    (e) => {
      if (flapId === e.pointerId) clearFlap();
    },
  );
  flap.onclick = (e) => {
    if (e.detail === 0) launch();
  };
  pointer(
    canvas,
    (e) => {
      viewId = e.pointerId;
      px = e.clientX;
      py = e.clientY;
    },
    (e) => {
      if (viewId !== e.pointerId) return;
      yawDrag -= (e.clientX - px) * 0.007 * settings.sensitivity;
      tilt = clamp(tilt + (e.clientY - py) * 0.006, -1, 0.88);
      px = e.clientX;
      py = e.clientY;
      usedLook = true;
    },
    (e) => {
      if (e.pointerId === viewId) viewId = null;
    },
  );
  // Mobile browsers can suppress the click after a two-finger gesture.
  // Act on touch release, then ignore that gesture's compatibility click.
  function action(button, fn) {
    let handled = false;
    button.onpointerdown = () => {
      handled = false;
    };
    button.onpointerup = (e) => {
      if (!running || e.pointerType !== "touch") return;
      handled = true;
      fn();
    };
    button.onclick = (e) => {
      if (running && (!handled || e.detail === 0)) fn();
    };
  }
  function interact() {
    if (social()) return callFlock();
    const dest = guide.interact(onFoot(), approach);
    if (!dest) return;
    if (dest.launch) launch();
    else if (dest.face) {
      heading = atan2(dest.face.x - position.x, position.z - dest.face.z);
      yawDrag = tilt = 0;
      usedLook = false;
      hint("Facing target · Tap " + species.launch);
    } else descend(true, dest);
  }
  for (const key of ["food", "water", "energy"]) action($(key), () => guide.track(key));
  action($("cue"), interact);
  action(callButton, callFlock);
  action($("chapter"), guide.focusGoal);
  action($("sleep"), () => guide.restHere());
  action($("camera"), view);
  action(land, () => descend(false));
  action(perch, () => descend(true));
  action(marker, () => descend(true));
  window.addEventListener("keydown", (e) => {
    if (!running || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === "KeyE") interact();
    if (e.code === "KeyG") guide.focusGoal();
    if (e.code === "KeyR") guide.restHere();
    if (/^Digit[123]$/.test(e.code))
      guide.track(["food", "water", "energy"][+e.code.slice(-1) - 1]);
    if (e.code === "KeyC") view();
    if (e.code === "KeyP") descend(true);
    if (e.code === "KeyL") descend(false);
    if (e.code === "Space") launch();
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  const gl = renderer.getContext();
  function tick(now) {
    // A frame can arrive between GPU loss and the queued webglcontextlost
    // event. Don't advance the simulation or compile shaders on a lost GL.
    if (!running || gl.isContextLost()) return;
    const dt = clamp((now - then) * 0.001, 0.001, 0.1);
    then = now;
    // Equal steps avoid dividing by a floating-point remainder during approach.
    const steps = Math.ceil(dt * 60);
    for (let i = 0; i < steps && running; i++) physics(dt / steps);
    try {
      draw(dt);
    } catch (error) {
      // r128 may request shader logs after the GPU drops mid-draw.
      if (gl.isContextLost()) return;
      throw error;
    }
    if (running) raf = requestAnimationFrame(tick);
  }
  function run() {
    if (running) return;
    running = true;
    then = performance.now();
    tick(then);
  }
  function stop() {
    running = false;
    release();
    cancelAnimationFrame(raf);
  }
  function drawMap() {
    park.map($("map"), position, heading, guide.markMap, !!river);
  }
  return { run, stop, reset, select, drawMap };
}
