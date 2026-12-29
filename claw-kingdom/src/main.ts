import "@fontsource/lilita-one/latin-400.css";
import "@fontsource/fredoka/latin-600.css";
import "./style.css";
import {
  createIcons,
  Volume2,
  VolumeX,
  Plus,
  PawPrint,
  Settings,
  Pause,
  Scan,
  Box,
  Layers,
  RotateCw,
  Mouse,
  X,
} from "lucide";
import R from "@dimforge/rapier3d-compat";
import { Machine, dt } from "./machine";
import { refills } from "./bed";
import { prizes } from "./prizes";
import { createView, GraphicsError } from "./view";
import { controls, $ } from "./input";
import { initial, storage, settle } from "./save";
import { AudioFX } from "./sound";
const icons = {
  Volume2,
  VolumeX,
  Plus,
  PawPrint,
  Settings,
  Pause,
  Scan,
  Box,
  Layers,
  RotateCw,
  Mouse,
  X,
};
const showIcons = () => createIcons({ icons });
const modal = document.querySelector("dialog")!,
  section = document.querySelector("section")!;
let timeout = 0;
function notify(text: string, win = false) {
  clearTimeout(timeout);
  const el = $("notice");
  el.textContent = text;
  el.classList.toggle("won", win);
  el.hidden = false;
  if (win && !document.body.classList.contains("reduce"))
    el.animate([{ scale: "0.85" }, { scale: "1.05" }, { scale: "1" }], {
      duration: 420,
    });
  timeout = window.setTimeout(() => (el.hidden = true), win ? 2600 : 1900);
}
const playfield = $("playfield");
const failure = $("failure");
$("retry").onclick = () => location.reload();
function fail(title: string, message: string) {
  if (!failure.hidden) return;
  playfield.inert = true;
  $("status").textContent = "";
  $("drop").disabled = true;
  $("turn").disabled = true;
  $("loader").hidden = true;
  if (modal.open) modal.close();
  $("failure-title").textContent = title;
  $("failure-message").textContent = message;
  failure.hidden = false;
  $("failure-title").focus();
}
$("game").addEventListener("webglcontextlost", () => {
  fail(
    "Graphics interrupted",
    "The browser stopped drawing the machine. Reload to play again. Saved prizes are safe.",
  );
});
async function init() {
  showIcons();
  const [, , profile] = await Promise.all([
    R.init(),
    document.fonts.load('80px "Lilita One"'),
    storage().catch(() => null),
  ]);
  const { data, prefs, write } = profile || {
    data: initial(),
    prefs: {
      volume: 0.5,
      muted: false,
      speed: 1,
      guide: true,
      haptics: false,
      reduce: true,
      contrast: false,
    },
    write: async () => {},
  };
  if (!profile) notify("Storage unavailable · session only");
  const save = () => write().catch(() => notify("Could not save progress"));
  const sim = new Machine();
  const refill = refills(sim);
  refill(!data.attempts);
  const view = await createView(sim);
  const debug =
    import.meta.env.DEV && location.search.includes("lab")
      ? (await import("./lab")).lab(view, sim, refill)
      : null;
  const fx = new AudioFX();
  let dirty = true,
    charged = false,
    recoveryAtDrop = 0,
    seen = 0,
    step = data.attempts ? 3 : 0;
  const lesson = () => {
    if (["DESCENDING", "CONTACT", "CLOSING"].includes(sim.state)) {
      $("lesson").textContent = "Hold a direction to nudge on contact";
      return;
    }
    $("lesson").textContent = [
      "Move the joystick toward the bear",
      "Check depth on the map or tap Top",
      "Turn the fingers into gaps · Tap Drop",
      sim.toys.length <= 12
        ? "Pause to refill for free"
        : data.practice
          ? "Free Play · Unlimited drops"
          : "Drag to inspect · Pinch to zoom",
    ][step];
  };
  function updateHUD() {
    $("tokens").querySelector("span")!.textContent = data.practice
      ? "∞"
      : String(data.tokens);
    $("book").querySelector("span")!.textContent =
      Object.keys(data.counts).length + "/10";
    $("status").textContent = sim.ready
      ? data.practice
        ? "Free Play"
        : sim.state === "READY"
          ? "Ready"
          : "Aim"
      : sim.state === "COMPLETE"
        ? seen
          ? "Won!"
          : "Retry"
        : (
            {
              DESCENDING: "Drop",
              TRANSPORTING: "Carry",
              RELEASING: "Release",
              RETURNING: "Return",
              RECOVERING: "Reset",
              GRIPPING: "Grip",
              CLOSING: "Close",
              CONTACT: "Touch",
              LIFTING: "Lift",
            } as Record<string, string>
          )[sim.state];
    $("status").classList.toggle(
      "ready",
      sim.state === "READY" && !data.practice,
    );
    $("drop").disabled = !sim.ready;
    $("turn").disabled = !sim.ready || sim.turning;
    lesson();
  }
  function preferences() {
    fx.level(prefs.muted ? 0 : prefs.volume);
    $("sound").innerHTML =
      '<i data-lucide="' + (prefs.muted ? "volume-x" : "volume-2") + '"></i>';
    $("sound").setAttribute(
      "aria-label",
      prefs.muted ? "Enable sound" : "Mute sound",
    );
    showIcons();
    document.body.classList.toggle("reduce", prefs.reduce);
    document.body.classList.toggle("contrast", prefs.contrast);
    view.setGuide(prefs.guide);
    dirty = true;
  }
  preferences();
  const open = (title: string, html: string) => {
    input.clear();
    document.querySelector("h2")!.textContent = title;
    section.innerHTML = html;
    modal.showModal();
    fx.level(0);
  };
  function freshPile() {
    if (!refill()) return;
    seen = 0;
    charged = false;
    step = 3;
    dirty = true;
    updateHUD();
    if (modal.open) modal.close();
    notify("Fresh pile · 17 plush toys");
  }
  function offerRefill() {
    open(
      "Refill the machine?",
      '<p>Replace the current pile with 17 freshly shuffled toys. Your collection and tokens stay the same.</p><button class="primary" id="shuffle">Refill for free</button><button id="keep">Keep digging</button>',
    );
    $("shuffle").onclick = freshPile;
    $("keep").onclick = () => modal.close();
  }
  function pause() {
    open(
      "Paused",
      '<button class="primary" id="resume">Resume</button><button id="how">How to play</button><button id="mode">Play mode</button><button id="refill">Refill machine</button>',
    );
    $("resume").onclick = () => modal.close();
    $("how").onclick = help;
    $("mode").onclick = modes;
    $("refill").disabled = !sim.ready || sim.turning;
    $("refill").onclick = offerRefill;
  }
  function help() {
    open(
      "Classic claw",
      '<p>Move with the joystick, arrows or WASD. Start with an exposed toy in front.</p><p>Match the gold ring to a plush on the map. Top gives a closer look. Use Turn or R to twist the fingers 30° into gaps between toys.</p><p>Drag to look around or pinch to zoom. Front resets your view.</p><p>Tap Drop or press Space. For a buried prize, aim just behind the toy on top. Release the stick after dropping, then pull toward a gap as the fingers touch.</p><p>Only prizes that fall into the left chute count. Pause to refill for free.</p><button class="primary" id="go">Play</button>',
    );
    $("go").onclick = () => modal.close();
  }
  function modes() {
    open(
      "Play mode",
      "<p>" +
        data.tokens +
        ' tokens left · 1 per drop</p><p>Free Play has unlimited attempts and keeps your finds.</p><button id="classic" ' +
        (!data.tokens || !sim.ready ? "disabled" : "") +
        '>Use tokens</button><button id="free" class="primary" ' +
        (!sim.ready ? "disabled" : "") +
        ">Free Play</button>" +
        (sim.ready ? "" : "<p>Finish the drop to switch modes.</p>"),
    );
    for (const k of ["classic", "free"])
      $(k).onclick = () => {
        data.practice = k === "free";
        updateHUD();
        void save();
        modal.close();
      };
  }
  $("pause").onclick = pause;
  $("tokens").onclick = modes;
  $("quit").onclick = () => modal.close();
  modal.onclose = () => {
    preferences();
    void save();
    $("game").focus();
  };
  $("sound").onclick = (e) => {
    // A pointer mute should not turn the next Space into a second mute.
    // Preserve native button activation when tabbing with a keyboard.
    if (e.detail > 0) $("game").focus();
    prefs.muted = !prefs.muted;
    preferences();
    fx.note(660);
    void save();
  };
  $("book").onclick = () => {
    open(
      "Starlight Friends",
      "<p>" +
        Object.keys(data.counts).length +
        ' of 10 discovered</p><div id="shelf">' +
        prizes
          .map(
            (p) =>
              '<article class="' +
              (data.counts[p.id] ? "" : "locked") +
              '"><img alt="" src="' +
              p.thumbnail +
              '">' +
              (data.counts[p.id] ? p.name + " ×" + data.counts[p.id] : "???") +
              "</article>",
          )
          .join("") +
        "</div>",
    );
  };
  $("settings").onclick = () => {
    open(
      "Settings",
      '<button id="how">How to play</button><small>Claw Kingdom · Ronin Lab · 0.1.5</small>',
    );
    $("how").onclick = help;
    for (const [key, label] of [
      ["volume", "Volume"],
      ["speed", "Sensitivity"],
      ["guide", "Aim ring and map"],
      ["haptics", "Vibration"],
      ["reduce", "Reduce motion"],
      ["contrast", "High contrast"],
    ] as const) {
      const wrap = document.createElement("label"),
        el = document.createElement("input");
      wrap.textContent = label;
      wrap.append(el);
      section.insertBefore(wrap, $("how"));
      if (key === "speed" || key === "volume") {
        el.type = "range";
        el.min = key === "speed" ? ".45" : "0";
        el.max = key === "speed" ? "1.7" : "1";
        el.step = ".05";
        el.value = String(prefs[key]);
        el.oninput = () => {
          prefs[key] = +el.value;
          if (key === "volume") prefs.muted = false;
        };
      } else {
        el.type = "checkbox";
        el.checked = prefs[key];
        el.onchange = () => (prefs[key] = el.checked);
      }
    }
  };
  function pulse(n: number) {
    if (prefs.haptics) navigator.vibrate?.(n);
  }
  $("turn").onclick = () => {
    if (playfield.inert || modal.open || !sim.turn()) return;
    dirty = true;
    fx.note(260, 0.13, 0, 410, 0.08, "triangle");
    pulse(12);
    if (step < 2) step = 2;
    updateHUD();
  };
  const input = controls(
    view,
    () => {
      if (playfield.inert || modal.open || !sim.drop()) return;
      $("notice").hidden = true;
      step = 3;
      charged = false;
      recoveryAtDrop = sim.recovered;
      seen = 0;
      fx.event(sim.state);
      pulse(22);
      updateHUD();
    },
    pause,
    (n) => {
      if (step < n) {
        step = n;
        lesson();
      }
    },
  );
  const start = () => {
    if (playfield.inert) return;
    if (window.AudioContext) fx.start();
    dirty = true;
  };
  addEventListener("pointerdown", start);
  addEventListener("keydown", start);
  for (const event of ["pointermove", "wheel", "click"])
    addEventListener(event, () => (dirty = true));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !modal.open && !playfield.inert) pause();
  });
  let scale = Math.min(devicePixelRatio, 1.65);
  addEventListener("resize", () => {
    if (playfield.inert) return;
    view.resize(scale);
    dirty = true;
  });
  const vertical = new WeakMap<object, number>();
  let lastImpact = 0;
  let last = performance.now(),
    acc = 0,
    frames = 0,
    windowStart = last,
    slow = 0;
  function tick() {
    const [x, z] = input.axis();
    if (sim.ready && (x || z)) {
      sim.aim(
        sim.claw.x + x * 0.78 * dt * prefs.speed,
        sim.claw.z + z * 0.78 * dt * prefs.speed,
      );
      fx.motor(170);
      dirty = true;
    }
    const before = sim.state;
    if (sim.turning || !sim.ready || sim.toys.some((t) => !t.body.isSleeping()))
      dirty = true;
    if (debug) dirty = true;
    if (!dirty) return;
    sim.step(x, z);
    for (const toy of sim.toys) {
      if (toy.body.isSleeping()) continue;
      const vy = toy.body.linvel().y;
      const prev = vertical.get(toy) || 0;
      if (
        prev < -0.7 &&
        vy - prev > 0.6 &&
        performance.now() - lastImpact > 120
      ) {
        fx.note(143, 0.14, 0, 54, Math.min(0.19, -prev * 0.065), "triangle");
        lastImpact = performance.now();
      }
      vertical.set(toy, vy);
    }
    if (sim.state !== before) {
      if (sim.state !== "COMPLETE" || !seen) fx.event(sim.state);
      if (sim.state === "CONTACT") pulse(18);
      if (sim.state === "COMPLETE" && !charged) {
        if (sim.recovered > recoveryAtDrop) {
          notify("Machine reset · No token spent");
        } else {
          const lastToken = !data.practice && data.tokens === 1;
          settle(data, [], true);
          charged = true;
          void save();
          notify(
            lastToken
              ? "Free Play · Unlimited drops"
              : sim.lifted
                ? "Slipped · Aim closer to the centre"
                : sim.moved
                  ? "Prize shifted · Try the new gap"
                  : sim.touchedStack
                    ? "Nudge the top toy toward a gap"
                    : sim.touched
                      ? "No hold · Turn into a gap"
                      : "Empty grab · Check depth with Top",
          );
        }
      }
    }
    if (sim.awards.length > seen) {
      const ids = sim.awards.slice(seen);
      settle(data, ids, !charged);
      charged = true;
      seen = sim.awards.length;
      void save();
      pulse(55);
      fx.note(195, 0.25, 0, 60);
      fx.win();
      const finds = ids.map((id) => {
        const name = prizes.find((p) => p.id === id)!.name;
        return data.counts[id] === 1
          ? "New · " + name
          : name + " ×" + data.counts[id];
      });
      notify(
        "★ " +
          finds.join(" + ") +
          " · " +
          Object.keys(data.counts).length +
          "/10",
        true,
      );
    }
    // Process the last chute crossing before discarding any body handles.
    // A cleared bed refills automatically. Preserve progress on a buried
    // prize until the player chooses to replace a partially cleared pile.
    if (sim.ready && !sim.turning && !sim.toys.length) freshPile();
    if (!sim.ready) fx.motor(sim.state === "LIFTING" ? 255 : 121);
  }
  let hudState = "",
    hudSeen = -1;
  function loop(now: number) {
    if (playfield.inert) return;
    requestAnimationFrame(loop);
    const elapsed = now - last;
    last = now;
    if (document.hidden || modal.open) return;
    acc = Math.min(12 * dt, acc + elapsed * 0.001);
    for (; acc >= dt; acc -= dt) tick();
    if (debug) {
      debug();
      dirty = true;
    }
    if (!dirty) return;
    if (hudState !== sim.state || hudSeen !== seen) {
      updateHUD();
      hudState = sim.state;
      hudSeen = seen;
    }
    if (sim.ready) $("turn").disabled = sim.turning;
    view.draw();
    dirty = false;
    frames++;
    if (now - windowStart > 1300) {
      const fps = (frames * 1000) / (now - windowStart);
      if (!sim.ready && fps < 27 && scale > 0.78 && ++slow >= 2) {
        scale = Math.max(0.76, scale * 0.81);
        view.resize(scale);
        slow = 0;
        dirty = true;
      }
      frames = 0;
      windowStart = now;
    }
  }
  view.draw();
  if (!failure.hidden) return;
  if (view.renderer.getContext().isContextLost())
    throw new GraphicsError("WebGL context lost at startup");
  updateHUD();
  playfield.inert = false;
  $("loader").hidden = true;
  requestAnimationFrame(loop);
  const online = () => ($("offline").hidden = navigator.onLine);
  addEventListener("online", online);
  addEventListener("offline", online);
  online();
  if (
    import.meta.env.PROD &&
    "serviceWorker" in navigator &&
    location.pathname.startsWith(import.meta.env.BASE_URL)
  ) {
    const reg = await navigator.serviceWorker.register("./sw.js", {
      scope: import.meta.env.BASE_URL,
    });
    const offer = () => {
      if (reg.waiting && navigator.serviceWorker.controller)
        $("update").hidden = false;
    };
    offer();
    reg.onupdatefound = () => {
      if (reg.installing) reg.installing.onstatechange = offer;
    };
    $("update").onclick = async () => {
      if (!sim.ready) return notify("Finish your drop first");
      if (!profile) return notify("Storage unavailable");
      pause();
      try {
        await write();
      } catch {
        modal.close();
        notify("Update paused · Could not save");
        return;
      }
      navigator.serviceWorker.addEventListener(
        "controllerchange",
        () => location.reload(),
        { once: true },
      );
      reg.waiting?.postMessage("activate");
    };
  }
}
init().catch((e) => {
  console.error(e);
  // Optional service worker setup happens after the first successful frame.
  if (!playfield.inert) {
    notify("Offline setup unavailable");
    return;
  }
  if (e instanceof GraphicsError) {
    fail(
      "3D graphics unavailable",
      "Claw Kingdom needs WebGL 2. Open the game in a browser with graphics acceleration enabled, or try another device.",
    );
  } else {
    fail(
      "Couldn’t load the game",
      "Check your connection and try again. Your saved prizes are safe.",
    );
  }
});
