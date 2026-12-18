// Park Trail uses the same metre coordinates and branch endpoints as Free Roam.
// Flyovers are horizontal zones. Perches require physical contact at the branch.
function createTrail({ perches, H }, audio, onFinish) {
  const flyover = (name, x, z, radius, glide = false) => ({
    name,
    pos: new THREE.Vector3(x, H(x, z) + 11, z),
    radius,
    glide,
  });
  const perch = (name, id) => ({ name, site: perches[id], pos: perches[id].pos });
  const course = [
    flyover("Fly above the drive", 370, 292, 18),
    flyover("Glide over the lawn", 299, 263, 22, true),
    perch("Perch by the house", 0),
    flyover("Cross Old Government House", 218, 238, 13),
    perch("Perch by the river", 1),
  ];
  const saveKey = "wild-park-trail-best-v1";
  const marker = $("waypoint"),
    mission = $("mission");
  const projected = new THREE.Vector3();
  let index = -1,
    seconds = 0,
    best = 0;
  try {
    const saved = Number(localStorage.getItem(saveKey));
    if (Number.isFinite(saved) && saved > 0) best = saved;
  } catch {
    // Private browsing can deny storage. Still show results for this session.
  }
  const rows = course.map(({ name }) => {
    const li = document.createElement("li");
    li.textContent = name;
    $("checklist").append(li);
    $("progress").append(document.createElement("b"));
    return li;
  });
  function showStep() {
    mission.dataset.step = index + 1;
    $("objective").textContent = index + 1 + "/" + course.length + " · " + course[index].name;
    rows.forEach((li, i) => {
      const status = i < index ? "done" : i === index ? "current" : "ahead";
      li.className = $("progress").children[i].className = status;
    });
  }
  function setMode(guided) {
    index = guided ? 0 : -1;
    seconds = 0;
    $("modeName").textContent = guided ? "Park Trail" : "Free Roam";
    $("hud").dataset.mode = guided ? "trail" : "roam";
    marker.hidden = true;
    $("roamOptions").hidden = guided;
    mission.hidden = $("trailOptions").hidden = !guided;
    if (guided) showStep();
  }
  function time(t) {
    return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
  }
  function advance(dt, position, state) {
    const goal = course[index];
    if (!goal) return;
    if (seconds || state !== "Perched") seconds += dt;
    const { pos, site, glide, radius } = goal;
    const flying = state === "Flying" || state === "Gliding" || state === "Diving";
    const passed = site
      ? state === "Perched" && position.distanceToSquared(pos) < 0.001
      : flying &&
        (!glide || state === "Gliding") &&
        Math.hypot(pos.x - position.x, pos.z - position.z) <= radius;
    if (!passed) return;

    index++;
    audio.chime(index === course.length);
    if (index < course.length) {
      showStep();
      mission.classList.remove("earned");
      requestAnimationFrame(() => mission.classList.add("earned"));
      return;
    }
    const elapsed = Math.ceil(seconds);
    const record = !best || elapsed < best;
    if (record) {
      best = elapsed;
      try {
        localStorage.setItem(saveKey, String(best));
      } catch {}
    }
    $("result").textContent =
      "5/5 goals · " + time(elapsed) + (record ? " · Personal best!" : " · Best " + time(best));
    mission.hidden = marker.hidden = true;
    onFinish();
  }
  function guide(position, heading, state, camera, inReach) {
    const goal = course[index];
    if (!goal) return;
    const { pos, site, glide } = goal;
    const dx = pos.x - position.x,
      dz = pos.z - position.z;
    const angle = Math.atan2(dx, -dz) - heading;
    const distance = site ? position.distanceTo(pos) : Math.hypot(dx, dz);
    $("bearing").style.transform = "rotate(" + angle + "rad)";
    $("range").textContent = Math.round(distance) + " m";
    const rest = state === "Perched" || state === "Landed";
    const approach = state === "Perching" || state === "Landing";
    let cue = "Follow the arrow";
    if (rest) cue = "Take off · Steer with left stick";
    else if (approach) cue = "Flap to cancel approach";
    else if (site && inReach) cue = "Tap Perch now";
    else if (Math.cos(angle) < 0.94) cue = Math.sin(angle) < 0 ? "Steer left" : "Steer right";
    else if (glide) cue = state === "Gliding" ? "Keep gliding" : "Release Flap to glide";
    else if (site) cue = "Get within 48 m";
    if ($("instruction").textContent !== cue) $("instruction").textContent = cue;
    $("perch").classList.toggle("ready", Boolean(site && inReach));

    // An in-range perch has its own tappable marker. Never cover touch controls.
    marker.hidden = true;
    if (rest || approach || (site && inReach) || distance < 5) return;
    projected.copy(pos).project(camera);
    const x = (innerWidth * (1 + projected.x)) / 2;
    const lower = innerHeight * 0.43;
    const upper = innerWidth < 680 || (innerWidth <= 780 && innerHeight >= innerWidth) ? 205 : 133;
    if (projected.z < 0 || projected.z > 1 || x < 23 || x > innerWidth - 23 || upper > lower)
      return;
    // Keep the flag on the target bearing between the mission and the bird.
    const y = Math.max(upper, Math.min(lower, (innerHeight * (1 - projected.y)) / 2));
    marker.hidden = false;
    marker.style.transform = "translate(" + x + "px," + y + "px)";
  }
  return {
    setMode,
    advance,
    guide,
    get goal() {
      return course[index];
    },
  };
}
