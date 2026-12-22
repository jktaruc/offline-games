export type Ball = [number, number, number, number];
export interface Prize {
  id: string;
  mass: number;
  friction: number;
  bounce: number;
  com: number;
  grip: number;
  balls: Ball[];
}
export const sample: Prize = {
  id: "test",
  mass: 0.22,
  friction: 0.8,
  bounce: 0.06,
  com: 0,
  grip: 1,
  balls: [[0, 0, 0, 0.26]],
};
export type Rarity =
  "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Secret";
function define(
  id: string,
  name: string,
  rarity: Rarity,
  mass: number,
  friction: number,
  grip: number,
  com: number,
  h: number,
  r: number,
  w: number,
  extra: Ball[] = [],
  scale = 1,
) {
  const balls: Ball[] = [
    [0, w, -0.012, w],
    [0, 0.087, -0.088, 0.087],
    [0, h, 0, r],
  ];
  for (const s of [-1, 1])
    balls.push(
      [s * (w - 0.042), 0.089, 0.105, 0.089],
      [s * (w + 0.005), 0.21, 0.055, 0.078],
      [s * r * 0.52, h - 0.03, 0, r * 0.62],
    );
  return {
    id,
    name,
    rarity,
    mass,
    friction,
    grip,
    com: com * scale,
    balls: [...balls, ...extra].map((a) => a.map((n) => n * scale) as Ball),
    scale,
    bounce: 0.06,
    collection: "Starlight Friends",
    model: "art/plush.glb#" + id,
    thumbnail: "art/" + id + ".webp",
    material: "brushed fleece",
  };
}
export const prizes = [
  define(
    "bear",
    "Maple Bear",
    "Common",
    0.22,
    0.91,
    1,
    0.239,
    0.49,
    0.257,
    0.176,
    [
      [-0.24, 0.67, 0, 0.09],
      [0.24, 0.67, 0, 0.09],
    ],
  ),
  define(
    "panda",
    "Bao Panda",
    "Uncommon",
    0.26,
    0.81,
    0.94,
    0.25,
    0.46,
    0.266,
    0.187,
    [
      [-0.25, 0.65, 0, 0.082],
      [0.25, 0.65, 0, 0.082],
    ],
  ),
  define(
    "rabbit",
    "Mochi Rabbit",
    "Common",
    0.163,
    0.89,
    1.04,
    0.24,
    0.51,
    0.236,
    0.16,
    [
      [-0.13, 0.85, 0, 0.092],
      [0.13, 0.85, 0, 0.092],
    ],
    0.91,
  ),
  define(
    "fox",
    "Yuzu Fox",
    "Rare",
    0.193,
    0.85,
    0.95,
    0.24,
    0.48,
    0.246,
    0.17,
    [
      [-0.21, 0.69, 0, 0.083],
      [0.21, 0.69, 0, 0.083],
      [0.27, 0.15, -0.16, 0.105],
    ],
    0.94,
  ),
  define(
    "frog",
    "Pip Frog",
    "Common",
    0.21,
    0.97,
    1.05,
    0.209,
    0.43,
    0.228,
    0.202,
    [
      [-0.16, 0.59, 0.03, 0.119],
      [0.16, 0.59, 0.03, 0.119],
    ],
    0.96,
  ),
  define(
    "cat",
    "Miso Cat",
    "Uncommon",
    0.2,
    0.78,
    1,
    0.228,
    0.46,
    0.252,
    0.176,
    [[0.29, 0.16, -0.18, 0.08]],
    0.94,
  ),
  define(
    "dog",
    "Biscuit Dog",
    "Common",
    0.184,
    0.86,
    1,
    0.233,
    0.48,
    0.244,
    0.18,
    [
      [-0.263, 0.45, 0.03, 0.105],
      [0.263, 0.45, 0.03, 0.105],
    ],
    0.89,
  ),
  define(
    "penguin",
    "Polar Penguin",
    "Uncommon",
    0.225,
    0.74,
    1.07,
    0.251,
    0.47,
    0.26,
    0.202,
    [[0, 0.41, 0.237, 0.063]],
    0.92,
  ),
  define(
    "dragon",
    "Jade Dragon",
    "Epic",
    0.25,
    0.89,
    0.94,
    0.26,
    0.51,
    0.257,
    0.185,
    [
      [0, 0.44, 0.23, 0.095],
      [-0.26, 0.23, -0.11, 0.089],
      [0.26, 0.23, -0.11, 0.089],
    ],
    0.93,
  ),
  define(
    "capybara",
    "Sora Capybara",
    "Rare",
    0.27,
    0.93,
    1,
    0.227,
    0.44,
    0.246,
    0.19,
    [
      [0, 0.71, 0, 0.079],
      [0, 0.37, 0.24, 0.08],
    ],
    0.95,
  ),
];
// Fixed upright reference bed for comparison with 0.1.3.
export const layout = [
  [0.01, 0.63, 0],
  [0.91, 0.6, -0.23],
  [-1.1, -0.067, 0.18],
  [-0.4, -0.06, 0.16],
  [0.4, -0.07, -0.14],
  [1.1, 0.003, -0.26],
  [-1.09, -0.72, 0.21],
  [-0.35, -0.72, 0.07],
  [0.36, -0.72, -0.13],
  [1.085, -0.72, -0.22],
];
export function stock(m: import("./machine").Machine) {
  layout.forEach(([x, z, yaw], i) =>
    m.add(
      prizes[i],
      x,
      z,
      (i > 5 ? m.rearHeight : i > 1 ? 0.118 : 0) + 0.025,
      yaw,
    ),
  );
  for (let n = 0; n < 85; n++) m.step();
}
