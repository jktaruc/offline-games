import { Quaternion, Vector3 } from "three";
import type { Machine } from "./machine";
import { prizes } from "./prizes.ts";
import piles from "./piles.json" with { type: "json" };

const up = new Vector3(0, 1, 0);
const designs = new Map(prizes.map((p) => [p.id, p]));

// Isolate layout randomness from the renderer and make a deal reproducible
// for physics tests. Nothing samples this stream during a drop.
export function pileRandom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

// Each pile was shuffled, dropped and settled offline by scripts/pack.mjs.
// Fresh small variations keep the supporting contacts close to equilibrium.
export function loadPile(
  machine: Machine,
  index: number,
  random: () => number,
) {
  if (!machine.clearBed()) return false;
  const vary = (range: number) => (random() * 2 - 1) * range;
  for (const [id, x, y, z, qx, qy, qz, qw] of piles[index] as [
    string,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ][]) {
    const rotation = new Quaternion(qx, qy, qz, qw)
      .normalize()
      .premultiply(new Quaternion().setFromAxisAngle(up, vary(0.023)));
    machine.add(
      designs.get(id)!,
      x + vary(0.003),
      z + vary(0.003),
      y,
      rotation,
    );
  }
  for (let i = 0; i < 8; i++) machine.step();
  return true;
}

// Draw without replacement. The first eight packs have an exposed front
// bear for the first joystick lesson. Subsequent draws use the whole deck.
export function refills(
  machine: Machine,
  random = pileRandom(crypto.getRandomValues(new Uint32Array(1))[0]),
) {
  let remaining: number[] = [];
  let last = -1;
  return (lesson = false) => {
    if (!machine.ready || machine.turning) return false;
    if (!remaining.length) remaining = piles.map((_, i) => i);
    const choices = remaining.filter(
      (i) => i !== last && (!lesson || last !== -1 || i < 8),
    );
    const index = choices[Math.floor(random() * choices.length)];
    remaining.splice(remaining.indexOf(index), 1);
    last = index;
    return loadPile(machine, index, random);
  };
}
