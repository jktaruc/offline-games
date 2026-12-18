// Resources attach to authored branch tips. One instanced mesh for pods,
// berries, figs, filaments and stems. Refresh only when availability changes.
function forageMesh(park) {
  const T = THREE;
  const mesh = new T.InstancedMesh(
    new T.SphereGeometry(1, 7, 5),
    new T.MeshLambertMaterial({ emissive: 0x21180e }),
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
      stem(anchor, end, 0.0065, 0x805438);
      for (let i = 0; i < 5; i++) {
        const a = i * 2.4,
          bud = end
            .clone()
            .add(new T.Vector3(0.046 * Math.cos(a), 0.033 * Math.sin(a), 0.038 * Math.sin(a * 2)));
        stem(end, bud, 0.0028, 0x94a04b);
        const pod = site.kind === "seed";
        draw(bud, pod ? [0.016, 0.024, 0.016] : [0.022, 0.021, 0.022], type.color);
        if (pod) {
          const rim = bud.clone();
          rim.y += 0.015;
          draw(rim, [0.021, 0.007, 0.021], 0xbd7638);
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
            stem(bud, tip, 0.0023, 0xff95ad);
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
function createGuide(park, world, save) {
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
    lastLight,
    notify,
    range = Infinity;
  let lastIcon,
    stateText = "";
  function choose(key) {
    tracking = key;
    target = null;
    for (const id of choices) $(id).setAttribute("aria-pressed", String(id === key));
  }
  function refresh() {
    if (lastLight !== world.light) {
      park.setLight(world.light);
      lastLight = world.light;
    }
    meshDirty = true;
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
        id + " " + value + " percent. Track " + (id === "energy" ? "resting branch" : id),
      );
    }
    sleep.querySelector("span").textContent = world.active ? "Rest" : "Sleep";
  }
  function select(profile, live, hint) {
    species = profile;
    enabled = live;
    notify = hint;
    elapsed = feedTime = saveTimer = 0;
    target = contact = lastLight = null;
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
    choose("food");
    refresh();
    return branch;
  }
  function landed(site, drank = false) {
    if (!enabled) return;
    contact = site;
    if (site) {
      meshDirty = true;
      world.visit(site.id);
      if (available.some((f) => f.id === site.id)) choose("food");
      else if (tracking === "energy") choose("energy");
    }
    if (drank) {
      world.drink();
      choose("food");
      refresh();
      notify("River water · Hydration restored");
    }
    save();
  }
  function step(dt, rest, powered) {
    if (!enabled) return;
    elapsed += dt;
    if (!rest) {
      contact = null;
      feedTime = 0;
    }
    if (feedTime > 0) {
      feedTime = Math.max(0, feedTime - dt);
      if (!feedTime) {
        const result = world.feed(contact.id);
        notify(result || "This tree is resting");
        refresh();
        save();
      }
    }
    if (elapsed < 0.5) return;
    elapsed -= 0.5;
    const wasActive = world.active;
    const healthy = choices.filter((key) => world.animal[key] >= 20);
    world.step(rest, powered);
    if (wasActive !== world.active)
      notify(world.active ? "Time to forage" : "Sleep on a branch to skip ahead", 4);
    for (const id of healthy)
      if (world.animal[id] < 20) {
        choose(id);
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
  function update(position, heading, rest, approach) {
    if (!enabled) return;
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
    const options = tracking === "water" ? water : tracking === "energy" ? park.perches : available;
    if (!target || !options.includes(target)) {
      target = null;
      for (const option of options)
        if (
          !target ||
          position.distanceToSquared(pos(option)) < position.distanceToSquared(pos(target))
        )
          target = option;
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
    const ready = here || (!rest && range <= species.range);
    const data = foodTypes[target.kind];
    const title = data?.name || (target.water ? "River" : "Resting tree");
    let text = title + " · " + Math.round(range) + " m";
    if (feedTime) text = "Feeding…";
    else if (here) text = data ? data.action : world.active ? "Rest here" : "Sleep here";
    else if (ready)
      text = target.water
        ? species.movement.includes("skim")
          ? "Skim & drink"
          : "Land & drink"
        : species.action + " · " + Math.ceil(range) + " m";
    if (text !== stateText) {
      $("actionText").textContent = stateText = text;
    }
    const line = world.time + " · " + (ready ? title : rest ? "Tap to face" : "Follow arrow");
    if ($("time").textContent !== line) $("time").textContent = line;
    cue.classList.toggle("ready", Boolean(ready));
    const icon = ready ? (tracking === "energy" ? "moon" : tracking) : "arrow";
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
    choose(id);
    notify(
      {
        water: "Fly to the river to drink",
        food: "Find a feeding tree",
        energy: "A branch restores energy",
      }[id],
    );
  }
  function restHere() {
    if (!enabled || !contact || feedTime) return;
    const active = world.active;
    world.sleep();
    notify(
      active
        ? "Rested for 30 minutes"
        : species.schedule === "night"
          ? "Awake at dusk"
          : "Awake at dawn",
    );
    choose("food");
    refresh();
    save();
  }
  function interact(rest, approach) {
    if (!enabled || !target || approach || feedTime) return;
    if (rest && contact && contact.id === target.id) {
      if (tracking === "energy") restHere();
      else if (world.available(target)) feedTime = 1.15;
      return;
    }
    if (rest) return { face: pos(target) };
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
    $("checkpoint").textContent = canSave
      ? "Saved at your last branch"
      : "Session only · Storage unavailable";
  }
  function markMap(ctx) {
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
    available.forEach((f) => mark(f, "#94ff85", 6));
    water.forEach((w) => mark(w, "#72ddff", 7, true));
    if (target) mark(target, null, 12);
  }
  return {
    select,
    landed,
    step,
    update,
    summary,
    track,
    restHere,
    interact,
    markMap,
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
