const element = (id) => document.getElementById(id);
const button = element("go"),
  statusLine = element("help"),
  options = element("quality");
const views = ["gate", "path", "house", "river"];
const params = new URLSearchParams(location.search);
let startView = Math.max(0, views.indexOf(params.get("view")));
element("view").selectedIndex = startView;
options.selectedIndex = matchMedia("(pointer:coarse)").matches || innerWidth < 800 ? 1 : 2;
if (params.has("low")) options.selectedIndex = 0;
element("flat").open = false;
button.hidden = false;
let failed = false;
function fail(message) {
  failed = true;
  delete document.body.dataset.ready;
  element("intro").style.display = "grid";
  element("flat").open = true;
  statusLine.textContent = message;
  button.disabled = false;
  button.textContent = "Retry in Low";
  button.onclick = () => location.replace("?low&view=" + views[startView]);
}
const canvas = element("c");
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  fail("Graphics context lost. Your passport is saved.");
});
canvas.addEventListener("webglcontextrestored", () => location.reload());
function load(file, signal) {
  if (file.endsWith(".js"))
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.onload = resolve;
      script.onerror = () => reject(Error(file));
      script.src = file;
      document.head.append(script);
    });
  return fetch(file, { signal }).then((response) => {
    if (!response.ok) throw Error(file);
    return file.endsWith("bin") ? response.arrayBuffer() : response.json();
  });
}
button.onclick = async () => {
  startView = element("view").selectedIndex;
  button.disabled = true;
  const quality = options.selectedIndex;
  const ctrl = new AbortController();
  const files = [
    "park.json",
    "outlines.json",
    "terrain.bin",
    "relief.bin",
    "profiles.json",
    "groves.json",
    "context.bin",
    "vegetation.js",
    "three.min.js",
    "heritage.js",
    "landscape.js",
    "explorer.js",
  ];
  let completed = 0;
  const timer = setTimeout(() => {
    ctrl.abort();
    fail("Download timed out. The map is available below.");
  }, 12000);
  try {
    if (!canvas.getContext("webgl2", { antialias: quality >= 2, alpha: false })) {
      fail("WebGL 2 is unavailable. Explore the park map below.");
      return;
    }
    button.textContent = "Preparing the walk…";
    const [park, detail, grid, relief, profiles, groves, context] = await Promise.all(
      files.map((file) =>
        load(file, ctrl.signal).then((x) => {
          if (!failed) button.textContent = "Loaded " + ++completed + " of " + files.length;
          return x;
        }),
      ),
    );
    if (failed) return;
    if (grid.byteLength !== 385 * 513) throw Error("Invalid terrain");
    button.textContent = "Building the scene…";
    await new Promise((r) => setTimeout(r, 35));
    if (relief.byteLength !== 129 * 97 * 2 || context.byteLength % 6)
      throw Error("Invalid corridor data");
    const heights = Float32Array.from(new Uint8Array(grid), (b) => (b - 12) / 5);
    const patch = new DataView(relief);
    for (let j = 0; j < 97; j++)
      for (let i = 0; i < 129; i++)
        heights[385 * (240 + j) + 176 + i] = patch.getInt16(2 * (j * 129 + i), true) / 100;
    initPark(park, detail, heights, quality, profiles, groves, new DataView(context));
    if (!failed) document.body.dataset.ready = "true";
  } catch (e) {
    console.warn(e.message);
    if (!failed) fail("The scene could not load. Check your connection or use the park map.");
  } finally {
    clearTimeout(timer);
  }
};
function enableOffline() {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
}
// For direct view links, let the first frame take priority over populating the offline cache.
if (params.has("view")) button.onclick().then(enableOffline);
else enableOffline();
