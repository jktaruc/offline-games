// Parametric sewing patterns. All coordinates in centimetres relative to the seat.
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { writeFileSync } from "node:fs";
globalThis.FileReader = class {
  async readAsArrayBuffer(b) {
    this.result = await b.arrayBuffer();
    this.onloadend();
  }
};
const cream = "#fff3d9",
  pink = "#ff839b",
  black = "#321e38",
  snow = "#fff9f5",
  ink = "#251425",
  blue = "#47405d";
function plush(id, fur, trim, h, w, r, d, bodyWidth, scale = 1) {
  const pieces = [];
  const pow = (x, p) => Math.sign(x) * Math.abs(x) ** p;
  function sew(geo, color) {
    geo.deleteAttribute("uv");
    const pos = geo.attributes.position;
    const cols = new Uint8Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const c = new T.Color(color);
      const y = pos.getY(i);
      const ao =
        (y < h - r + 4 && y > 12
          ? 1 - Math.max(0, 1 - Math.abs(y - h + r) / 14) * 0.43
          : 1) *
        (0.78 + 0.22 * Math.min(y / 23, 1));
      c.multiplyScalar(ao);
      c.toArray().forEach((v, k) => (cols[i * 3 + k] = Math.round(v * 255)));
    }
    geo.setAttribute("color", new T.BufferAttribute(cols, 3, true));
    geo.scale(scale * 0.01, scale * 0.01, scale * 0.01);
    pieces.push(geo);
  }
  function pad(c, x, y, z, a, b, l, roll = 0, e = 0.91, taper = 0, tilt = 0) {
    const n = a >= 16 || b >= 18 ? 24 : a >= 6 ? 14 : 10;
    const geo = new T.SphereGeometry(1, n, n * 0.67);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i),
        v = p.getY(i),
        t = p.getZ(i);
      p.setXYZ(
        i,
        a * pow(u, e) * (1 - taper * v),
        b * pow(v, e),
        l * pow(t, e) * (1 - taper * v * 0.5),
      );
    }
    geo.rotateX(tilt);
    geo.rotateZ(roll);
    geo.translate(x, y, z);
    geo.computeVertexNormals();
    sew(geo, c);
  }
  function thread(c, points, radius = 0.8, n = 10) {
    sew(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        n,
        radius,
        5,
        false,
      ),
      c,
    );
  }
  function bow(y, z, color) {
    for (const s of [-1, 1])
      pad(color, s * 5, y, z, 4.9, 4.1, 2.6, s * 0.17, 0.74, s * 0.13);
    pad("#ffbb44", 0, y, z + 1, 2.9, 3, 2.7);
  }
  const bear = id === "bear",
    panda = id === "panda",
    bunny = id === "rabbit";
  const cat = id === "cat",
    dog = id === "dog",
    dragon = id === "dragon",
    penguin = id === "penguin",
    fox = id === "fox",
    capy = id === "capybara",
    frog = id === "frog";
  const bodyY = (h - r + 9) / 2;
  pad(fur, 0, bodyY, -1, bodyWidth, bodyY, 17, 0, 0.86, 0.2);
  pad(cream, 0, bodyY, 9, bodyWidth * 0.72, bodyY * 0.95, 9.1, 0, 0.92, 0.14);
  pad(fur, 0, h, 0, w, r, d, 0, 0.84, 0.09);
  const snout = d + 4;
  for (const s of [-1, 1]) {
    const paw = bodyWidth - 5;
    pad(trim, s * paw, 8.4, 11, 9, 8.5, 11, -s * 0.29, 0.8, 0, -0.38);
    pad(panda ? "#786184" : cream, s * paw, 9, 20, 5.5, 5.6, 2.7, -s * 0.29);
    pad(
      penguin ? fur : trim,
      s * (bodyWidth + 1),
      bodyY + 4,
      5,
      7.2,
      12,
      8,
      s * (panda ? 0.77 : 0.45),
      0.87,
      -0.08,
      -0.29,
    );
    if (bear || panda) {
      pad(trim, s * w * 0.78, h + r * 0.72, 0, bear ? 10.8 : 9.7, 10, 6.1);
      if (bear) pad("#ffc495", s * w * 0.78, h + r * 0.72, 4.4, 6.7, 6.3, 2.5);
    }
    if (bunny) {
      pad(fur, s * 12, h + r + 10, -2, 8.7, 20, 6.6, -s * 0.19, 0.87, -0.13);
      pad("#ffadba", s * 12.5, h + r + 11, 2.3, 4.85, 15, 3.2, -s * 0.19);
    }
    if (fox || cat) {
      pad(
        trim,
        s * w * 0.66,
        h + r * 0.8,
        -2,
        10,
        15,
        7,
        -s * 0.34,
        0.88,
        0.48,
      );
      pad(
        cat ? "#ff9b96" : black,
        s * w * 0.69,
        h + r * 0.89,
        2,
        6,
        9,
        4,
        -s * 0.34,
        0.91,
        0.51,
      );
      if (fox)
        pad(cream, s * w * 0.54, h - 9, d * 0.54, 14, 9, 9, s * 0.45, 0.86);
      if (cat) {
        for (let j = 0; j < 2; j++)
          thread(
            black,
            [
              [s * 16, h - 5 - j * 3, d * 0.82],
              [s * 23, h - 4 - j * 4, d * 0.73],
              [s * 29, h - 2 - j * 6, d * 0.58],
            ],
            0.59,
          );
        pad(
          "#b65128",
          s * 7,
          h + 15,
          d * 0.74,
          2.1,
          6.5,
          1.8,
          -s * 0.19,
          0.9,
          -0.3,
          -0.48,
        );
      }
    }
    if (dog) {
      pad(
        "#85422b",
        s * w * 0.96,
        h + 1,
        3,
        8.7,
        19,
        10,
        s * 0.28,
        0.91,
        -0.12,
      );
      if (s < 0) pad("#cd8049", -12, h + 4, d * 0.78, 11, 12, 6, -0.32);
    }
    if (dragon) {
      pad("#ffdf70", s * 16, h + r, -2, 5, 11, 5, -s * 0.29, 0.97, 0.43);
      pad("#378ea1", s * 28, h + 5, 0, 6, 10, 6, -s * 0.9);
      for (let i = 0; i < 3; i++)
        pad(
          "#46bba9",
          s * (24 - i * 3),
          22 - i * 3,
          -10,
          6,
          13,
          4,
          -s * (0.74 + i * 0.26),
        );
    }
    if (capy) {
      pad("#915535", s * 19, h + r * 0.85, 0, 5.9, 6.2, 5);
      pad("#6d3524", s * 19, h + r * 0.85, 3, 3.1, 3.7, 2.9);
    }
    if (frog) {
      pad(fur, s * 16, h + 15, 2, 12.5, 13, 14);
      pad(snow, s * 16, h + 16, 12, 9, 9.5, 6);
    }

    if (penguin) pad(cream, s * 8, h - 3, 14, 16, 19, 11, -s * 0.24);
    const x = frog ? 16 : w * 0.46,
      y = frog ? h + 16.5 : h - 0.8,
      z = frog ? 17 : penguin ? 23.5 : d * 0.915;
    if (panda) pad(blue, s * x, y, z - 1.6, 8, 9.8, 4.4, -s * 0.53);
    const eye =
      z + (panda ? 2.7 : dog && s < 0 ? 3 : frog ? 1.1 : penguin ? 1.55 : 0.4);
    pad(
      ink,
      s * x,
      y,
      eye,
      frog ? 5.2 : 3.05,
      capy ? 1.7 : frog ? 6 : 3.76,
      1.97,
    );
    pad(
      "white",
      s * x - 0.76,
      y + (capy ? 0.47 : 1.26),
      eye + 1.76,
      capy ? 0.5 : 1.03,
      capy ? 0.5 : 1.1,
      0.44,
    );
    pad(
      pink,
      s * (x + 4),
      h - 6.5,
      frog ? d * 0.78 : penguin ? 22 : z - 1.2,
      4.5,
      2.2,
      1.53,
      s * 0.11,
    );
    // topstitch along the arm
    for (let j = 0; j < 4; j++)
      pad(cream, s * (paw - 3 + j * 1.8), 4.5, 20, 0.49, 0.32, 0.57);
  }
  if (fox || cat) {
    thread(
      trim,
      [
        [0, 11, -12],
        [18, 10, -21],
        [30, 14, -19],
        [34, 26, -13],
      ],
      fox ? 8 : 4,
    );
    pad(cream, 34, 26, -13, fox ? 8 : 4, 9, fox ? 8 : 4, 0, 0.98, 0.35);
  }
  if (frog)
    thread(
      black,
      [
        [-10, h - 1, d - 0.7],
        [-7, h - 4, d],
        [0, h - 5, d],
        [7, h - 4, d],
        [10, h - 1, d - 0.7],
      ],
      0.84,
    );
  else if (penguin) pad(trim, 0, h - 5, d, 6.4, 4, 6, 0, 0.8, -0.25);
  else if (dragon || capy) {
    pad(capy ? "#764230" : cream, 0, h - 7, d, 12, 9, 8);
    for (const s of [-1, 1])
      pad(black, s * 4, h - 5, d + 7.6, 1.4, 2, 1, -s * 0.24);
    if (capy) {
      pad("#ff9814", 0, h + r + 5, 0, 9.5, 7.5, 8);
      pad("#74af42", 4, h + r + 12, 0, 6, 2.6, 4, 0.38);
    }
  } else {
    pad(cream, 0, h - 4, d - 1, 9.3, 6.9, 5.3);
    pad(
      bunny ? "#e76884" : black,
      0,
      h - 2,
      snout,
      3.4,
      2.2,
      1.67,
      0,
      0.85,
      -0.35,
    );
    for (const s of [-1, 1])
      thread(
        black,
        [
          [0, h - 3, snout + 0.6],
          [0, h - 5, snout + 0.4],
          [s * 2.3, h - 6.4, snout + 0.18],
          [s * 4.3, h - 5, snout - 0.48],
        ],
        0.58,
      );
  }
  if (dog || penguin || fox || dragon) {
    pad(penguin ? "#ff4763" : "#42bac6", 0, h - r + 1, 0, 18, 4.5, 18);
    pad(penguin ? "#ff4763" : "#42bac6", 6, h - r - 5, 15, 4, 9, 4, 0.4);
  }
  if (bear || panda) bow(h - r, 17, bear ? "#f23b59" : "#2bc8ac");
  if (bunny) {
    pad("#f85280", 12, h + r, 6, 6, 5, 4);
    pad("#ffde5a", 12, h + r, 10, 2, 2, 2);
  }
  pad(fur, 0, 11, -16, 6, 6, 6);
  const geo = mergeGeometries(pieces);
  const m = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
  );
  m.name = id;
  return m;
}
const group = new T.Group();
for (const args of [
  ["bear", "#cd783e", "#be653a", 49, 31, 25, 25, 19],
  ["panda", snow, blue, 46, 32, 26, 26, 21],
  ["rabbit", "#ffe9ed", "#fff0ed", 51, 27, 23, 23, 16, 0.91],
  ["fox", "#ef692b", "#d95020", 48, 30, 23, 24, 17, 0.94],
  ["frog", "#85d95d", "#60bf52", 43, 32, 20, 24, 21, 0.96],
  ["cat", "#ffbb60", "#ff9e43", 46, 31, 24, 25, 18, 0.94],
  ["dog", "#ffe1a7", "#c87e40", 48, 27, 25, 24, 19, 0.89],
  ["penguin", "#4254a1", "#ffac35", 47, 28, 28, 24, 22, 0.92],
  ["dragon", "#53d9bd", "#2fc6b4", 51, 29, 25, 25, 19, 0.93],
  ["capybara", "#c98c57", "#ae6e45", 44, 28, 23, 25, 20, 0.95],
])
  group.add(plush(...args));
writeFileSync(
  "art/plush.glb",
  new Uint8Array(await new GLTFExporter().parseAsync(group, { binary: true })),
);
