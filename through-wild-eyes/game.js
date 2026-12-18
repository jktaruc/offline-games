"use strict";
const $ = (id) => document.getElementById(id);
const art = {
  food: '<path d="M12 8C6 3 1 9 4 16c3 7 6 4 8 4s5 3 8-4c3-7-2-13-8-8ZM12 8c-1-4 1-6 5-6M12 8 8 3"/>',
  water: '<path d="M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0c0-4-5-9-7-13ZM9 15c0 2 1 3 3 3"/>',
  energy: '<path fill="currentColor" d="M14 2 4 14h7l-1 8 10-12h-7Z"/>',
  arrow: '<path fill="currentColor" d="M12 2 4 21l8-4 8 4Z"/>',
  bat: '<path d="m2 7 6 2 4 5 4-5 6-2-3 10-4-1-3 3-3-3-4 1z" fill="currentColor"/>',
  pin: '<path d="M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13Z"/><circle cx="12" cy="9" r="2.8"/>',
  tune: '<path d="M3 5h18M3 12h18M3 19h18"/><path stroke-width="4" d="M7 4v2m9 5v2M9 18v2"/>',
  go: '<path d="m8 5 7 7-7 7"/>',
  sun: '<circle cx="12" cy="12" r="4.7" fill="currentColor"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"/>',
  moon: '<path d="M19 17A9 9 0 0 1 8 4a9 9 0 1 0 11 13Z" fill="currentColor"/><path d="M17 3v6m-3-3h6m0 5v2m-1-1h2"/>',
  game: '<path d="M8 5h8c4 0 5 4 6 12 .2 3-2.2 4-4 2l-3-3H9l-3 3c-1.8 2-4.2 1-4-2C3 9 4 5 8 5ZM6 11h4M8 9v4m7-1h.15M18 10h.15"/>',
  on: '<path d="M3 9h4l5-5v16l-5-5H3ZM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  off: '<path d="M3 9h4l5-5v16l-5-5H3Zm13 1 5 5m0-5-5 5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.5"/>',
  pause: '<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  close: '<path d="M5 5l14 14M19 5 5 19"/>',
  home: '<path d="M2 11 12 3l10 8M5 9v12h5v-7h4v7h5V9"/>',
  feather: '<path d="M3 21 16 8M6 18v-5l8-9a4.6 4.6 0 0 1 7 6l-2 2h-4l1 2-4 4z"/>',
  camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
  height: '<path d="M6 21h12M12 17V3M6 9l6-6 6 6"/>',
  down: '<path d="M3 21h18M12 3v13M5 9l7 7 7-7"/>',
  branch:
    '<path d="M2 20c6-5 10-9 19-10M9 15Q1 13 4 3q8 2 5 12ZM13 11q0-7 9-8-2 7-9 8ZM11 14q7-1 10 6-8 1-10-6Z"/>',
  wing: '<path d="M2 19c1-5 5-9 9-10 4-1 8-3 11-6-.5 5-3 8-8 10l5-1c-1 3-5 4-8 4l4 .5Q12 21 2 19Z" stroke-width="1.65" fill="currentColor"/>',
};
const svg = (name) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none">' +
  art[name] +
  "</svg>";
for (const i of document.querySelectorAll("i[data-i]")) i.innerHTML = svg(i.dataset.i);
// Locally synthesised wind and wing beats. No microphone, network or sample files.
function breeze() {
  let ctx,
    volume,
    wind,
    wing,
    enabled = prefs.sound,
    last = 0;
  function unlock() {
    if (!enabled || ctx || !window.AudioContext) return;
    try {
      ctx = new AudioContext();
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const raw = buffer.getChannelData(0);
      for (let i = 0; i < raw.length; i++) raw[i] = Math.random() * 2 - 1;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      volume = ctx.createGain();
      volume.gain.value = 0;
      volume.connect(ctx.destination);
      function layer(freq) {
        const filter = ctx.createBiquadFilter(),
          out = ctx.createGain();
        filter.frequency.value = freq;
        out.gain.value = 0;
        source.connect(filter);
        filter.connect(out);
        out.connect(volume);
        return out.gain;
      }
      wind = layer(610);
      wing = layer(320);
      source.start();
    } catch {
      ctx = null;
      enabled = false;
      update();
    }
  }
  function update() {
    for (const b of document.querySelectorAll(".sound")) {
      b.setAttribute("aria-pressed", String(enabled));
      b.setAttribute("aria-label", enabled ? "Mute sound" : "Enable sound");
      b.innerHTML =
        "<i>" +
        svg(enabled ? "on" : "off") +
        "</i>" +
        (b.classList.contains("secondary") ? "Sound " + (enabled ? "on" : "off") : "");
    }
  }
  for (const b of document.querySelectorAll(".sound"))
    b.onclick = () => {
      enabled = !enabled;
      prefs.sound = enabled;
      save();
      unlock();
      update();
    };
  update();
  return {
    unlock,
    play(on) {
      if (!ctx) return;
      if (on && enabled) ctx.resume().catch(() => {});
      volume.gain.setTargetAtTime(on && enabled ? 1 : 0, ctx.currentTime, 0.05);
    },
    // A short synthesised exchange. The pitch contours are gameplay cues.
    call() {
      if (!ctx || !enabled) return;
      for (const [delay, freq] of [
        [0, 1040],
        [0.22, 1230],
        [0.86, 890],
        [1.14, 1060],
        [1.43, 1200],
      ]) {
        const start = ctx.currentTime + delay,
          voice = ctx.createOscillator(),
          gain = ctx.createGain();
        voice.type = "triangle";
        voice.frequency.setValueAtTime(freq, start);
        voice.frequency.exponentialRampToValueAtTime(freq * 1.55, start + 0.07);
        voice.frequency.exponentialRampToValueAtTime(freq * 0.73, start + 0.19);
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.064, start + 0.02);
        gain.gain.linearRampToValueAtTime(0, start + 0.19);
        voice.connect(gain).connect(volume);
        voice.start(start);
        voice.stop(start + 0.2);
      }
    },
    tick(speed, flap) {
      if (!ctx || !enabled) return;
      const t = ctx.currentTime;
      wind.setTargetAtTime(0.035 + 0.006 * speed + 0.014 * Math.sin(t * 1.5), t, 0.18);
      if (flap && t - last > 0.32) {
        wing.setTargetAtTime(0.42, t, 0.024);
        wing.setTargetAtTime(0, t + 0.075, 0.056);
        last = t;
      }
    },
  };
}
const prefKey = "through-wild-eyes.v2";
let trip,
  records = {};
let savedWorld,
  simulation,
  guide,
  storageOK = true,
  protectedSave = false;
// iPadOS may report a desktop Macintosh user agent in Safari.
const olderPad =
  /iPad.*OS 15[_.]|Macintosh.*Version\/15\./.test(navigator.userAgent) &&
  navigator.maxTouchPoints > 1;
const prefs = {
  quality: olderPad ? 0 : matchMedia("(pointer:coarse)").matches || innerWidth < 800 ? 1 : 2,
  sensitivity: 1,
  reduced: matchMedia("(prefers-reduced-motion)").matches,
  left: false,
  sound: true,
  animal: "cockatoo",
  living: true,
  adventure: false,
};
try {
  const current = JSON.parse(localStorage.getItem(prefKey));
  if (current && current.version !== 2) protectedSave = true;
  const data =
    current?.version === 2
      ? current.prefs
      : JSON.parse(localStorage.getItem("through-wild-eyes.v1"));
  if (current?.version === 2) {
    savedWorld = current.world;
    if (current.adventures?.version === 1)
      records = { cockatoo: current.adventures.cockatoo, fox: current.adventures.fox };
    else if (current.adventures) protectedSave = true;
  }
  if (data && (current?.version === 2 || data.version === 1)) {
    for (const key of Object.keys(prefs))
      if (typeof data[key] === typeof prefs[key]) prefs[key] = data[key];
  }
} catch {}
if (![0, 1, 2, 3].includes(prefs.quality)) prefs.quality = 1;
if (!["cockatoo", "fox"].includes(prefs.animal)) prefs.animal = "cockatoo";
prefs.sensitivity = Math.max(0.5, Math.min(1.6, prefs.sensitivity));
function save() {
  if (trip) records[trip.id] = trip.snapshot();
  try {
    if (protectedSave) {
      storageOK = false;
      return;
    }
    localStorage.setItem(
      prefKey,
      JSON.stringify({
        version: 2,
        prefs,
        adventures: { version: 1, ...records },
        world: simulation?.snapshot() ?? savedWorld,
      }),
    );
    storageOK = true;
  } catch {
    storageOK = false;
  }
}
const modes = ["adventure", "living", "roam"];
function chooseMode(mode) {
  prefs.living = mode !== "roam";
  prefs.adventure = mode === "adventure";
  for (const id of modes) $(id).setAttribute("aria-pressed", String(mode === id));
  for (const id of ["cockatoo", "fox"]) {
    const bird = id === "cockatoo";
    $(id).querySelector("small").textContent = prefs.adventure
      ? bird
        ? "Morning chorus"
        : "Before dawn"
      : bird
        ? "Sulphur-crested"
        : "Grey-headed";
  }
}
chooseMode(prefs.adventure ? "adventure" : prefs.living ? "living" : "roam");
for (const mode of modes)
  $(mode).onclick = () => {
    chooseMode(mode);
    save();
  };
window.addEventListener("pagehide", () => {
  if (active && prefs.living) save();
});
const audio = breeze();
let game,
  park,
  loadedQuality,
  active = false,
  failed = false,
  busy = false;
const sheet = $("sheet");
let page;
function briefing() {
  const fresh = trip.seconds < 1 && !trip.index;
  $("routeIcon").innerHTML = svg(trip.id === "cockatoo" ? "sun" : "moon");
  $("routeStatus").textContent = fresh
    ? "Adventure · " + trip.steps.length + " goals"
    : "Goal " + (trip.index + 1) + " of " + trip.steps.length;
  $("routeTitle").textContent = trip.route.title;
  $("story").textContent = trip.route.intro;
  $("steps").replaceChildren(
    ...trip.steps.map((step, i) => {
      const li = document.createElement("li");
      li.textContent = step.title;
      if (i < trip.index) li.className = "done";
      if (i === trip.index) li.setAttribute("aria-current", "step");
      return li;
    }),
  );
  $("nextTip").textContent = trip.goal.tip + " Tap the objective to refocus.";
  panel("briefing");
  $("ok").textContent = fresh ? "Begin flight" : "Continue flight";
}
function completed() {
  if (!trip || trip.goal || !active) return;
  $("endingTitle").textContent = trip.route.title;
  $("ending").textContent = trip.route.closing;
  const time = Math.floor(trip.seconds / 60) + "m " + Math.floor(trip.seconds % 60) + "s";
  const animal = trip.world.animal;
  $("results").textContent =
    Math.round(trip.distance) +
    " m flown · " +
    time +
    " · " +
    (trip.id === "fox" ? animal.pollinated + " pollinations" : "Flock reunited");
  panel("finish");
  $("ok").textContent = "Choose animal";
}
$("itinerary").onclick = briefing;
$("again").onclick = () => {
  const id = trip.id;
  $("home").click();
  start(id);
};
function panel(which) {
  if (active) {
    game.stop();
    audio.play(false);
  }
  if (active && prefs.living) {
    save();
    if (which === "paused") guide.summary(storageOK);
  }
  page = which;
  for (const a of document.querySelectorAll("article")) a.hidden = a.id !== which;
  $("ok").textContent =
    { paused: "Resume flight", error: "Retry", controlsPage: "Done", atlas: "Back" }[which] ||
    "Got it";
  $("close").hidden = which === "error";
  sheet.scrollTop = 0;
  if (!sheet.open) sheet.showModal();
}
function back() {
  if (page === "finish") {
    $("home").click();
    return;
  }
  if (page === "error") {
    location.reload();
    return;
  }
  if (page === "controlsPage" && game && prefs.quality !== loadedQuality) {
    location.reload();
    return;
  }
  if (active && page !== "paused" && page !== "briefing") {
    panel("paused");
    return;
  }
  sheet.close();
  if (active) {
    game.run();
    audio.play(true);
  }
}
sheet.addEventListener("cancel", (e) => {
  e.preventDefault();
  back();
});
$("guide").onclick = $("help").onclick = () => panel("tips");
$("pause").onclick = () => panel("paused");
$("info").onclick = () => panel("about");
$("close").onclick = back;
$("ok").onclick = back;
$("settings").onclick = $("options").onclick = () => panel("controlsPage");
$("showMap").onclick = () => {
  game.drawMap();
  panel("atlas");
};
$("light").onchange = () => park.setLight($("light").value);
$("low").onclick = () => {
  prefs.quality = 0;
  save();
  location.reload();
};
$("hud").classList.toggle("left", prefs.left);
for (const key of ["quality", "sensitivity", "left", "reduced"]) {
  const control = $(key),
    check = control.type === "checkbox";
  control[check ? "checked" : "value"] = prefs[key];
  control.oninput = () => {
    prefs[key] = check ? control.checked : Number(control.value);
    $("hud").classList.toggle("left", prefs.left);
    const restart = game && prefs.quality !== loadedQuality;
    $("ok").textContent = restart ? "Restart with new graphics" : "Done";
    $("qualityNote").textContent = restart
      ? "Changing graphics restarts the game."
      : "Choose Low for a lighter start.";
    save();
  };
}
$("home").onclick = () => {
  sheet.close();
  game.stop();
  trip = null;
  active = false;
  $("hud").hidden = true;
  $("menu").hidden = false;
  $(prefs.animal).focus();
};
[...$("spots").children].forEach(
  (b, i) =>
    (b.onclick = () => {
      game.reset(i);
      back();
    }),
);
function fail(message) {
  if (failed) return;
  failed = true;
  if (game) game.stop();
  active = false;
  audio.play(false);
  $("error").querySelector("p").textContent = message;
  panel("error");
}
$("world").addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  fail("The graphics connection was lost. Retry to restore the park.");
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && active && !sheet.open) panel("paused");
});
window.addEventListener("blur", () => {
  if (active && !sheet.open) panel("paused");
});
window.addEventListener("keydown", (e) => {
  if (!active || sheet.open || e.repeat) return;
  if (e.code === "Escape") panel("paused");
});
function script(src) {
  return new Promise((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = src;
    tag.onload = resolve;
    tag.onerror = () => reject(Error(src));
    document.head.append(tag);
  });
}
async function prepare() {
  const canvas = $("world");
  const small = matchMedia("(pointer:coarse)").matches || innerWidth < 800;
  loadedQuality = prefs.quality;
  const gl2 = canvas.getContext("webgl2", {
    antialias: !small && loadedQuality >= 2,
    alpha: false,
  });
  const gl = gl2 || canvas.getContext("webgl", { antialias: false, alpha: false });
  if (
    !gl ||
    (!gl2 &&
      (!gl.getExtension("ANGLE_instanced_arrays") ||
        !gl.getExtension("OES_element_index_uint") ||
        gl.getParameter(gl.MAX_VERTEX_ATTRIBS) < 10))
  ) {
    fail("3D graphics are unavailable. Try opening in Safari or Chrome, or explore the park map.");
    return;
  }
  if (!gl2) {
    loadedQuality = 0;
    prefs.quality = 0;
    $("quality").value = "0";
    $("quality").disabled = true;
    $("qualityNote").textContent = "Using Low for WebGL 1 compatibility.";
  }
  const payload = [
    "park.json",
    "outlines.json",
    "terrain.bin",
    "relief.bin",
    "profiles.json",
    "groves.json",
    "context.bin",
    "three.min.js",
    "heritage.js",
    "vegetation.js",
    "landscape.js",
    "../through-wild-eyes/habitat.js",
    "../wild-parramatta-park/cockatoo.js",
    "../through-wild-eyes/motion.js",
    "../through-wild-eyes/simulation.js",
    "../through-wild-eyes/foraging.js",
    "../through-wild-eyes/adventures.js",
    "../through-wild-eyes/flock.js",
    "../through-wild-eyes/flying-fox.js",
  ];
  const controller = new AbortController();
  const timeout = setTimeout(() => {
    controller.abort();
    fail("The park took too long to download. Check your connection and retry.");
  }, 18000);
  let count = 0;
  const progress = $("loading").querySelector("progress"),
    label = $("loading").querySelector("span");
  progress.max = payload.length + 1;
  label.textContent = "Connecting…";
  try {
    const assets = await Promise.all(
      payload.map(async (path) => {
        let result;
        if (path.endsWith(".js")) await script(path);
        else {
          const res = await fetch(path, { signal: controller.signal });
          if (!res.ok) throw Error(path);
          result = path.endsWith(".bin") ? await res.arrayBuffer() : await res.json();
        }
        progress.value = ++count;
        label.textContent = count + " of " + progress.max + " files";
        return result;
      }),
    );
    if (failed) return;
    label.textContent = "Building the canopy…";
    await new Promise((r) => setTimeout(r, 40));
    if (!failed) {
      await script("../through-wild-eyes/species.js");
      if (failed) return;
      progress.value = progress.max;
      park = habitat(canvas, assets, loadedQuality, gl);
      simulation = new LivingWorld(savedWorld);
      guide = createGuide(park, simulation, save, audio, completed);
      game = flight(park, audio, prefs, guide);
    }
  } finally {
    clearTimeout(timeout);
  }
}
for (const id of ["cockatoo", "fox"]) $(id).onclick = () => start(id);
async function start(id) {
  if (busy || failed) return;
  busy = true;
  audio.unlock();
  $("loading").hidden = false;
  $("info").hidden = $("top").hidden = true;
  document.querySelector(".start").hidden = true;
  try {
    if (!game) await prepare();
    if (failed) return;
    $("menu").hidden = true;
    $("hud").hidden = false;
    active = true;
    const species = wildlife[id];
    prefs.animal = id;
    trip = prefs.adventure ? new Adventure(species, LivingWorld, records[id]) : null;
    $("itinerary").hidden = !trip;
    $("routeKey").hidden = !trip;

    $("hud").classList.toggle("adventure", !!trip);
    $("hud").classList.toggle("living", prefs.living);
    $("pauseTitle").textContent = trip
      ? trip.route.title
      : prefs.living
        ? "Living World"
        : "Free Roam";
    $("roamOptions").hidden = prefs.living;
    $("livingOptions").hidden = $("legend").hidden = !prefs.living;
    $("animal").textContent = species.name;
    $("light").value = species.light;
    park.setLight(species.light);
    game.select(species, trip);
    save();
    game.run();
    audio.play(true);
    if (trip) briefing();
    else if (document.hidden) panel("paused");
  } catch (err) {
    console.warn(err);
    fail("The park could not start. Check your connection and retry.");
  } finally {
    $("loading").hidden = true;
    $("info").hidden = $("top").hidden = false;
    document.querySelector(".start").hidden = false;
    busy = false;
  }
}
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register(new URL("sw.js", location.href)).catch(() => {});
