"use strict";
const $ = (id) => document.getElementById(id);
const art = {
  duck: '<path d="M2 9h4a4 4 0 1 1 6 2c3 2 7 1 10-1-1 6-4 8-10 8-4 0-7-2-7-5l2-2zM3 21q2-1 4 0t4 0 4 0 5 0"/><circle cx="9" cy="7" r="1" fill="currentColor"/>',
  book: '<path d="M3 4c3-1 6 0 9 2 3-2 6-3 9-2v15c-3-1-6-1-9 1-3-2-6-2-9-1zM12 6v14"/>',
  heart: '<path d="M12 21 4 13C-3 4 8 0 12 7c4-7 15-3 8 6z"/>',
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
    wing, stream, leaves, foot, foam,
    nextVoice = 0,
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
      stream = layer(1400);
      leaves = layer(2900);
      foot = layer(190);
      foam = ctx.createBuffer(1, Math.floor(0.45 * ctx.sampleRate), ctx.sampleRate);
      const samples = foam.getChannelData(0);
      for (let i = 0; i < samples.length; i++)
        samples[i] = raw[i] * 0.11 * Math.exp((-i * 8) / samples.length);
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
  // Brief non-musical contact cues. They are not recordings or field IDs.
  function chirp(id, level, pitch = 1) {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;
    const duck = id === "duck", fox = id === "fox";
    const hz = (duck ? 305 : fox ? 1820 : 920) * pitch;
    for (let i = 0; i < 2; i++) {
      const start = now + (duck ? 0.23 : 0.16) * i;
      const node = ctx.createOscillator(), gain = ctx.createGain();
      node.type = duck ? "sawtooth" : "triangle";
      node.frequency.setValueAtTime(hz * (1 - i * 0.09), start);
      node.frequency.exponentialRampToValueAtTime(hz * (fox ? 1.65 : 1.19), start + 0.045);
      node.frequency.exponentialRampToValueAtTime(hz * 0.72, start + 0.14);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(level, start + 0.022);
      gain.gain.linearRampToValueAtTime(0, start + 0.15);
      node.connect(gain).connect(volume);
      node.start(start);
      node.stop(start + 0.16);
    }
  }
  update();
  return {
    chirp,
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
    splash() {
      if (!ctx || !enabled) return;
      const source = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter();
      source.buffer = foam;
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(3400, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(480, ctx.currentTime + 0.34);
      source.connect(filter).connect(volume);
      source.start();
    },
    tick(speed, flap, river, gust, nearby, night) {
      if (!ctx || !enabled) return;
      const t = ctx.currentTime;
      if (!nextVoice) nextVoice = t + 9;
      if (t >= nextVoice) {
        chirp(night ? "fox" : river ? "duck" : "cockatoo", 0.006);
        nextVoice = t + (night ? 23 : 16);
      }
      stream.setTargetAtTime(river ? 0.025 + 0.01 * Math.sin(4 * t) : 0, t, 0.32);
      leaves.setTargetAtTime(gust ? 0.031 : 0.004, t, 0.7);
      foot.setTargetAtTime(nearby ? 0.065 * Math.pow(Math.max(0, Math.cos(11 * t)), 6) : 0, t, 0.032);
      wind.setTargetAtTime(0.035 + 0.006 * speed + 0.014 * Math.sin(t * 1.5), t, 0.18);
      if (flap && t - last > 0.32) {
        wing.setTargetAtTime(0.42, t, 0.024);
        wing.setTargetAtTime(0, t + 0.075, 0.056);
        last = t;
      }
    },
  };
}
const previewBuild = location.pathname.split("/").includes("through-wild-eyes-beta");
const prefKey = previewBuild ? "through-wild-eyes-beta.v2" : "through-wild-eyes.v2";
let trip,
  records = {};
let savedProgress,
  savedWorld,
  simulation,
  guide,
  branchGuide,
  riverGuide,
  storageOK = true,
  protectedSave = false,
  lastSave;
// iPadOS may report a desktop Macintosh user agent in Safari.
const olderPad =
  /iPad.*OS 15[_.]|Macintosh.*Version\/15\./.test(navigator.userAgent) &&
  navigator.maxTouchPoints > 1;
const prefs = {
  quality: olderPad ? 0 : matchMedia("(pointer:coarse)").matches || innerWidth < 800 ? 1 : 2,
  sensitivity: 1,
  simple: false,
  lessons: 0,
  reduced: matchMedia("(prefers-reduced-motion)").matches,
  left: false,
  sound: true,
  animal: "cockatoo",
  living: true,
  adventure: false,
  extraMode: "",
  difficulty: "normal",
};
try {
  lastSave = localStorage.getItem(prefKey);
  const current = JSON.parse(lastSave);
  if (lastSave !== null && current?.version !== 2) protectedSave = true;
  const data =
    current?.version === 2
      ? current.prefs
      : previewBuild ? null : JSON.parse(localStorage.getItem("through-wild-eyes.v1"));
  // Older partial v2 settings are valid. Complete exports must pass the
  // same checks as manual imports before we can write over a checkpoint.
  if (current?.version === 2 && current.game !== undefined) readBackup(lastSave);
  if (current?.version === 2) {
    savedWorld = current.world;
    if (current.progression?.version === 1) savedProgress = current.progression;
    else if (current.progression) protectedSave = true;
    if (current.adventures?.version === 1)
      records = { cockatoo: current.adventures.cockatoo, fox: current.adventures.fox, duck: current.adventures.duck };
    else if (current.adventures) protectedSave = true;
  }
  if (data && (current?.version === 2 || data.version === 1)) {
    for (const key of Object.keys(prefs))
      if (typeof data[key] === typeof prefs[key]) prefs[key] = data[key];
  }
} catch {
  // Keep an unreadable journal intact, including during graphics recovery.
  if (lastSave != null) protectedSave = true;
}
if (![0, 1, 2, 3].includes(prefs.quality)) prefs.quality = 1;
if (!fieldSpecies.includes(prefs.animal)) prefs.animal = "cockatoo";
prefs.sensitivity = Math.max(0.5, Math.min(1.6, prefs.sensitivity));
if (!["life", "survival"].includes(prefs.extraMode)) prefs.extraMode = "";
if (!Object.keys(difficulties).includes(prefs.difficulty)) prefs.difficulty = "normal";
const book = new FieldJournal(savedProgress, savedWorld, records);
function snapshot() {
  if (trip?.kind === "life") book[trip.id].life = trip.snapshot();
  else if (trip?.kind === "survival") book[trip.id].survival[trip.difficulty] = trip.snapshot();
  else if (trip) records[trip.id] = trip.snapshot();
  return {
    game: "through-wild-eyes",
    version: 2,
    prefs,
    adventures: { version: 1, ...records },
    world: simulation?.snapshot() ?? savedWorld,
    progression: book,
  };
}
function save() {
  // Initial placement can call save before the renderer has drawn a usable frame.
  if (busy) return;
  try {
    if (protectedSave || localStorage.getItem(prefKey) !== lastSave) {
      storageOK = false;
      return;
    }
    const data = JSON.stringify(snapshot());
    localStorage.setItem(prefKey, data);
    lastSave = data;
    storageOK = true;
  } catch {
    storageOK = false;
  }
}
const introductions = {cockatoo: 1, fox: 2, duck: 4};
const modeHelp = {
  life: "Grow up, raise a family and play as your young.",
  survival: "Find food and shelter through changing days.",
  adventure: "Follow a short route through the trees or along the river.",
  living: "Learn to fly, find food and meet wildlife.",
  roam: "Meet wildlife and walkers. No needs or goals.",
};
const modes = ["life", "survival", "adventure", "living", "roam"];
function chooseMode(mode) {
  prefs.extraMode = mode === "life" || mode === "survival" ? mode : "";
  prefs.living = mode !== "roam";
  prefs.adventure = mode === "adventure";
  for (const id of modes) $(id).setAttribute("aria-pressed", String(mode === id));
  document.querySelector(".choose").classList.add("river");
  $("modeNote").textContent = modeHelp[mode];
  const recommend = mode === "living" && !(prefs.lessons & introductions.cockatoo);
  $("cockatoo").classList.toggle("recommended", recommend);
  const duckLife = book.duck.life;
  $("duck").querySelector("small").textContent =
    mode === "life" ? duckLife?.index ? "Continue · " + (duckLife.index+1) + "/10" : "Generation " + ((duckLife?.round || 0)+1)
    : mode === "survival" ? "River refuge" : mode === "adventure" ?
      ["River Explorer","Finding Breakfast","Family Crossing","Safe Waters"][(records.duck?.round || 0) % 4] : "Paddle & dabble";
  for (const id of ["cockatoo", "fox"]) {
    const bird = id === "cockatoo";
    const life = book[id].life;
    $(id).querySelector("small").textContent =
      mode === "life"
        ? life?.index
          ? "Continue · " + (life.index + 1) + "/10"
          : "Generation " + ((life?.round || 0) + 1)
        : mode === "survival"
          ? bird
            ? "Day forager"
            : "Night forager"
          : prefs.adventure
            ? bird
              ? "Morning chorus"
              : "Before dawn"
            : bird
              ? recommend ? "Start here" : "Glide & perch"
              : "Drop & hang";
  }
}
chooseMode(prefs.extraMode || (prefs.adventure ? "adventure" : prefs.living ? "living" : "roam"));
for (const mode of modes)
  $(mode).onclick = () => {
    chooseMode(mode);
    save();
  };
window.addEventListener("pagehide", () => {
  if (active) save();
});
const audio = breeze();
let game,
  park,
  loadedQuality,
  active = false,
  failed = false,
  busy = false,
  attemptedAnimal,
  download,
  graphics,
  interrupted,
  restored = false;
const sheet = $("sheet");
let page;
function briefing() {
  const fresh = trip.seconds < 1 && !trip.index;
  $("routeIcon").innerHTML = svg(trip.id === "duck" ? "duck" : trip.id === "cockatoo" ? "sun" : "moon");
  $("routeStatus").textContent = fresh
    ? "Adventure · " + trip.steps.length + " goals"
    : "Goal " + (trip.index + 1) + " of " + trip.steps.length;
  if (trip.kind === "life")
    $("routeStatus").textContent = "Generation " + (trip.round + 1) + " · " + trip.stage;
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
  $("ok").textContent = trip.id === "duck" ? (fresh ? "Start paddling" : "Continue") : fresh ? "Begin flight" : "Continue flight";
}
function completed() {
  if (!trip || trip.goal || !active) return;
  const life = trip.kind === "life";
  if (!life) book[trip.id].adventures++;
  $("finishCaption").textContent = life
    ? "Generation " + (trip.round + 1) + " complete"
    : "Adventure complete";
  $("nextRun").textContent = life ? "Play as your descendant" : "Try another route";
  $("endingTitle").textContent = trip.route.title;
  $("ending").textContent = trip.route.closing;
  const time = Math.floor(trip.seconds / 60) + "m " + Math.floor(trip.seconds % 60) + "s";
  const animal = trip.world.animal;
  $("results").textContent =
    Math.round(trip.distance) +
    (trip.id === "duck" ? " m travelled · " : " m flown · ") +
    time +
    " · " +
    (life
      ? "Family raised"
      : trip.id === "duck" ? animal.meals + " meals" : trip.id === "fox"
        ? animal.pollinated + " pollinations"
        : "Flock reunited");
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
  if (active) {
    save();
    if (prefs.living && which === "paused") guide.summary(storageOK);
  }
  page = which;
  for (const a of document.querySelectorAll("article")) a.hidden = a.id !== which;
  $("ok").textContent =
    {
      paused: "Resume flight",
      error: "Retry",
      controlsPage: "Done",
      atlas: "Back",
      fieldbook: "Done",
      rescued: "Try again",
    }[which] || "Got it";
  $("close").hidden = which === "error";
  sheet.scrollTop = 0;
  if (!sheet.open) sheet.showModal();
}
function back() {
  if (page === "challenge") {
    sheet.close();
    return;
  }
  if (page === "finish") {
    $("home").click();
    return;
  }
  if (page === "error") {
    if (restored) resumeGraphics();
    else restart(false);
    return;
  }
  if (page === "controlsPage" && game && prefs.quality !== loadedQuality) {
    location.reload();
    return;
  }
  if (active && page !== "paused" && page !== "briefing" && page !== "rescued") {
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
$("ok").onclick = () => {
  if (page === "challenge") {
    sheet.close();
    start(selectedAnimal);
  } else back();
};
$("settings").onclick = $("options").onclick = () => panel("controlsPage");
$("showMap").onclick = () => {
  game.drawMap();
  panel("atlas");
};
$("light").onchange = () => park.setLight($("light").value);
$("low").onclick = () => restart(true);
$("hud").classList.toggle("left", prefs.left);
$("hud").classList.toggle("simple", prefs.simple);
$("replayLessons").onclick = () => {
  prefs.lessons = 0;
  save();
  $("replayLessons").textContent = "Ready for your next Living World start";
  if (!active) chooseMode("living");
};
for (const key of ["quality", "sensitivity", "left", "reduced", "simple"]) {
  const control = $(key),
    check = control.type === "checkbox";
  control[check ? "checked" : "value"] = prefs[key];
  control.oninput = () => {
    prefs[key] = check ? control.checked : Number(control.value);
    $("hud").classList.toggle("left", prefs.left);
    $("hud").classList.toggle("simple", prefs.simple);
    const restart = game && prefs.quality !== loadedQuality;
    $("ok").textContent = restart ? "Restart with new graphics" : "Done";
    $("qualityNote").textContent = restart
      ? "Changing graphics restarts the game."
      : (graphics?.note ?? "Choose Low for a lighter start.");
    save();
  };
}
$("home").onclick = () => {
  sheet.close();
  game.stop();
  trip = null;
  attemptedAnimal = null;
  active = false;
  $("hud").hidden = true;
  $("menu").hidden = false;
  chooseMode(prefs.extraMode || (prefs.adventure ? "adventure" : prefs.living ? "living" : "roam"));
  $(prefs.animal).focus();
};
[...$("spots").children].forEach(
  (b, i) =>
    (b.onclick = () => {
      game.reset(i);
      back();
    }),
);
// Only an explicit retry may restart the selected animal. Consume this request
// before loading anything so repeated failures cannot trigger a reload loop.
const restartKey = "twe.restart." + location.pathname;
function restart(low) {
  try {
    sessionStorage.setItem(restartKey, JSON.stringify({ animal: attemptedAnimal, low }));
  } catch {
    // With storage disabled the normal menu is still available after reload.
  }
  location.reload();
}
function resumeRequestedFlight() {
  let request;
  try {
    const raw = sessionStorage.getItem(restartKey);
    sessionStorage.removeItem(restartKey);
    request = JSON.parse(raw);
  } catch {
    return;
  }
  if (request?.low === true) {
    prefs.quality = 0;
    $("quality").value = "0";
  }
  if (fieldSpecies.includes(request?.animal) && !$(request.animal).hidden) start(request.animal);
}

function fail(issue) {
  if (failed) return;
  failed = true;
  download?.abort();
  game?.stop();
  audio.play(false);
  const playing = active && !busy;
  if (playing) save();
  interrupted =
    playing && issue.code === "context-lost"
      ? { panel: sheet.open ? page : null, label: $("ok").textContent }
      : null;
  active = false;
  const card = $("error");
  card.dataset.reason = issue.code;
  card.querySelector("h2").textContent = issue.title;
  card.querySelector("p").textContent =
    issue.code === "context-lost" && !playing
      ? "Graphics stopped while opening the park. Retry or restart on Low to use less memory."
      : issue.message;
  card.querySelector("details").open = false;
  $("diagnostic").textContent = [
    issue.code,
    ["Low", "Medium", "High", "Ultra"][loadedQuality ?? prefs.quality],
    graphics?.detail,
    issue.detail,
  ]
    .filter(Boolean)
    .join(" · ");
  $("recoveryStatus").textContent = !playing
    ? ""
    : storageOK
      ? "Progress saved. A restart returns you to a safe starting point."
      : "Could not save this session. Restarting may lose recent progress.";
  $("recoveryExport").hidden = !playing || storageOK || protectedSave;
  panel("error");
  $("ok").focus({ preventScroll: true });
}
$("world").addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  fail(flightStartup.lost());
});
$("world").addEventListener("webglcontextrestored", () => {
  // Three.js resets its GL resources on this event. Leave the simulation
  // stopped until the renderer has reset and the player chooses to resume.
  if (!interrupted || !failed) return;
  restored = true;
  $("error").querySelector("h2").textContent = "Graphics restored";
  $("error").querySelector("p").textContent = "Resume where you left off, or restart on Low.";
  $("ok").textContent = "Resume";
});
function resumeGraphics() {
  const previous = interrupted;
  interrupted = null;
  restored = failed = false;
  sheet.close();
  active = true;
  try {
    park.renderer.shadowMap.needsUpdate = true;
    game.run();
    flightStartup.checkFrame(park.renderer);
    if (previous.panel) {
      panel(previous.panel);
      $("ok").textContent = previous.label;
    } else if (document.hidden) panel("paused");
    else audio.play(true);
  } catch (err) {
    fail(err instanceof flightStartup.Issue ? err : flightStartup.rendererFailure(err));
  }
}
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
async function prepare() {
  const canvas = $("world");
  const small = matchMedia("(pointer:coarse)").matches || innerWidth < 800;
  graphics = flightStartup.graphics(canvas, prefs.quality, small);
  loadedQuality = prefs.quality = graphics.quality;
  const control = $("quality");
  control.value = String(loadedQuality);
  control.disabled = graphics.ceiling === 0;
  for (const option of control.options) option.disabled = Number(option.value) > graphics.ceiling;
  $("qualityNote").textContent = graphics.note;

  const label = $("loading").querySelector("span");
  download = new AbortController();
  let assets;
  try {
    assets = await flightStartup.download($("loading").querySelector("progress"), label, download);
  } finally {
    download = null;
  }
  if (failed) return;
  label.textContent = "Building the canopy…";
  await new Promise((resolve) => setTimeout(resolve, 40));
  if (failed) return;
  park = habitat(canvas, assets, loadedQuality, graphics.gl);
  simulation = new LivingWorld(savedWorld);
  guide = branchGuide = createGuide(park, simulation, save, audio, completed, book, recoverRun);
  game = flight(park, audio, prefs, guide);
}
for (const id of fieldSpecies)
  $(id).onclick = () => (prefs.extraMode === "survival" ? pickDifficulty(id) : start(id));
async function start(id) {
  if (busy || failed) return;
  busy = true;
  attemptedAnimal = id;
  audio.unlock();
  $("loading").hidden = false;
  $("info").hidden = $("book").hidden = $("top").hidden = true;
  document.querySelector(".start").hidden = true;
  try {
    if (!game) await prepare();
    if (failed) return;
    $("menu").hidden = true;
    $("hud").hidden = false;
    const species = wildlife[id];
    prefs.animal = id;
    trip =
      species.aquatic && prefs.extraMode === "survival"
        ? new RiverSurvival(species, LivingWorld, book.duck.survival[prefs.difficulty], prefs.difficulty)
        : species.aquatic && (prefs.extraMode === "life" || prefs.adventure)
          ? new RiverJourney(species, LivingWorld, prefs.adventure ? records.duck : book.duck.life, !prefs.adventure)
          : prefs.extraMode === "life"
        ? new LifeStory(species, LivingWorld, book[id].life)
        : prefs.extraMode === "survival"
          ? new Survival(
              species,
              LivingWorld,
              book[id].survival[prefs.difficulty],
              prefs.difficulty,
              park,
            )
          : prefs.adventure
            ? new Adventure(species, LivingWorld, records[id])
            : null;
    const survival = trip?.kind === "survival";
    $("guideName").textContent = trip?.kind === "life" ? "Life story" : "Adventure guide";
    $("itinerary").hidden = !trip || survival;
    $("routeKey").hidden = !trip;

    $("hud").classList.toggle("adventure", !!trip);
    $("hud").classList.toggle("living", prefs.living || !!species.aquatic);
    $("pauseTitle").textContent = survival
      ? "Survival"
      : trip
        ? trip.route.title
        : prefs.living
          ? "Living World"
          : "Free Roam";
    $("roamOptions").hidden = prefs.living;
    $("livingOptions").hidden = !prefs.living;
    $("animal").textContent = species.name;
    $("light").value = species.light;
    park.setLight(species.light);
    const aquatic = !!species.aquatic;
    if (aquatic) {
      branchGuide.select(species, false);
      riverGuide ??= createRiverGuide(park, simulation, book, save, flightMargin);
    } else riverGuide?.hide();
    guide = aquatic ? riverGuide : branchGuide;
    $("waterKey").hidden = !aquatic;
    $("map").setAttribute(
      "aria-label",
      aquatic
        ? "North-facing river map and feeding patches"
        : "North-facing map of branches, river and flight area",
    );
    $("treeKey").hidden = aquatic;
    $("legend").hidden = !aquatic && !prefs.living;
    $("spotLabel").textContent = aquatic ? "Start on another stretch" : "Start from another tree";
    $("showMap").querySelector("span").textContent = aquatic ? "River map" : "Branch map";
    const labels = aquatic ? ["Bend", "Pool", "Inlet"] : ["House", "River", "Gates"];
    [...$("spots").children].forEach((b, i) => (b.textContent = labels[i]));
    game.select(species, trip, aquatic ? guide : null);
    game.run();
    flightStartup.checkFrame(park.renderer);
    if (failed) return;
    busy = false;
    active = true;
    save();
    audio.play(true);
    if (survival) {
      $("hint").textContent = trip.weather + " · " + trip.goal.tip;
    } else if (trip) briefing();
    else if (document.hidden) panel("paused");
  } catch (err) {
    fail(err instanceof flightStartup.Issue ? err : flightStartup.rendererFailure(err));
  } finally {
    $("loading").hidden = true;
    $("info").hidden = $("book").hidden = $("top").hidden = false;
    document.querySelector(".start").hidden = false;
    busy = false;
  }
}
// Download after the menu is ready. Only the player can replace a running build.
async function offlineGame() {
  const status = $("offlineStatus"), apply = $("applyBuild"), retry = $("repairBuild");
  let registration, applying = false, timer, reloaded = false;
  function show(text, repair = false) {
    status.textContent = text;
    retry.hidden = !repair;
  }
  function ready() {
    clearTimeout(timer);
    apply.hidden = $("updateNotice").hidden = false;
    $("options").classList.add("pending");
    show("A new build is downloaded. Save and reopen at your checkpoint.");
  }
  function failedDownload() {
    show("Download incomplete. Keep this tab open and reconnect to retry.",true);
  }
  function check() {
    if (registration?.waiting) return ready();
    const worker = registration?.active;
    if (worker?.state === "activated") worker.postMessage({type:"status"});
  }
  function watch(worker) {
    if (!worker) return;
    show("Downloading files for offline play…");
    clearTimeout(timer);
    timer = setTimeout(failedDownload,65000);
    function changed() {
      if (worker.state === "redundant") failedDownload();
      if (worker.state === "installed" && registration.active) ready();
      if (worker.state === "activated") check();
    }
    worker.addEventListener("statechange",changed);
    changed();
  }
  async function register() {
    show("Checking offline files…");
    try {
      registration = await navigator.serviceWorker.register(new URL("sw.js",location.href),{updateViaCache:"none"});
      registration.onupdatefound = () => watch(registration.installing);
      if (registration.installing) watch(registration.installing);
      else if (registration.active?.state === "activating") watch(registration.active);
      else check();
    } catch { failedDownload(); }
  }
  $("updateNotice").onclick = () => panel("controlsPage");
  try {
    const sw = navigator.serviceWorker;
    if (!sw) return show("Offline play is unavailable in this browser.");
    sw.addEventListener("message",e => {
      const data = e.data;
      if (data?.type === "other-tabs" && applying) {
        applying = false;
        apply.disabled = false;
        clearTimeout(timer);
        show("Close the other beta tabs and try again.");
      }
      if (data?.type === "recheck") check();
      if (data?.type === "status" && !registration?.waiting && !registration?.installing) {
        clearTimeout(timer);
        if (data.required) failedDownload();
        else if (data.textures) show("Game ready offline. Some landscape textures are missing.",true);
        else show("Ready offline · Game and landscape downloaded");
      }
    });
    // WebKit can signal controllerchange while activate is waiting for the
    // remaining texture responses. Keep the original document alive until
    // the exact worker we selected is active and controls this tab.
    let installing;
    function finishUpdate() {
      if (applying && !reloaded && installing?.state === "activated" && sw.controller === installing) {
        clearTimeout(timer);
        reloaded = true;
        restart(false);
      }
    }
    sw.addEventListener("controllerchange", finishUpdate);
    apply.onclick = () => {
      if (!registration?.waiting || applying || busy) return;
      save();
      if (!storageOK) return show("Update paused. Export your save or resolve the storage warning first.");
      apply.disabled = applying = true;
      show("Checkpoint saved. Applying the update…");
      installing = registration.waiting;
      installing.addEventListener("statechange", finishUpdate);
      installing.postMessage({type:"apply"});
      timer = setTimeout(() => {
        finishUpdate();
        if (!reloaded) {
          apply.disabled = applying = false;
          show("Update paused. Reopen the game to retry.");
        }
      },20000);
    };
    retry.onclick = () => {
      if (!registration?.active || registration.active.state !== "activated") return register();
      show("Retrying the offline download…");
      clearTimeout(timer);
      timer = setTimeout(failedDownload,65000);
      registration.active.postMessage({type:"repair"});
      registration.update().catch(failedDownload);
    };
    window.addEventListener("online",() => registration?.update().catch(()=>{}));
    document.addEventListener("visibilitychange",() => {
      if (!document.hidden && registration) {
        check();
        registration.update().catch(()=>{});
      }
    });
    await register();
  } catch { show("Offline storage blocked. Play in a separate tab to enable downloads."); }
}
offlineGame();

let selectedAnimal, pendingImport;
function pickDifficulty(id) {
  selectedAnimal = id;
  $("challengeAnimal").textContent =
    id === "duck" ? "Pacific black duck" : id === "fox" ? "Grey-headed flying fox" : "Sulphur-crested cockatoo";
  $("forecast").textContent =
    id === "duck" ? "Dabble, drink and float in quiet water. Lead the young on family days." : id === "fox"
      ? "Glide in headwinds to save energy. Return to a roost before daylight."
      : "Dry heat increases thirst. Drink at the bank and rest under cover.";
  panel("challenge");
  const buttons = [];
  function highlight(key) {
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.value === key));
    $("ok").textContent = book[id].survival[key] ? "Resume survival" : "Start survival";
  }
  for (const [key, [name, desc]] of Object.entries(difficulties)) {
    const button = document.createElement("button"),
      title = document.createElement("strong"),
      description = document.createElement("small");
    const prior = book[id].survival[key];
    button.value = key;
    title.textContent =
      name + (prior ? " · Day " + (prior.days + 1) + " · Best " + prior.best : "");
    description.textContent = desc;
    button.append(title, description);
    button.onclick = () => {
      prefs.difficulty = key;
      highlight(key);
      save();
    };
    buttons.push(button);
  }
  $("intensities").replaceChildren(...buttons);
  highlight(prefs.difficulty);
}
function recoverRun() {
  if (!active || trip?.kind !== "survival") return;
  const run = trip;
  const reason =
    run.security <= 0
      ? "Exposure"
      : run.world.animal.water <= 0
        ? "Thirst"
        : run.world.animal.food <= 0
          ? "Hunger"
          : "Exhaustion";
  $("rescueText").textContent =
    reason + " cut this trip short. Safe returns this run · " + run.days + " · Best " + run.best;
  game.stop();
  run.recover();
  game.select(wildlife[run.id], run, run.id === "duck" ? riverGuide : null);
  panel("rescued");
}

function showBook(id) {
  const a = book[id];
  for (const [button, animal] of [
    ["birdTab", "cockatoo"],
    ["foxTab", "fox"],
    ["duckTab", "duck"],
  ]) {
    $(button).setAttribute("aria-pressed", String(id === animal));
  }
  const best = Math.max(0, ...Object.values(a.survival).map((s) => s?.best ?? 0));
  const lives = a.life?.round ?? 0;
  $("career").textContent = [
    lives + (lives === 1 ? " life story" : " life stories"),
    a.adventures + (a.adventures === 1 ? " adventure" : " adventures"),
    best + (best === 1 ? " safe return" : " safe returns in a row"),
  ].join(" · ");
  const skills = book.skills(id);
  $("skills").replaceChildren(
    ...skills.map(([name, n, target, unit]) => {
      const row = document.createElement("div"),
        title = document.createElement("span"),
        bar = document.createElement("progress");
      title.textContent = name + " · " + n + " / " + target + " " + unit;
      bar.max = target;
      bar.value = Math.min(n, target);
      bar.setAttribute("aria-label", name);
      row.append(title, bar);
      return row;
    }),
  );
  $("efficiency").textContent =
    Math.round(100 * (1 - book.efficiency(id))) +
    "% less glide energy used in Survival and Life Story.";
  const areas = book.areas(id);
  $("habitatTitle").textContent = "Habitats · " + areas.length + "/" + habitatAreas.length;
  function tag([text, earned]) {
    const el = document.createElement("span");
    el.classList.toggle("earned", earned);
    el.textContent = (earned ? "✓ " : "○ ") + text;
    return el;
  }
  $("areas").replaceChildren(...habitatAreas.map(([name]) => tag([name, areas.includes(name)])));
  if (id === "duck") {
    $("career").textContent += " · " + Math.floor(a.swim) + " m paddled";
    $("efficiency").textContent = "Paddle to plant patches, dabble and return to open water.";
    $("habitatTitle").textContent = "Feeding patches · " + a.sites.length + "/5";
    $("areas").replaceChildren(
      ...["Bend", "Pool", "Inlet", "Far bank", "Reed bed"].map((v, i) =>
        tag([v, a.sites.includes(i)]),
      ),
    );
  }
  $("awards").replaceChildren(...book.achievements(id).map(tag));
}
$("book").onclick = $("viewBook").onclick = () => {
  panel("fieldbook");
  pendingImport = null;
  $("replaceSave").hidden = true;
  $("transfer").hidden = active;
  $("fileStatus").textContent = protectedSave
    ? "This save is newer or unreadable. Transfers disabled."
    : previewBuild ? "Beta save only. Import an exported game to copy progress here." : "Export all animals and modes to one file.";
  $("importSave").disabled = $("exportSave").disabled = protectedSave;
  showBook(prefs.animal);
};
$("birdTab").onclick = () => showBook("cockatoo");
$("foxTab").onclick = () => showBook("fox");
$("duckTab").onclick = () => showBook("duck");
$("recoveryExport").onclick = $("exportSave").onclick = () => {
  const blob = new Blob([JSON.stringify(snapshot())], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "through-wild-eyes-" + new Date().toISOString().slice(0, 10) + ".json";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
};
$("importSave").onclick = () => {
  $("saveFile").value = "";
  $("saveFile").click();
};
$("saveFile").onchange = async () => {
  pendingImport = null;
  $("replaceSave").hidden = true;
  const file = $("saveFile").files[0];
  if (!file) return;
  try {
    if (file.size > 131072) throw new Error("Size");
    const candidate = readBackup(await file.text());
    if (file !== $("saveFile").files[0] || page !== "fieldbook" || active) return;
    pendingImport = candidate;
    $("fileStatus").textContent =
      "This will replace all local progress and settings for all three animals. Export first to keep a copy.";
    $("replaceSave").hidden = false;
  } catch {
    $("fileStatus").textContent = "Could not read this backup. Your current save is unchanged.";
  }
};
$("replaceSave").onclick = () => {
  if (!pendingImport || active || protectedSave) return;
  try {
    if (localStorage.getItem(prefKey) !== lastSave) {
      $("fileStatus").textContent = "Another tab saved progress. Reload before importing.";
      pendingImport = null;
      $("replaceSave").hidden = true;
      return;
    }
    localStorage.setItem(prefKey, JSON.stringify(pendingImport));
    location.reload();
  } catch {
    $("fileStatus").textContent = "Storage is unavailable. The backup was not imported.";
  }
};

// The bootstrap checks this only after the entire menu has initialised.
const flightReady = true;
