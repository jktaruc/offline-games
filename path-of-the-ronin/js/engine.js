// Simple state
const state = { strength: 0, honor: 0, discipline: 0 };

// Audio, typewriter, and meta systems
let audioCtx = null;
let currentTheme = null;
let currentNodes = [];
let audioMuted = false;
let typingTimer = null;
let pathHistory = [];
const unlockedWisdom = new Set();
const wisdomText = {
  forest_intro: "Even in places of fear, a quiet mind sees the hidden paths.",
  oni_mask_intro: "Power is a tool, not a master. The danger lies in forgetting the difference.",
  oni_mask_break: "Sometimes the bravest act is to destroy what could make you unstoppable.",
  village_help: "Strength earns respect. Honor earns trust.",
  ending_oni_power: "True discipline is not refusing power, but guiding it.",
  ending_masterless: "Some paths end alone—but even then, your steps teach those who follow."
};

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

function stopTheme() {
  currentNodes.forEach(n => { try { n.stop(); } catch (e) {} });
  currentNodes = [];
}

function makeNoise(vol = 0.3, lowpass = 800) {
  initAudio();
  const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 2, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const noise = audioCtx.createBufferSource();
  noise.buffer = buffer;
  const gain = audioCtx.createGain();
  gain.gain.value = vol;
  const lp = audioCtx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = lowpass;
  noise.connect(lp).connect(gain).connect(audioCtx.destination);
  noise.loop = true;
  noise.start();
  currentNodes.push(noise);
}

function makeDrone(freq = 50, vol = 0.2) {
  initAudio();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.frequency.value = freq;
  gain.gain.value = vol;
  osc.connect(gain).connect(audioCtx.destination);
  osc.start();
  currentNodes.push(osc);
}

function makePulse(freq = 80, vol = 0.15) {
  initAudio();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  gain.gain.value = vol;
  osc.connect(gain).connect(audioCtx.destination);
  osc.start();
  currentNodes.push(osc);
}

function playTheme(theme) {
  if (audioMuted) return;
  if (theme === currentTheme) return;
  currentTheme = theme;
  stopTheme();
  switch (theme) {
    case "forest":
      makeNoise(0.20, 1200);
      break;
    case "shrine":
      makeNoise(0.12, 1000);
      makeDrone(440, 0.05);
      break;
    case "oni":
      makeDrone(40, 0.3);
      makeDrone(70, 0.12);
      break;
    case "duel":
      makePulse(90, 0.2);
      break;
    case "menu":
    default:
      makeNoise(0.05, 500);
      break;
  }
}

function autoTheme(id) {
  const body = document.body;
  body.classList.remove("theme-menu", "theme-forest", "theme-shrine", "theme-oni", "theme-duel");

  if (id.includes("start") || id.includes("splash")) {
    body.classList.add("theme-menu");
    return playTheme("menu");
  }
  if (id.includes("forest")) {
    body.classList.add("theme-forest");
    return playTheme("forest");
  }
  if (id.includes("shrine") || id.includes("honor")) {
    body.classList.add("theme-shrine");
    return playTheme("shrine");
  }
  if (id.includes("oni")) {
    body.classList.add("theme-oni");
    return playTheme("oni");
  }
  if (id.includes("duel") || id.includes("fight")) {
    body.classList.add("theme-duel");
    return playTheme("duel");
  }
  body.classList.add("theme-menu");
  return playTheme("menu");
}

function toggleAudio() {
  audioMuted = !audioMuted;
  const btn = document.getElementById("audio-toggle");
  if (btn) {
    if (audioMuted) {
      btn.innerHTML = '<span class="icon">🔇</span> SOUND OFF';
    } else {
      btn.innerHTML = '<span class="icon">🔊</span> SOUND ON';
    }
  }
  if (audioMuted) {
    stopTheme();
  } else {
    const lastId = pathHistory[pathHistory.length - 1] || "start";
    autoTheme(lastId);
  }
}

function updatePath(id) {
  pathHistory.push(id);
  if (pathHistory.length > 8) {
    pathHistory = pathHistory.slice(pathHistory.length - 8);
  }
  const el = document.getElementById("path-progress");
  if (!el) return;
  el.innerHTML = "";
  pathHistory.forEach((sid, idx) => {
    const pill = document.createElement("span");
    pill.className = "path-pill";
    pill.textContent = idx === 0 ? "Start" : sid.replace(/_/g, " ");
    el.appendChild(pill);
  });
}

function maybeShowWisdom(id) {
  const text = wisdomText[id];
  const el = document.getElementById("wisdom-log");
  if (!text || !el || unlockedWisdom.has(id)) return;
  unlockedWisdom.add(id);
  const div = document.createElement("div");
  div.className = "wisdom-entry";
  div.textContent = text;
  el.appendChild(div);
}

function setTypewriter(element, rawText) {
  if (!element) return;
  if (typingTimer) {
    clearInterval(typingTimer);
    typingTimer = null;
  }
  const full = (rawText || "").split("\n");
  element.innerHTML = "";
  let lineIndex = 0;
  let charIndex = 0;
  element.classList.add("typing");

  function step() {
    if (lineIndex >= full.length) {
      element.classList.remove("typing");
      clearInterval(typingTimer);
      typingTimer = null;
      return;
    }
    const line = full[lineIndex];
    if (charIndex >= line.length) {
      element.innerHTML += "<br>";
      lineIndex++;
      charIndex = 0;
      return;
    }
    const ch = line[charIndex++];
    element.innerHTML += ch;
  }

  typingTimer = setInterval(step, 18);
}

function applyStats(change) {
  if (!change) return;
  if (change.strength) state.strength += change.strength;
  if (change.honor) state.honor += change.honor;
  if (change.discipline) state.discipline += change.discipline;
}

function applySimpleStats(change) {
  if (!change) return;
  if (change.s) state.strength += change.s;
  if (change.h) state.honor += change.h;
  if (change.d) state.discipline += change.d;
}

function resetStats() {
  state.strength = 0;
  state.honor = 0;
  state.discipline = 0;
  renderStats();
}

function renderStats() {
  document.getElementById("stat-strength").textContent =
    "Strength: " + state.strength;
  document.getElementById("stat-honor").textContent =
    "Honor: " + state.honor;
  document.getElementById("stat-discipline").textContent =
    "Discipline: " + state.discipline;
}

function renderScene(id) {
  const scene = game[id];
  if (!scene) return;

  const wrapper = document.querySelector(".wrapper");
  const titleEl = document.getElementById("scene-title");
  const textEl = document.getElementById("scene-text");
  const choicesEl = document.getElementById("choices");
  const endingLabelEl = document.getElementById("ending-label");

  if (wrapper) {
    wrapper.classList.remove("fade-in");
    wrapper.classList.add("fade-out");
  }

  setTimeout(() => {
    autoTheme(id);
    updatePath(id);
    maybeShowWisdom(id);

    titleEl.textContent = scene.title || "";
    setTypewriter(textEl, scene.text || "");

    choicesEl.innerHTML = "";

    if (scene.ending && scene.endingLabel) {
      endingLabelEl.style.display = "block";
      endingLabelEl.innerHTML = scene.endingLabel;

      const share = document.createElement("div");
      share.style.marginTop = "8px";
      share.innerHTML = 'Share your ending and tag <strong>@RoninLab</strong> or use <strong>#RoninLab</strong>.';
      endingLabelEl.appendChild(share);

      const shop = document.createElement("div");
      shop.style.marginTop = "6px";
      shop.innerHTML =
        '<a href="https://www.teepublic.com/user/roninlab" target="_blank" rel="noopener noreferrer" style="color:#f9d6b4;text-decoration:none;">Visit the RoninLab shop for samurai gear →</a>';
      endingLabelEl.appendChild(shop);
    } else {
      endingLabelEl.style.display = "none";
      endingLabelEl.textContent = "";
    }

    // The old buttons remain live during the 150 ms fade. Accept one valid choice.
    let chosen = false;
    function select(next, onSelect) {
      if (chosen || !Object.prototype.hasOwnProperty.call(game, next)) return;
      chosen = true;
      if (onSelect) onSelect();
      renderScene(next);
    }

    (scene.choices || []).forEach(choice => {
      if (choice.require) {
        const r = choice.require;
        if ((r.strength && state.strength < r.strength) ||
            (r.honor && state.honor < r.honor) ||
            (r.discipline && state.discipline < r.discipline)) {
          return;
        }
      }
      const btn = document.createElement("button");
      btn.className = scene.ending ? "restart-btn" : "choice-btn";
      btn.textContent = choice.label;
      btn.onclick = () => select(choice.next, () => {
        if (choice.reset) {
          resetStats();
          pathHistory = [];
          const el = document.getElementById("path-progress");
          if (el) el.innerHTML = "";
          const w = document.getElementById("wisdom-log");
          if (w) w.innerHTML = "";
        } else if (choice.stats) {
          applyStats(choice.stats);
        }
      });
      choicesEl.appendChild(btn);
    });

    // Golden true ending option if stats qualify and not an oni ending
    if (scene.ending) {
      const isOniEnding = id.indexOf("ending_oni_") === 0;
      if (!isOniEnding &&
          state.honor >= 3 &&
          state.discipline >= 2 &&
          state.strength >= 1 &&
          id !== "ending_ronin_ascends") {
        const asc = document.createElement("button");
        asc.className = "restart-btn";
        asc.textContent = "Transcend the path (True Ending)";
        asc.onclick = () => select("ending_ronin_ascends");
        choicesEl.appendChild(asc);
      }
    }

    renderStats();

    if (wrapper) {
      wrapper.classList.remove("fade-out");
      wrapper.classList.add("fade-in");
      setTimeout(() => wrapper.classList.remove("fade-in"), 400);
    }
  }, 150);
}

function startGame() {
  resetStats();
  renderScene("start");
}

function showSplash() {
  const splash = document.getElementById("splash");
  if (splash) splash.style.display = "flex";
}

function beginGame() {
  const splash = document.getElementById("splash");
  if (splash) splash.style.display = "none";
  startGame();
  autoTheme("start");
}

// Show splash immediately
showSplash();

// Audio toggle hookup
const audioToggle = document.getElementById("audio-toggle");
if (audioToggle) {
  audioToggle.addEventListener("click", toggleAudio);
}

// Try to start menu ambience on load (may require user interaction in some browsers)
window.addEventListener("load", () => {
  try {
    autoTheme("start");
  } catch (e) {}
});

// Disable right click
document.addEventListener("contextmenu", e => e.preventDefault());

// Disable common DevTools shortcuts
document.addEventListener("keydown", function (e) {
  const k = e.key.toUpperCase();
  if (k === "F12") e.preventDefault();
  if (e.ctrlKey && e.shiftKey && (k === "I" || k === "J" || k === "C")) e.preventDefault();
  if (e.ctrlKey && k === "U") e.preventDefault();
});

// Auto-clear console every 200ms
(function antiDebug() {
  setInterval(function () {
    try { console.clear(); } catch (e) {}
  }, 200);
})();
