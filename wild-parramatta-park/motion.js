// Position is the foot contact point. Heading is clockwise from geographic north.
// A cached first-release title may request this file during a worker update.
function flight(park, audio, trail = { advance() {} }) {
  const { scene, camera, renderer, nature, H, perches, trees, obstacle } = park;
  const T = THREE,
    V = T.Vector3,
    { PI, sin, cos, atan2, hypot, exp } = Math;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const ease = (t) => t * t * (3 - 2 * t);
  const smooth = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
  const delta = (a) => atan2(sin(a), cos(a));
  const bot = cockatoo(scene);
  const position = new V(),
    desired = new V(),
    aim = new V(),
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
  const onFoot = () => state === "Perched" || state === "Landed";
  const powering = () =>
    !approach && !onFoot() && (flapId !== null || keys.has("Space") || boost > 0);
  function hint(s, seconds = 3) {
    $("hint").textContent = s;
    hintUntil = clock + seconds;
  }
  function reset(site) {
    const p = perches[site];
    position.copy(p.pos);
    heading = chaseYaw = p.yaw;
    stance = 1.18;
    state = "Perched";
    yawDrag = tilt = pitch = roll = velocity = rise = boost = 0;
    turnBack = false;
    usedLook = false;
    approach = null;
    focus = null;
    chaseDist = 0.87;
    if (trail.goal) {
      const target = trail.goal.pos;
      heading = chaseYaw = atan2(target.x - position.x, position.z - target.z);
      hint("");
    } else
      hint(
        ["Old Government House", "Parramatta River", "George Street Gatehouse"][site] +
          " · Hold to take off",
        5,
      );
    bot.pose(1, clock, true, false, 0, 0, 0, first);
  }
  function launch() {
    if (onFoot() || approach) {
      if (onFoot()) {
        velocity = 5.8;
        rise = 4.3;
        if (usedLook) heading += yawDrag;
        chaseYaw = heading;
        yawDrag = 0;
        tilt = 0;
        hint("Release to glide · Drag left stick to steer", 3.5);
      }
      approach = null;
      state = "Flying";
    }
    boost = 0.43;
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
  function margin(x, z) {
    return Math.min(x - 121, 517 - x, z - 31, 351 - z, (z - 0.73 * (x - 284) - 33) * 0.81);
  }
  function nearest() {
    const target = trail.goal?.site;
    if (target) return position.distanceTo(target.pos) <= 48 ? target : null;
    let best = Infinity,
      found = null;
    for (const p of perches) {
      const d = position.distanceTo(p.pos);
      if (d > 48) continue;
      const angle = delta(atan2(p.pos.x - position.x, position.z - p.pos.z) - heading - yawDrag);
      const score = d * (1.2 - 0.71 * cos(angle)) + (d < 5 ? 13 : 0);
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
  function descend(branch) {
    if (onFoot() || approach) return;
    const site = branch ? focus : null;
    const to = branch ? site?.pos : groundSite();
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
    const arc = Math.min(1.85, len * 0.11),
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
      site,
      path,
      profile,
      t: 0,
      duration: Math.max(1.17, len / 10 + 0.65, (2 * peak - start.y - to.y) / 6.7),
    };
    state = site ? "Perching" : "Landing";
    roll = 0;
    boost = 0;
    clearFlap();
    hint("Flap to cancel", 1.3);
  }
  function follow(dt) {
    const a = approach;
    a.t = Math.min(1, a.t + dt / a.duration);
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
      state = a.site ? "Perched" : "Landed";
      position.copy(a.path.v2);
      approach = null;
      velocity = rise = pitch = 0;
      if (a.site) heading = a.site.yaw;
      yawDrag = tilt = 0;
      usedLook = false;
      hint("Drag to look around · Tap to take off", 2.7);
    }
  }
  function physics(dt) {
    move(dt);
    trail.advance(dt, position, state);
  }
  function move(dt) {
    clock += dt;
    if (clock > hintUntil && $("hint").textContent) $("hint").textContent = "";
    let x = clamp(
      steer +
        Number(keys.has("KeyD") || keys.has("ArrowRight")) -
        Number(keys.has("KeyA") || keys.has("ArrowLeft")),
      -1,
      1,
    );
    let y = clamp(
      lift +
        Number(keys.has("KeyW") || keys.has("ArrowUp")) -
        Number(keys.has("KeyS") || keys.has("ArrowDown")),
      -1,
      1,
    );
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
    // The trim speed increases in a dive. Pulling up exchanges airspeed for a brief climb.
    velocity = smooth(velocity, (flapNow ? 11.7 : 9.6) - y * 4.25, 1.65, dt);
    const vy = flapNow
      ? 4.25 + y * 3.8
      : -1.26 + y * (y < 0 ? 5.9 : 1.16 + Math.max(0, velocity - 6) * 0.61);
    rise = smooth(rise, vy, 2.75, dt);
    roll = smooth(roll, -x * 0.71, 5, dt);
    heading -= roll * (turnBack ? 2.67 : 1.74) * dt;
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
      if (req > altitude && req > Y && !(i === 0 && Y - H(X, Z) < 0.55 && rise > 0)) {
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
    const min =
      rise > 0 && Y - H(X, Z) < 0.55
        ? Math.max(ground, rock, 0.04)
        : Math.max(ground + 0.31, rock + 0.22, 0.04);
    position.set(U, clamp(altitude, min, 51), W);
    if (position.y >= 51) {
      rise = Math.min(0, rise);
      if (clock > hintUntil) hint("At the top of the flight area", 2);
    }
    if (
      !flapNow &&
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
    const flare = approach ? ease(clamp((approach.t - 0.73) / 0.27, 0, 1)) : 0;
    bot.root.position.copy(position);
    stance = smooth(stance, rest ? 1.18 : 0, rest ? 7 : 14, dt);
    bot.root.rotation.y = -heading + stance;
    bot.pose(dt, clock, rest, flapping || !!(approach && rise > 1), flare, roll, pitch, first);
    shadow.visible = ground > -0.23 && clearance < 5;
    if (shadow.visible) {
      shadow.position.set(x, ground + 0.013, z);
      shadow.scale.setScalar((rest ? 0.48 : 0.85) + clearance * 0.2);
      shadow.material.opacity = 0.52 / (1 + clearance);
    }
    chaseYaw += delta(heading - chaseYaw) * (1 - exp(-dt * (first ? 40 : 7)));
    const a = (first ? heading : chaseYaw) + yawDrag;
    const dist = rest ? 0.87 : Math.max(1.38, 1.18 / Math.min(1, camera.aspect * 1.16));
    chaseDist = smooth(chaseDist, dist, 3.6, dt);
    aim.set(x, y + (rest ? 0.183 : 0.228), z);
    if (first) {
      const beat = flapping ? sin(clock * 19) * 0.012 : 0;
      camera.position.set(x, y + (rest ? 0.31 : 0.23) + beat, z);
      camera.rotation.set(tilt + (rest ? -0.14 : pitch * 0.78 - 0.14), -a, roll * 0.36, "YXZ");
    } else {
      const slope = clamp((rest ? 0.12 : 0.355) - tilt - pitch * 0.58, -0.94, 1.17);
      desired
        .set(-sin(a) * cos(slope), sin(slope), cos(a) * cos(slope))
        .multiplyScalar(chaseDist)
        .add(aim);
      desired.y = Math.max(desired.y, H(desired.x, desired.z) + 0.22);
      // Pull the chase camera in when a trunk or building interrupts the view.
      for (let j = 1; j <= 8; j++) {
        const t = j / 8,
          px = x + (desired.x - x) * t,
          pz = z + (desired.z - z) * t,
          py = aim.y + (desired.y - aim.y) * t;
        if (
          py < obstacle(px, pz) ||
          trees.some(
            (q) =>
              Math.abs(q.x - px) < 1.2 &&
              Math.abs(q.z - pz) < 1.2 &&
              py < q.y + 9 * q.scale &&
              hypot(px - q.x, pz - q.z) < 0.53 * q.scale,
          )
        ) {
          desired.lerp(aim, 1 - Math.max(0.32, t - 0.14));
          break;
        }
      }
      camera.position.copy(desired);
      aim.y += rest ? 0.02 : 0.055;
      camera.lookAt(aim);
      camera.rotateZ(roll * 0.19);
    }
    camera.updateMatrixWorld();
    nature.update(camera, false, false, clock);
    renderer.render(scene, camera);
    audio.tick(velocity, flapping);
    updateHud(rest, clearance);
  }
  function updateHud(rest, h) {
    const status = $("state").querySelector("strong");
    if (status.textContent !== state) {
      status.textContent = state;
      flap.querySelector("span").textContent = rest ? "Take off" : "Flap";
      $("hud").dataset.state = state;
    }
    $("alt").textContent = Math.max(0, h).toFixed(1);
    $("vel").textContent = Math.round(velocity * 3.6);
    const movable = !rest && !approach;
    land.hidden = perch.hidden = !movable;
    focus = movable ? nearest() : null;
    perch.classList.toggle("far", !focus);
    marker.hidden = true;
    if (trail.goal) {
      trail.guide(position, heading + (rest && usedLook ? yawDrag : 0), state, camera, !!focus);
    }
    if (focus && (!trail.goal || trail.goal.site)) {
      const d = position.distanceTo(focus.pos);
      projection.copy(focus.pos);
      projection.y += 0.27;
      projection.project(camera);
      const left = (innerWidth * (1 + projection.x)) / 2,
        top = (innerHeight * (1 - projection.y)) / 2;
      if (
        projection.z < 1 &&
        projection.z > 0 &&
        left > 30 &&
        left < innerWidth - 30 &&
        top > (trail.goal && innerWidth < 680 ? 180 : 100) &&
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
      yawDrag -= (e.clientX - px) * 0.007;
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
  action($("camera"), view);
  action(land, () => descend(false));
  action(perch, () => descend(true));
  action(marker, () => descend(true));
  window.addEventListener("keydown", (e) => {
    if (!running || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === "KeyC") view();
    if (e.code === "KeyP") descend(true);
    if (e.code === "KeyL") descend(false);
    if (e.code === "Space") launch();
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  function tick(now) {
    if (!running) return;
    const dt = clamp((now - then) * 0.001, 0.001, 0.1);
    then = now;
    // Equal steps avoid dividing by a floating-point remainder during approach.
    const steps = Math.ceil(dt * 60);
    for (let i = 0; i < steps && running; i++) physics(dt / steps);
    draw(dt);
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
  return { run, stop, reset };
}
