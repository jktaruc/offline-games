"use strict";
const $ = (id) => document.getElementById(id);
const art = {
  flag: '<path d="M5 22V4m0 0c5-5 9 5 16 0v11c-7 5-11-5-16 0z" fill="currentColor"/>',
  arrow: '<path d="M12 2l8 19-8-4-8 4Z" fill="currentColor"/>',
  retry: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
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
    enabled = true,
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
    chime(finished) {
      if (!ctx || !enabled) return;
      const notes = finished ? [659, 784, 988, 1318] : [784, 1046];
      notes.forEach((hz, i) => {
        const t = ctx.currentTime + 0.085 * i;
        const tone = ctx.createOscillator(),
          level = ctx.createGain();
        tone.frequency.value = hz;
        level.gain.setValueAtTime(0, t);
        level.gain.linearRampToValueAtTime(0.07, t + 0.012);
        level.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
        tone.connect(level).connect(ctx.destination);
        tone.start(t);
        tone.stop(t + 0.45);
      });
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
const audio = breeze();
let game,
  trail,
  active = false,
  failed = false,
  busy = false;
const sheet = $("sheet");
let page;
function panel(which) {
  if (active) {
    game.stop();
    audio.play(false);
  }
  page = which;
  for (const a of document.querySelectorAll("article")) a.hidden = a.id !== which;
  $("ok").textContent =
    { paused: "Resume flight", error: "Retry", complete: "Fly trail again" }[which] || "Got it";
  $("close").hidden = which === "error" || which === "complete";
  sheet.scrollTop = 0;
  if (!sheet.open) sheet.showModal();
}
function back() {
  if (page === "error") {
    location.reload();
    return;
  }
  if (page === "complete") {
    changeMode(false);
    return;
  }
  if (active && page === "tips") {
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
$("ok").onclick = () => (page === "complete" ? changeMode(true) : back());

function changeMode(guided) {
  trail.setMode(guided);
  if (guided) game.reset(7);
  sheet.close();
  game.run();
  audio.play(true);
}
$("startTrail").onclick = $("restart").onclick = () => changeMode(true);
$("switchRoam").onclick = $("continueRoam").onclick = () => changeMode(false);
$("home").onclick = () => {
  sheet.close();
  game.stop();
  active = false;
  $("hud").hidden = true;
  $("menu").hidden = false;
  $("play").focus();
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
  if (!canvas.getContext("webgl2", { antialias: !small, alpha: false })) {
    fail("This game needs WebGL 2. Open the link in Safari or Chrome, or explore the park map.");
    return;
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
    "../wild-parramatta-park/habitat.js",
    "../wild-parramatta-park/cockatoo.js",
    "../wild-parramatta-park/motion.js",
    "../wild-parramatta-park/trail.js",
  ];
  const controller = new AbortController();
  const timeout = setTimeout(() => {
    controller.abort();
    fail("The park took too long to download. Check your connection and retry.");
  }, 18000);
  let count = 0;
  const progress = $("loading").querySelector("progress"),
    label = $("loading").querySelector("span");
  progress.max = payload.length;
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
        label.textContent = count + " of " + payload.length + " files";
        return result;
      }),
    );
    if (failed) return;
    label.textContent = "Building the canopy…";
    await new Promise((r) => setTimeout(r, 40));
    if (!failed) {
      const park = habitat(canvas, assets);
      trail = createTrail(park, audio, () => panel("complete"));
      game = flight(park, audio, trail);
    }
  } finally {
    clearTimeout(timeout);
  }
}
$("play").onclick = () => start(false);
$("trail").onclick = () => start(true);
async function start(guided) {
  if (busy || failed) return;
  busy = true;
  audio.unlock();
  $("loading").hidden = false;
  $("top").hidden = true;
  document.querySelector(".start").hidden = true;
  try {
    if (!game) await prepare();
    if (failed) return;
    $("menu").hidden = true;
    $("hud").hidden = false;
    active = true;
    trail.setMode(guided);
    game.reset(guided ? 7 : 0);
    game.run();
    audio.play(true);
    if (document.hidden) panel("paused");
  } catch (err) {
    console.warn(err);
    fail("The park could not start. Check your connection and retry.");
  } finally {
    $("loading").hidden = true;
    $("top").hidden = false;
    document.querySelector(".start").hidden = false;
    busy = false;
  }
}
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register(new URL("sw.js", location.href)).catch(() => {});
