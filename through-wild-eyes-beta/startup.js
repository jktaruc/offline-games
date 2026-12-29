// Probe the actual play canvas. A second probe canvas can consume the last
// available WebGL context on memory-constrained tablets.
const flightStartup = (() => {
  class Issue extends Error {
    constructor(code, title, message, detail = "") {
      super(message);
      this.code = code;
      this.title = title;
      this.detail = detail;
    }
  }

  function graphics(canvas, requested, small) {
    const attempts = [];
    function open(type, antialias = false) {
      try {
        const context = canvas.getContext(type, { antialias, alpha: false });
        if (context) return context;
        attempts.push(type + (antialias ? " with antialiasing" : "") + " unavailable");
      } catch (err) {
        attempts.push(type + " " + err.name);
      }
    }

    const smooth = !small && requested >= 2;
    const first = open("webgl2", smooth);
    const gl2 = first || (smooth && open("webgl2"));
    const gl = gl2 || open("webgl");
    if (!gl)
      throw new Issue(
        "no-context",
        "3D graphics unavailable",
        "This browser could not start WebGL. Close other 3D tabs and retry, or use the park map. Low also needs WebGL.",
        attempts.join(" · "),
      );
    if (gl.isContextLost()) throw lost();
    const attributes = gl.getParameter(gl.MAX_VERTEX_ATTRIBS);
    const texture = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const buffer = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
    const version = gl2 ? "WebGL 2" : "WebGL 1";
    const detail = [
      version,
      attributes + " attributes",
      "texture " + texture,
      "buffer " + buffer,
    ].join(" · ");
    const missing = [];
    if (!gl2) {
      for (const ext of ["ANGLE_instanced_arrays", "OES_element_index_uint"])
        if (!gl.getExtension(ext)) missing.push(ext);
    }
    if (attributes < 10) missing.push("10 vertex attributes");
    if (texture < 1024) missing.push("1024 px textures");
    if (missing.length)
      throw new Issue(
        "unsupported",
        "Graphics features missing",
        version +
          " started, but this device lacks a feature needed even on Low. Try another browser or open the map.",
        detail + " · Requires " + missing.join(", "),
      );

    // The far ground is 1024 px on Low and 2048 px otherwise. High and
    // Ultra use shadow buffers of 2048 and 4096 px respectively.
    const limit = Math.min(texture, buffer);
    const ceiling = !gl2 || texture < 2048 ? 0 : !first || limit < 2048 ? 1 : limit < 4096 ? 2 : 3;
    const quality = Math.min(requested, ceiling);
    let note = "Choose Low for a lighter start.";
    if (!gl2) note = "Using Low for WebGL 1 compatibility.";
    else if (quality < requested)
      note = "Using " + ["Low", "Medium", "High"][quality] + " to fit this graphics context.";
    return { gl, quality, ceiling, note, detail };
  }

  function lost() {
    return new Issue(
      "context-lost",
      "Graphics interrupted",
      "The browser paused 3D graphics. Wait for them to return, or retry now. Low uses less memory.",
    );
  }

  function rendererFailure(err) {
    return new Issue(
      "renderer",
      "The 3D view could not start",
      "Close other graphics-heavy tabs or restart on Low to use less memory.",
      err.message,
    );
  }

  function checkFrame(renderer) {
    const gl = renderer.getContext();
    if (gl.isContextLost()) throw lost();
    if (gl.getError() === gl.OUT_OF_MEMORY)
      throw rendererFailure(new Error("WebGL ran out of memory"));
    if (renderer.info.programs?.some((p) => p.diagnostics?.runnable === false))
      throw rendererFailure(new Error("WebGL shader failed to link"));
  }

  // Preserve the order of the seven arguments consumed by habitat().
  const data = {
    "park.json": (d) =>
      ["park", "water", "roads", "bridges", "buildings", "surfaces"].every((k) =>
        Array.isArray(d[k]),
      ) && d.bridges.length,
    "outlines.json": (d) => Array.isArray(d[925449559]?.points),
    "terrain.bin": (d) => d.byteLength === 385 * 513,
    "relief.bin": (d) => d.byteLength === 129 * 97 * 2,
    "profiles.json": (d) =>
      Array.isArray(d) && d.length >= 4 && d.every((p) => Array.isArray(p.wood)),
    "groves.json": (d) =>
      Array.isArray(d) && d.length && d.every((p) => Array.isArray(p) && p.length === 4),
    "context.bin": (d) => d.byteLength > 0 && d.byteLength % 6 === 0,
  };
  // A script may fire load even for a truncated HTTP 200 or an evaluation error.
  const shared = {
    "three.min.js": () => THREE.WebGLRenderer,
    "heritage.js": () => heritage,
    "vegetation.js": () => forest,
    "landscape.js": () => landscape,
  };
  const local = {
    "habitat.js": () => habitat,
    "coat.js": () => wildlifeMesh,
    "cockatoo.js": () => cockatoo,
    "motion.js": () => flight,
    "simulation.js": () => LivingWorld,
    "foraging.js": () => createGuide,
    "ecosystem.js": () => createEcosystem,
    "adventures.js": () => LifeStory,
    "flock.js": () => makeFlock,
    "family.js": () => familyActor,
    "survival.js": () => Survival,
    "flying-fox.js": () => flyingFox,
    "duck.js": () => blackDuck,
    "river.js": () => createRiverGuide,
    "waterways.js": () => RiverJourney,
    "species.js": () => wildlife.duck.controller,
  };

  function script(url, signal) {
    return new Promise((resolve, reject) => {
      const tag = document.createElement("script");
      tag.src = url;
      const cancel = () => {
        tag.remove();
        reject(new Error("Cancelled"));
      };
      signal.addEventListener("abort", cancel, { once: true });
      tag.onload = () => {
        signal.removeEventListener("abort", cancel);
        resolve();
      };
      tag.onerror = () => reject(new Error("Script unavailable"));
      document.head.append(tag);
    });
  }

  async function download(progress, label, controller) {
    const { signal } = controller;
    const pending = new Set([...Object.keys(data), ...Object.keys(shared), ...Object.keys(local)]);
    const parallel = [...pending].filter((name) => name !== "species.js");
    progress.max = pending.size;
    progress.value = 0;
    label.textContent = "Connecting…";
    let timer;
    // Reject independently of abort completion, including a stalled response body.
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(
        () =>
          reject(
            new Issue(
              "timeout",
              "Download timed out",
              "The park did not finish loading. Check your connection and retry.",
              "18 s · Waiting for " + [...pending].join(", "),
            ),
          ),
        18000,
      );
    });
    async function load(name) {
      try {
        let value;
        if (data[name]) {
          const res = await fetch(name, { signal });
          if (!res.ok) throw new Error("HTTP " + res.status);
          value = await (name.endsWith(".bin") ? res.arrayBuffer() : res.json());
          if (!data[name](value)) throw new Error("Invalid data");
        } else {
          const base = shared[name] ? document.baseURI : location.href;
          await script(new URL(name, base), signal);
          const entry = shared[name] || local[name];
          if (typeof entry() !== "function") throw new Error("Incomplete script");
        }
        if (signal.aborted) return;
        pending.delete(name);
        progress.value = progress.max - pending.size;
        label.textContent = progress.value + " of " + progress.max + " files";
        return value;
      } catch (err) {
        throw new Issue(
          "asset",
          "Game file unavailable",
          "Could not load " + name + ". Check your connection and retry.",
          name + " · " + err.message,
        );
      }
    }
    try {
      const assets = await Promise.race([Promise.all(parallel.map(load)), deadline]);
      // The species registry refers to constructors defined by the other scripts.
      await Promise.race([load("species.js"), deadline]);
      return assets;
    } finally {
      clearTimeout(timer);
      controller.abort();
    }
  }

  return { Issue, graphics, lost, rendererFailure, checkFrame, download };
})();
