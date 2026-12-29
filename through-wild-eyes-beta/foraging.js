// Resources attach to authored branch tips. One instanced mesh for pods,
// berries, figs, filaments and stems. Refresh only when availability changes.
function forageMesh(park) {
  const T = THREE;
  const mesh = new T.InstancedMesh(
    new T.SphereGeometry(1, 7, 5),
    new T.MeshLambertMaterial({ emissive: 0x0d0803 }),
    1024,
  );
  mesh.frustumCulled = false;
  mesh.visible = false;
  park.scene.add(mesh);
  const part = new T.Object3D(),
    tint = new T.Color();
  const up = new T.Vector3(0, 1, 0);
  let count = 0;
  function draw(pos, scale, color, axis = up) {
    part.position.copy(pos);
    part.scale.set(...scale);
    part.quaternion.setFromUnitVectors(up, axis);
    part.updateMatrix();
    mesh.setMatrixAt(count, part.matrix);
    mesh.setColorAt(count++, tint.setHex(color).convertSRGBToLinear());
  }
  function stem(a, b, r, color) {
    const axis = b.clone().sub(a);
    draw(a.clone().lerp(b, 0.5), [r, axis.length() * 0.53, r], color, axis.normalize());
  }
  return function update(sites) {
    count = 0;
    for (const site of sites) {
      const p = park.perches[site.id],
        type = foodTypes[site.kind],
        fox = site.kind === "nectar" || site.kind === "fruit";
      // Place the spray to the side of the animal, clear of the grip.
      const anchor = p.pos.clone();
      anchor.y -= 0.048;
      const side = new T.Vector3(Math.cos(p.yaw), 0, Math.sin(p.yaw)).multiplyScalar(-1);
      const end = anchor.clone().addScaledVector(side, 0.148);
      end.y += fox ? -0.243 : 0.205;
      stem(anchor, end, 0.0042, 0x76553c);
      for (let j = 0; j < 3; j++) {
        const a = 1.97 * j + p.id;
        const dir = new T.Vector3(Math.sin(a), -0.48, Math.cos(a)).normalize();
        const origin = anchor.clone().lerp(end, 0.51 + 0.14 * j);
        draw(
          origin.addScaledVector(dir, 0.055),
          [0.014, 0.064, 0.003],
          j === 1 ? 0x5d8451 : 0x748b49,
          dir,
        );
      }
      for (let i = 0; i < 5; i++) {
        const a = i * 2.4,
          bud = end
            .clone()
            .add(new T.Vector3(0.046 * Math.cos(a), 0.033 * Math.sin(a), 0.038 * Math.sin(a * 2)));
        stem(end, bud, 0.0019, 0x849656);
        const pod = site.kind === "seed";
        const size = 0.019 + 0.003 * Math.sin(a * 2);
        const bloom = site.kind === "nectar";
        const fig = site.kind === "fruit";
        const hue = pod
          ? [0x9a6836, 0xb98439]
          : bloom
            ? [0xce607c, 0xde8698]
            : fig
              ? [0x734361, 0x93516a]
              : [type.color, 0x9d3024];
        draw(
          bud,
          bloom
            ? [0.012, 0.01, 0.012]
            : pod
              ? [0.016, 0.021, 0.016]
              : [size, size * (fig ? 1.23 : 0.97), size],
          hue[i % 2],
        );
        if (!pod && !bloom) {
          const eye = bud.clone();
          eye.y -= size * (fig ? 1.18 : 0.9);
          draw(eye, [0.005, 0.003, 0.005], 0x442826);
        }
        if (pod) {
          const rim = bud.clone();
          rim.y += 0.015;
          draw(rim, [0.021, 0.007, 0.021], 0xd59c60);
          rim.y += 0.004;
          draw(rim, [0.014, 0.004, 0.014], 0x5b3821);
        }
        if (site.kind === "nectar")
          for (let k = 0; k < 10; k++) {
            const f = 2.4 * k;
            const tip = bud
              .clone()
              .add(
                new T.Vector3(0.028 * Math.sin(f), -0.024 - (k % 3) * 0.009, 0.028 * Math.cos(f)),
              );
            stem(bud, tip, 0.0023, k % 2 ? 0xff9ead : 0xffc7c1);
            draw(tip, [0.0036, 0.0036, 0.0036], 0xffdc8a);
          }
      }
    }
    mesh.count = count;
    mesh.visible = count > 0;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
}

// Sample the southern shore on the rendered V2 height field. The water plane
// is at -0.4 m. Avoid the bridge and put skim points over submerged terrain.
function drinkingSites(park, skim) {
  return [168, 192, 228, 256]
    .map((x) => {
      let z = 165;
      while (z > 45 && park.H(x, z) > -0.4) z -= 0.2;
      z += skim ? -10 : 0.65;
      return { water: true, pos: new THREE.Vector3(x, skim ? -0.345 : park.H(x, z), z) };
    })
    .filter(
      ({ pos: p }) =>
        park.obstacle(p.x, p.z) === -Infinity &&
        (skim
          ? park.H(p.x, p.z) < -0.4
          : p.y > -0.4 &&
            !park.trees.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < 1.6 * t.scale)),
    );
}
function createGuide(park, sandbox, save, audio, completed, book, rescue) {
  let ecosystem,
    community,
    follow = false,
    richMeal = false;
  const rich = (site) => community && ecosystem.rich(site);
  let family,
    survival,
    efficiency,
    recovering = false;
  function goalCount() {
    const count = survival
      ? "Day " + (route.days + 1) + " · " + Math.ceil(route.health) + "♥"
      : route.index + 1 + "/" + route.steps.length;
    if ($("progress").textContent !== count) $("progress").textContent = count;
  }
  let world = sandbox,
    route,
    flock,
    assist = false,
    goalTarget = null;
  function focusGoal() {
    if (!route?.goal || feedTime) return;
    choose("goal");
    notify(route.goal.tip, 5);
  }
  function advance() {
    if (!route.goal) {
      save();
      queueMicrotask(completed);
      return;
    }
    setGoal();
    focusGoal();
    save();
  }
  function setGoal() {
    const goal = route.goal;
    goalTarget =
      goal.event === "drink"
        ? null
        : goal.event === "meal"
          ? forageSites.find((f) => f.id === goal.site)
          : park.perches[goal.site];
    goalCount();
    $("objective").textContent = route.label;
  }
  function event(kind, id) {
    const day = route?.days,
      stage = route?.stage;
    if (route?.advance(kind, id)) {
      if (kind === "call") book[species.id].calls++;
      advance();
      if (survival && route.days > day) {
        refresh();
        notify("Safe return · Day " + (route.days + 1) + " begins", 4);
      } else if (route.kind === "life" && stage !== route.stage)
        notify(route.stage + " · " + route.goal.title, 4);
    }
  }
  const cue = $("cue"),
    sleep = $("sleep"),
    direction = $("direction");
  const choices = ["food", "water", "energy"];
  let enabled = false,
    species,
    tracking,
    target,
    contact,
    available = [],
    visible = [],
    meshDirty = true,
    water = [],
    updateMesh;
  let elapsed = 0,
    feedTime = 0,
    saveTimer = 0,
    lastLightHour,
    notify,
    range = Infinity;
  let lastIcon,
    stateText = "";
  function choose(key) {
    assist = false;
    tracking = key;
    follow = false;
    $("food").classList.remove("following");
    $("chapter").setAttribute("aria-pressed", String(key === "goal"));
    target = null;
    for (const id of choices) $(id).setAttribute("aria-pressed", String(id === key));
  }
  function refresh() {
    if (lastLightHour !== world.hour) {
      park.setLight(world.light, world.hour);
      lastLightHour = world.hour;
    }
    meshDirty = true;
    if (community) {
      const wasRich = rich(target);
      const calm = !ecosystem.gust;
      ecosystem.update(world);
      if (calm && ecosystem.gust && !route) notify("Wind rising · Follow the flock to sheltered food", 4);
      if (world.minutes % 1440 === 1080 && !route && species.id === "fox")
        notify("Blossom opens · Carry pollen between trees", 4);
      if (follow && !feedTime && wasRich && ecosystem.movedFrom(target)) {
        notify("Footsteps nearby · The flock moved", 3);
      }
    }
    const next = forageSites.filter((f) => world.available(f));
    if (available.length !== next.length || next.some((s, i) => available[i] !== s)) {
      available = next;

      if (tracking === "food" && !next.includes(target)) target = null;
    }
    for (const id of choices) {
      const value = Math.round(world.animal[id]),
        button = $(id);
      const previous = button.querySelector("span");
      if (previous.textContent !== String(value)) previous.textContent = value;
      button.classList.toggle("low", value < 20);
      button.setAttribute(
        "aria-label",
        id +
          " " +
          value +
          " percent. Track " +
          (id === "energy"
            ? "resting branch"
            : id === "food" && tracking === "food" && !follow && available.some(rich)
              ? "a rich crop"
              : id),
      );
    }
    sleep.querySelector("span").textContent = world.active ? "Rest" : "Sleep";
  }
  function select(profile, live, hint, journey) {
    family?.(null);
    route = journey;
    recovering = false;
    survival = route?.kind === "survival";
    efficiency = 1;
    assist = false;
    world = route?.world || sandbox;
    goalTarget = null;
    lastIcon = null;
    stateText = "";
    $("chapter").hidden = !route;
    flock?.(0, null, 0, false, false);
    species = profile;
    enabled = live;
    ecosystem?.hide();
    community = live && (!route || survival);
    if (community) ecosystem = park.ecosystem ??= createEcosystem(park);
    notify = hint;
    elapsed = feedTime = saveTimer = 0;
    target = contact = lastLightHour = null;
    cue.hidden = $("needs").hidden = !live;
    sleep.hidden = true;
    if (!live) {
      updateMesh?.([]);
      available = visible = [];
      return species.start;
    }
    updateMesh ??= forageMesh(park);
    const branch = world.select(species);
    water = drinkingSites(park, species.movement.includes("skim"));
    if (route) setGoal();
    choose(route ? "goal" : "food");
    refresh();
    return branch;
  }
  function landed(site, drank = false, spawn = false) {
    if (site) book.visit(species.id, site.id, !spawn);
    if (!enabled) {
      save();
      return;
    }
    contact = site;
    assist = false;
    if (site) {
      meshDirty = true;
      world.visit(site.id);
      if (route) {
        if (site.id === route.goal?.site) choose("goal");
        else if (tracking === "food" && available.some((f) => f.id === site.id)) choose("food");
        if (!spawn) event("land", site.id);
      } else if (available.some((f) => f.id === site.id)) choose("food");
      else if (tracking === "energy") choose("energy");
    }
    if (drank) {
      world.drink();
      book[species.id].drinks++;
      choose(route ? "goal" : "food");
      refresh();
      notify("River water · Hydration restored");
      event("drink");
    }
    save();
  }
  function step(dt, rest, powered, approach, speed) {
    if (!rest && !powered && !approach) book[species.id].glide += speed * dt;
    if (!enabled || recovering) return;
    if (route?.tick(dt, rest, powered, approach, speed)) advance();
    elapsed += dt;
    if (!rest) {
      contact = null;
      feedTime = 0;
    }
    if (feedTime > 0) {
      feedTime = Math.max(0, feedTime - dt);
      if (!feedTime) {
        const previousPollen = world.animal.pollinated;
        const result = world.feed(contact.id, richMeal);
        notify(result ? result + (richMeal ? " · Rich crop" : "") : "This tree is resting");
        if (result) {
          book[species.id].meals++;
          if (world.animal.pollinated > previousPollen) book[species.id].pollen++;
          event("meal", contact.id);
          if (route && world.animal.pollinated > previousPollen)
            notify("Pollen delivered · " + route.goal.title, 4);
        }
        refresh();
        save();
      }
    }
    if (elapsed < 0.5) return;
    elapsed -= 0.5;
    const wasActive = world.active;
    const healthy = choices.filter((key) => world.animal[key] >= 20);
    if (route?.kind) efficiency = book.efficiency(species.id);
    if (survival) {
      const previous = route.weather,
        wasSecure = route.security > 20,
        wasHealthy = route.health > 30;
      const transition = route.minute(rest, powered, contact?.id, efficiency);
      if (transition === "rescue") {
        recovering = true;
        queueMicrotask(() => {
          if (recovering) rescue();
        });
        return;
      }
      if (transition === "redirect") advance();
      if (previous !== route.weather) notify(route.weather + " · " + route.conditions, 5);
      if (wasSecure && route.security <= 20) notify("Exposed · Find a branch to recover", 5);
      if (wasHealthy && route.health <= 30) notify("Low health · Refill empty needs and rest", 5);
      goalCount();
    } else world.step(rest, powered, 1, efficiency);
    if (wasActive !== world.active)
      notify(world.active ? "Time to forage" : "Sleep on a branch to skip ahead", 4);
    for (const id of healthy)
      if (world.animal[id] < 20) {
        if (!route) choose(id);
        notify(
          {
            food: "Hungry · Find food",
            water: "Thirsty · Follow the river marker",
            energy: "Tired · Rest in a tree",
          }[id],
          4,
        );
      }
    refresh();
    if (++saveTimer >= 20) {
      saveTimer = 0;
      save();
    }
  }
  function pos(t) {
    return t.pos || park.perches[t.id].pos;
  }
  function update(position, heading, rest, approach, dt, yaw) {
    if (!enabled) return;
    if (community) ecosystem.draw(position, dt, elapsed);
    if (route?.child && !family) family = familyActor(park);
    family?.(route, species, position, yaw, contact, rest, dt, approach);
    if (route?.flock && !flock) flock = makeFlock(park);
    flock?.(dt, position, yaw, rest, !!route?.flock);
    if (route?.goal) {
      if (route.goal.event === "glide" && $("objective").textContent !== route.label)
        $("objective").textContent = route.label;
      if (!goalTarget)
        goalTarget = water.reduce(
          (a, b) =>
            !a || position.distanceToSquared(b.pos) < position.distanceToSquared(a.pos) ? b : a,
          null,
        );
    }
    // Refresh proximity twice per second. Keep all resources available for
    // map and guidance, but draw the small fruit and flowers only up close.
    if (meshDirty) {
      const near = available.filter((site) => position.distanceToSquared(pos(site)) <= 24 * 24);
      if (near.length !== visible.length || near.some((s, i) => visible[i] !== s)) {
        visible = near;
        updateMesh(near);
      }
      meshDirty = false;
    }
    sleep.hidden = !rest || !contact || feedTime > 0;
    cue.hidden = !!approach;
    if (approach) return;
    const goal = tracking === "goal" ? route?.goal : null;
    if (goal && goalTarget) target = goalTarget;
    if (follow && !feedTime && !available.some(rich)) choose("food");
    const options = tracking === "water" ? water : tracking === "energy" ? park.perches : available;
    if (!target || (!goal && !options.includes(target)) || (follow && !rich(target) && !feedTime)) {
      target = null;
      for (const option of options) {
        if (follow && !rich(option)) continue;
        if (
          !target ||
          position.distanceToSquared(pos(option)) < position.distanceToSquared(pos(target))
        )
          target = option;
      }
    }
    cue.disabled = !target;
    if (!target) {
      cue.classList.remove("ready");
      $("time").textContent = world.time + " · Rest or explore";
      $("actionText").textContent = stateText =
        tracking === "food" ? "Food renewing" : "No site nearby";
      direction.style.transform = "";
      if (lastIcon !== "moon") {
        direction.innerHTML = svg("moon");
        lastIcon = "moon";
      }
      return;
    }
    const destination = pos(target);
    range = position.distanceTo(destination);
    const here = rest && contact && contact.id === target.id;
    const ready = here || (!rest && range <= species.range && goal?.event !== "glide");
    if (ready) assist = false;
    const data = foodTypes[target.kind];
    const title =
      data?.name ||
      (target.water
        ? "River"
        : {
            call: "Flock tree",
            nest: species.id === "fox" ? "Colony" : "Family tree",
            care: species.id === "fox" ? "Pup" : "Chick",
            glide: route?.kind === "life" ? "Family flight" : "Lookout",
            land: route?.kind === "life" ? "Branch" : "Lookout",
            rest: "Fig tree",
            home: species.id === "fox" ? "Roost" : "Shelter",
          }[goal?.event] || "Resting tree");
    let text = title + " · " + Math.round(range) + " m";
    if (feedTime) text = "Feeding…";
    else if (here && goal?.event === "nest")
      text = species.id === "fox" ? "Join colony" : "Claim tree";
    else if (here && goal?.event === "care")
      text = species.id === "fox" ? "Nurse pup" : "Feed chick";
    else if (here)
      text = data
        ? world.available(target)
          ? data.action
          : "Wait for food"
        : goal?.event === "call"
          ? "Call flock"
          : goal?.event === "home"
            ? "Settle in"
            : goal?.event === "glide"
              ? "Take off"
              : world.active
                ? "Rest here"
                : "Sleep here";
    else if (ready)
      text = target.water
        ? species.movement.includes("skim")
          ? "Skim & drink"
          : "Land & drink"
        : species.action + " · " + Math.ceil(range) + " m";
    if (text !== stateText) {
      $("actionText").textContent = stateText = text;
    }
    const line =
      world.time +
      " · " +
      (rich(target) && !goal
        ? "Rich crop"
        : ready
          ? title
          : rest
            ? "Tap to face"
            : goal
              ? assist
                ? "Steering"
                : "Tap to steer"
              : "Follow arrow");
    if ($("time").textContent !== line) $("time").textContent = line;
    cue.classList.toggle("ready", Boolean(ready));
    const icon = ready
      ? goal
        ? data
          ? "food"
          : target.water
            ? "water"
            : goal.event === "call"
              ? "wing"
              : "branch"
        : tracking === "energy"
          ? "moon"
          : tracking
      : "arrow";
    if (icon !== lastIcon) {
      direction.innerHTML = svg(icon);
      lastIcon = icon;
    }
    direction.style.transform = ready
      ? ""
      : "rotate(" +
        (Math.atan2(destination.x - position.x, position.z - destination.z) - heading) +
        "rad)";
  }
  function track(id) {
    if (!enabled || feedTime) return;
    const seek = id === "food" && tracking === "food" && !follow && available.some(rich);
    choose(id);
    follow = seek;
    $("food").classList.toggle("following", follow);
    if (follow) {
      notify(
        species.id === "fox" ? "Follow the flying fox · Rich crop" : "Follow the flock · Rich crop",
        4,
      );
      return;
    }
    notify(
      {
        water: "Fly to the river to drink",
        food: available.some(rich) ? "Tap food again to follow foragers" : "Find a feeding tree",
        energy: "A branch restores energy",
      }[id],
    );
  }
  function restHere() {
    if (!enabled || !contact || feedTime) return;
    const active = world.active;
    if (!survival || route.goal.event !== "home" || route.goal.site !== contact.id) world.sleep();
    notify(
      active
        ? "Rested for 30 minutes"
        : species.schedule === "night"
          ? "Awake at dusk"
          : "Awake at dawn",
    );
    choose(route ? "goal" : "food");
    refresh();
    event(route?.goal?.event === "home" ? "home" : "rest", contact.id);
    save();
  }
  function interact(rest, approach) {
    if (!enabled || !target || approach || feedTime) return;
    if (rest && contact && contact.id === target.id) {
      if (tracking === "goal" && ["nest", "care"].includes(route.goal.event)) {
        event(route.goal.event, contact.id);
      } else if (tracking === "goal" && route.goal.event === "call") {
        audio.call();
        event("call", contact.id);
        notify("Two birds answer · Take off and glide", 4);
      } else if (tracking === "goal" && route.goal.event === "glide") {
        return { launch: true };
      } else if (!target.kind) restHere();
      else if (world.available(target)) {
        // Honour the crop at the start of the bite, even if the flock moves.
        richMeal = rich(target);
        feedTime = 1.15;
      } else if (tracking === "goal") {
        // A detour may deplete a later destination. Wait here for renewal.
        world.minutes = Math.max(world.minutes, world.ready[target.id] || 0);
        if (!world.available(target)) world.sleep();
        refresh();
        save();
      }
      return;
    }
    if (rest) return { face: pos(target) };
    if (tracking === "goal" && (range > species.range || route.goal.event === "glide")) {
      assist = !assist;
      notify(assist ? "Steering · Move the stick to take over" : "Manual steering");
      return;
    }
    if (range > species.range) {
      notify("Get within " + species.range + " m");
      return;
    }
    return target.water ? target : park.perches[target.id];
  }
  function summary(canSave) {
    const a = world.animal;
    $("schedule").textContent =
      world.time + " · " + (world.active ? "Active hours" : "Resting hours");
    $("condition").textContent =
      "Food " +
      Math.round(a.food) +
      " · Water " +
      Math.round(a.water) +
      " · Energy " +
      Math.round(a.energy);
    $("journal").textContent =
      a.seen.length +
      (a.seen.length === 1 ? " tree visited · " : " trees visited · ") +
      a.meals +
      (a.meals === 1 ? " meal" : " meals") +
      (species.id === "fox"
        ? " · " + a.pollinated + (a.pollinated === 1 ? " pollination" : " pollinations")
        : "");
    if (community && available.some(rich)) {
      $("journal").textContent +=
        " · " +
        (species.id === "fox" ? "Flying foxes" : "Cockatoos") +
        " are feeding. Tap the selected food icon to follow them.";
    }
    $("runStats").hidden = !route?.kind;
    if (survival) {
      $("runStats").textContent =
        route.name +
        " · " +
        route.weather +
        " · Day " +
        (route.days + 1) +
        " · Best " +
        route.best +
        " safe returns · Health " +
        Math.ceil(route.health) +
        " · Security " +
        Math.round(route.security) +
        " · " +
        Math.round(route.distance) +
        " m flown";
    } else if (route?.kind === "life") {
      $("runStats").textContent =
        "Generation " + (route.round + 1) + " · " + route.stage + " · " + route.label;
    }
    $("checkpoint").textContent = canSave
      ? "Saved at your last branch"
      : "Session only · Storage unavailable";
  }
  function markMap(ctx, player) {
    if (!enabled) return;
    function mark(site, color, r, square = false) {
      const p = pos(site);
      ctx.beginPath();
      if (square) {
        ctx.moveTo(p.x, p.z - r);
        ctx.lineTo(p.x + r, p.z);
        ctx.lineTo(p.x, p.z + r);
        ctx.lineTo(p.x - r, p.z);
        ctx.closePath();
      } else ctx.arc(p.x, p.z, r, 0, Math.PI * 2);
      if (color) {
        ctx.fillStyle = color;
        ctx.fill();
      }
      ctx.strokeStyle = color ? "#143042" : "white";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (route && goalTarget) {
      const end = pos(goalTarget);
      ctx.save();
      ctx.strokeStyle = "#ffda60";
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(player.x, player.z);
      ctx.lineTo(end.x, end.z);
      ctx.stroke();
      ctx.restore();
      mark(goalTarget, "#ffda60", 10);
    }
    available.forEach((f) => mark(f, rich(f) ? "#ff9657" : "#94ff85", 6));
    water.forEach((w) => mark(w, "#72ddff", 7, true));
    if (target) mark(target, null, 12);
  }
  return {
    get gust() { return community && ecosystem.gust; },
    select,
    landed,
    step,
    update,
    summary,
    track,
    focusGoal,
    steering(manual) {
      if (manual) assist = false;
      return assist && target ? pos(target) : null;
    },
    restHere,
    interact,
    markMap,
    get familyBranch() {
      return route?.child && contact && (route.flyingYoung || contact.id === route.familySite)
        ? contact
        : null;
    },
    get tired() {
      return enabled && world.animal.energy < 20;
    },
    get feeding() {
      return feedTime > 0 ? Math.sin(feedTime * 11) ** 2 : 0;
    },
    get branch() {
      return enabled && target && !target.water && range <= species.range
        ? park.perches[target.id]
        : null;
    },
  };
}
