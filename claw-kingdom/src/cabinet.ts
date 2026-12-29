import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type C = CanvasRenderingContext2D;
export function paint(w: number, h: number, fn: (g: C) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  fn(c.getContext("2d")!);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function gradient(g: C, h: number, ...colors: string[]) {
  const a = g.createLinearGradient(0, 0, 0, h);
  colors.forEach((c, i) => a.addColorStop(i / (colors.length - 1), c));
  return a;
}
function star(g: C, x: number, y: number, r: number, n = 5, col = "#fff9b4") {
  g.save();
  g.translate(x, y);
  g.beginPath();
  for (let i = 0; i < 2 * n; i++) {
    const a = (i * Math.PI) / n,
      d = i % 2 ? r * (n === 4 ? 0.32 : 0.58) : r;
    g.lineTo(Math.sin(a) * d, -Math.cos(a) * d);
  }
  g.closePath();
  g.lineJoin = "round";
  g.lineWidth = r * 0.19;
  g.fillStyle = g.strokeStyle = col;
  g.stroke();
  g.fill();
  g.restore();
}
function sign(g: C) {
  g.fillStyle = gradient(g, 320, "#ffb3d3", "#ff70b0", "#ff85b9");
  g.fillRect(0, 0, 1800, 320);
  for (let i = 0; i < 36; i++)
    for (let j = 0; j < 7; j++) {
      g.fillStyle = "#fff2";
      g.beginPath();
      g.arc(i * 54 + (j % 2) * 27, j * 54, 10, 0, 7);
      g.fill();
    }
  g.textAlign = "center";
  g.lineJoin = "round";
  g.font = '228px "Lilita One"';
  g.translate(912, 0);
  g.scale(1235 / g.measureText("Claw Kingdom").width, 1);
  for (const [x, s] of [
    [-g.measureText(" Kingdom").width / 2, "Claw"],
    [g.measureText("Claw ").width / 2, "Kingdom"],
  ] as const) {
    for (const [c, w, dy] of [
      ["#be468a", 46, 14],
      ["#fff5ff", 43, 0],
      ["#93205d", 26, 5],
      ["#dd347e", 22, 0],
    ] as const) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.strokeText(s, x, 228 + dy);
    }
    g.fillStyle = gradient(
      g,
      232,
      "white",
      "white",
      s === "Claw" ? "#fff5ea" : "#ffdc47",
    );
    g.fillText(s, x, 225);
  }
  g.resetTransform();
  for (const side of [1, -1]) {
    const x = 900 + side * 746;
    g.shadowBlur = 20;
    g.shadowColor = "#ffe37d";
    star(g, x, 149, 76, 5, "#fff");
    star(g, x, 149, 62, 5, "#ffda47");
    star(g, x + side * 95, 216, 24, 4, "white");
    star(g, x - side * 75, 66, 20, 4, "white");
    for (const y of [65, 160, 255]) {
      g.beginPath();
      g.arc(900 + side * 876, y, 14, 0, 7);
      g.fillStyle = "#fffdeb";
      g.fill();
    }
  }
}
function sky(g: C) {
  g.fillStyle = gradient(g, 1024, "#6750bf", "#987ee5", "#e799da", "#ffcebf");
  g.fillRect(0, 0, 1280, 1024);
  for (let i = 0; i < 133; i++) {
    const x = (i * 409) % 1280,
      y = (i * i * 61) % 1024;
    g.globalAlpha = 0.35 + (i % 5) * 0.14;
    star(
      g,
      x,
      y,
      i % 7 === 1 ? 18 : 3 + (i % 6),
      4,
      i % 2 ? "#ffffce" : "white",
    );
  }
  g.globalAlpha = 1;
  for (const k of [0, 1, 2]) {
    g.fillStyle = gradient(g, 1024, "#ffe7ff", "#ffefff", "#bfbaff");
    g.globalAlpha = 0.45 + 0.21 * k;
    g.beginPath();
    g.moveTo(0, 1024);
    for (let i = -1; i < 12; i++) {
      const y =
        510 +
        k * 143 +
        Math.sin(i * 2.5 + k) * 69 +
        Math.sin((Math.PI * i) / 11) * 213;
      g.arc(i * 130, y, 102 + (i % 3) * 27, Math.PI, Math.PI * 2);
    }
    g.lineTo(1280, 1024);
    g.fill();
  }
}
export const basic = (color: string) => new T.MeshBasicMaterial({ color });
export function enamel(colors: string[]) {
  const matcap = paint(256, 256, (g) => {
    g.fillStyle = gradient(g, 256, ...colors);
    g.fillRect(0, 0, 256, 256);
    for (const x of [18, 212]) {
      g.fillStyle = "#fff5";
      g.beginPath();
      g.ellipse(x, 116, 9, 73, x > 100 ? -0.19 : 0.19, 0, 7);
      g.fill();
    }
    const grd = g.createRadialGradient(75, 51, 1, 75, 51, 72);
    grd.addColorStop(0, "#ffffffc9");
    grd.addColorStop(1, "#ffffff00");
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
  });
  return new T.MeshMatcapMaterial({ matcap });
}
export const chrome = enamel([
  "#8272b3",
  "#f2feff",
  "#fcffff",
  "#968cc2",
  "#56507a",
  "#302852",
  "#a0a2c8",
  "#fcfbff",
  "#8275af",
]);
const pink = enamel([
  "#ffe6fb",
  "#ffaacc",
  "#ff75ac",
  "#fb569e",
  "#cc337c",
  "#ffadd5",
]);
const ivory = enamel([
  "#c9baff",
  "#fff",
  "#fff8fa",
  "#fbe4fc",
  "#d9bfe8",
  "#8e7db8",
  "#ffbee4",
]);
const purple = enamel([
  "#dba0ff",
  "#b084e7",
  "#7353ac",
  "#39276c",
  "#352354",
  "#ce89d3",
]);
const neon = basic("#fffada"),
  mint = basic("#8effff");
export function mesh<P extends T.BufferGeometry>(
  p: T.Object3D,
  geo: P,
  mat: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const m = new T.Mesh(geo, mat);
  m.position.set(x, y, z);
  p.add(m);
  return m;
}
export function box(
  p: T.Object3D,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0.015,
) {
  return mesh(
    p,
    r
      ? new RoundedBoxGeometry(w, h, d, r > 0.04 ? 2 : 1, r)
      : new T.BoxGeometry(w, h, d),
    m,
    x,
    y,
    z,
  );
}
export function print(
  p: T.Object3D,
  t: T.Texture,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
) {
  return mesh(
    p,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }),
    x,
    y,
    z,
  );
}
export function batch(p: T.Group) {
  const groups = new Map<T.Material, T.BufferGeometry[]>();
  for (const obj of [...p.children]) {
    if (!(obj instanceof T.Mesh) || obj.material.transparent) continue;
    const a = groups.get(obj.material) || [];
    obj.updateMatrix();
    const geo = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry;
    geo.applyMatrix4(obj.matrix);
    a.push(geo);
    groups.set(obj.material, a);
    p.remove(obj);
  }
  groups.forEach((a, m) => mesh(p, mergeGeometries(a), m));
}
export function cabinet(scene: T.Scene, rearHeight: number) {
  const shell = new T.Group(),
    roof = new T.Group(),
    rail = new T.Group(),
    cart = new T.Group(),
    hub = new T.Group();
  scene.add(shell, roof, rail, cart, hub);
  box(shell, purple, 0, -0.5, 0, 3.26, 0.97, 2.42, 0.13);
  box(shell, pink, 0, -0.45, 0, 3.32, 0.86, 2.46, 0.12);
  box(shell, ivory, 0, -0.39, 1.24, 3.4, 0.74, 0.31, 0.13);
  box(shell, pink, 0, -0.42, 1.32, 3.34, 0.69, 0.23, 0.12);
  box(shell, neon, 0, -0.088, 1.41, 3.1, 0.016, 0.016);
  box(shell, purple, 0, -0.435, 1.44, 1.16, 0.38, 0.06, 0.03);
  box(shell, basic("#251945"), 0, -0.43, 1.47, 1.095, 0.31, 0.02);
  const hatch = new T.Group();
  scene.add(hatch);
  print(
    hatch,
    paint(512, 144, (g) => {
      g.fillStyle = gradient(g, 144, "#100b25", "#423262");
      g.fillRect(0, 0, 512, 144);
      g.fillStyle = "#ffdcf8";
      g.font = '51px "Lilita One"';
      g.textAlign = "center";
      g.fillText("PRIZE OUT", 256, 80);
      for (let j = -1; j <= 1; j++)
        star(g, 256 + 48 * j, 112, 10, 4, "#ffc060");
    }),
    0,
    -0.43,
    1.485,
    1.08,
    0.303,
  );
  for (const side of [-1, 1]) {
    for (let j = -2; j <= 2; j++)
      box(
        hatch,
        purple,
        side * 1.11 + j * 0.075,
        -0.435,
        1.439,
        0.034,
        0.21 - 0.029 * Math.abs(j),
        0.016,
      );
    for (const y of [-0.64, -0.21])
      mesh(
        shell,
        new T.SphereGeometry(0.026, 12, 8),
        chrome,
        side * 1.51,
        y,
        1.433,
      );
    for (const z of [-1.16, 1.16]) {
      box(shell, pink, side * 1.59, 1.2, z, 0.185, 2.62, 0.195, 0.065);
      box(shell, ivory, side * 1.56, 1.2, z + 0.077, 0.119, 2.56, 0.087, 0.04);
      box(
        shell,
        z < 0 ? neon : mint,
        side * 1.541,
        1.19,
        z + 0.121,
        0.038,
        2.5,
        0.018,
      );
      box(shell, neon, side * 1.495, 1.19, z, 0.018, 2.5, 0.042);
      for (const y of [0.05, 2.32]) {
        box(shell, chrome, side * 1.59, y, z, 0.2, 0.162, 0.22, 0.025);
        mesh(
          shell,
          new T.SphereGeometry(0.033, 12, 8),
          chrome,
          side * 1.595,
          y,
          z + 0.116,
        );
      }
    }
    box(shell, pink, side * 1.59, 2.43, 0, 0.18, 0.16, 2.36);
    box(shell, chrome, side * 1.4, 2.348, 0, 0.075, 0.08, 2.22);
    box(shell, neon, side * 1.4, 2.302, 0, 0.037, 0.012, 2.18);
    box(shell, ivory, side * 1.53, -0.029, 0, 0.1, 0.13, 2.28);
    for (let i = 0; i < 5; i++)
      box(
        shell,
        purple,
        side * 1.661,
        -0.5 + i * 0.065,
        0.64,
        0.02,
        0.032,
        0.57,
      );
  }
  box(shell, ivory, 0, 1.19, -1.195, 3.19, 2.46, 0.08);
  print(
    shell,
    paint(1280, 1024, sky),
    0,
    1.19,
    -1.151,
    3.12,
    2.46,
  ).renderOrder = -3;
  for (const [x, z, w, d] of [
    [0.465, 0, 2.07, 2.22],
    [-1.035, -0.475, 0.93, 1.27],
  ]) {
    box(shell, ivory, x, -0.04, z, w, 0.08, d, 0);
  }
  box(shell, ivory, 0, rearHeight / 2, -0.774, 3, rearHeight, 0.672);
  box(shell, pink, 0, 0.059, -0.144, 3, 0.118, 0.588);
  // Dark well with a lit lip on the two interior edges.
  box(shell, purple, -1.035, -0.001, 0.635, 0.93, 0.018, 0.95, 0);
  for (const [x, z, w, d] of [
    [-1.035, 0.16, 0.93, 0.035],
    [-0.57, 0.635, 0.035, 0.95],
  ]) {
    box(shell, pink, x, 0.076, z, w, 0.152, d);
    box(shell, mint, x, 0.16, z, w, 0.02, d);
  }
  print(
    shell,
    paint(384, 100, (g) => {
      g.font = '64px "Lilita One"';
      g.fillStyle = "#fffbea";
      g.textAlign = "center";
      g.fillText("PRIZE ▼", 192, 76);
    }),
    -1.045,
    0.083,
    1.128,
    0.64,
    0.156,
  );
  box(shell, purple, -1.045, 0.087, 1.114, 0.75, 0.166, 0.022);
  const glass = new T.MeshBasicMaterial({
    color: "#cdb9ff",
    transparent: true,
    opacity: 0.065,
    side: T.DoubleSide,
    depthWrite: false,
  });
  for (const s of [-1, 1])
    mesh(
      shell,
      new T.PlaneGeometry(2.3, 2.36),
      glass,
      s * 1.509,
      1.18,
    ).rotation.y = Math.PI / 2;
  const reflection = paint(1024, 800, (g) => {
    let a = g.createLinearGradient(0, 0, 1024, 0);
    for (const i of [0, 0.036, 0.2, 0.82, 0.962, 1])
      a.addColorStop(
        i,
        i === 0 || i === 1
          ? "#fcfcff7a"
          : i === 0.036 || i === 0.962
            ? "#9ffaff21"
            : "#fff0",
      );
    g.fillStyle = a;
    g.fillRect(0, 0, 1024, 800);
    g.transform(1, 0, -0.55, 1, 0, 0);
    g.fillStyle = "#fff2";
    for (const [x, w] of [
      [165, 63],
      [243, 15],
      [1230, 85],
      [1330, 19],
    ])
      g.fillRect(x, 0, w, 800);
  });
  const front = print(shell, reflection, 0, 1.19, 1.125, 3, 2.38);
  front.renderOrder = 4;
  box(roof, purple, 0, 2.596, 0, 3.46, 0.52, 2.57, 0.115);
  box(roof, pink, 0, 2.64, 0, 3.51, 0.56, 2.61, 0.11);
  box(roof, ivory, 0, 2.641, 1.265, 3.448, 0.552, 0.151, 0.075);
  box(roof, pink, 0, 2.64, 1.33, 3.377, 0.49, 0.084, 0.047);
  const marquee = paint(1800, 320, sign);
  print(roof, marquee, 0, 2.64, 1.374, 3.26, 0.465);
  for (const side of [-1, 1]) {
    print(roof, marquee, side * 1.758, 2.64, 0, 2.32, 0.34).rotation.y =
      (side * Math.PI) / 2;
    box(roof, neon, side * 1.755, 2.412, 0, 0.012, 0.018, 2.26);
  }
  box(roof, neon, 0, 2.345, 1.21, 3.16, 0.028, 0.043);
  for (const z of [-0.067, 0.067])
    box(rail, chrome, 0, 2.288, z, 2.88, 0.055, 0.049);
  for (const s of [-1, 1])
    box(rail, purple, s * 1.4, 2.307, 0, 0.146, 0.14, 0.29);
  box(cart, chrome, 0, 2.29, 0, 0.35, 0.129, 0.26, 0.04);
  box(cart, pink, 0, 2.257, 0, 0.292, 0.107, 0.294, 0.043);
  box(cart, mint, 0, 2.254, 0.15, 0.16, 0.023, 0.01);
  const cable = new T.Group();
  scene.add(cable);
  mesh(cable, new T.CylinderGeometry(0.023, 0.023, 1, 16), purple);
  const coils = Array.from(
    { length: 150 },
    (_, i) =>
      new T.Vector3(
        Math.sin(i * 0.54) * 0.027,
        i / 149 - 0.5,
        Math.cos(i * 0.54) * 0.027,
      ),
  );
  mesh(
    cable,
    new T.TubeGeometry(new T.CatmullRomCurve3(coils), 180, 0.007, 5),
    chrome,
  );
  for (const [y, r1, r2, h, m] of [
    [0.193, 0.051, 0.056, 0.092, chrome],
    [0.143, 0.09, 0.135, 0.058, chrome],
    [0.081, 0.131, 0.135, 0.088, pink],
    [0.048, 0.136, 0.136, 0.016, neon],
    [0.007, 0.144, 0.135, 0.06, chrome],
    [-0.03, 0.101, 0.061, 0.04, purple],
  ] as const)
    mesh(hub, new T.CylinderGeometry(r1, r2, h, 40), m, 0, y);
  for (let i = 0; i < 4; i++)
    mesh(
      hub,
      new T.TorusGeometry(0.053, 0.009, 6, 24),
      purple,
      0,
      0.17 + i * 0.018,
    ).rotation.x = 1.57;
  const arms = Array.from({ length: 9 }, (_, i) => {
    const a = new T.Group();
    scene.add(a);
    box(a, chrome, 0, 0, 0, 0.058, 1, 0.049, 0.017);
    box(a, i % 3 === 2 ? pink : ivory, 0, 0, 0, 0.062, 0.61, 0.022, 0.01);
    const bolt = mesh(scene, new T.SphereGeometry(0.042, 16, 10), chrome);
    return { a, bolt };
  });
  for (const g of [shell, roof, rail, cart, hub]) batch(g);
  return { hatch, roof, front, rail, cart, cable, hub, arms };
}
