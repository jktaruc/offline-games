// Frozen 0.1.4 pile for paired physics regressions.
import { Quaternion } from "three";
import { prizes } from "../src/prizes.ts";
import type { Machine } from "../src/machine";

// Resting positions and XYZW rotations from a settled Rapier pile.
// Each row represents a separate physical toy. The ID names its design.
// Loading the poses avoids simulating hundreds of settling frames on phones.
const pile: [string, number, number, number, number, number, number, number][] =
  [
    ["bear", -0.030999, -2.4e-5, 0.622265, -2.2e-5, -0.106689, -2e-6, 0.994292],
    [
      "panda",
      0.69988,
      0.146782,
      0.834826,
      -0.519609,
      -0.177308,
      0.316931,
      0.773384,
    ],
    [
      "rabbit",
      0.91627,
      0.106435,
      0.762208,
      -0.053773,
      -0.047228,
      -0.469766,
      0.879885,
    ],
    [
      "frog",
      -1.131819,
      0.119848,
      -0.14574,
      0.009285,
      0.256312,
      -0.002368,
      0.966547,
    ],
    ["fox", -0.601141, 0.117976, -0.086589, -2.7e-5, -0.013771, 1e-6, 0.999905],
    [
      "cat",
      -0.049435,
      0.119735,
      -0.148684,
      0.00924,
      -0.066731,
      0.000676,
      0.997728,
    ],
    [
      "dog",
      0.461089,
      0.187734,
      -0.104285,
      -0.231575,
      -0.282445,
      -0.318784,
      0.874628,
    ],
    [
      "penguin",
      1.143054,
      0.13357,
      -0.0347,
      -0.040151,
      -0.359997,
      -0.120634,
      0.92425,
    ],
    [
      "rabbit",
      -1.194281,
      0.199986,
      -0.759684,
      -0.000236,
      0.167214,
      -0.00017,
      0.985921,
    ],
    [
      "penguin",
      -0.590921,
      0.206507,
      -0.676791,
      -0.039846,
      -0.032865,
      0.020473,
      0.998455,
    ],
    [
      "dragon",
      -0.068243,
      0.199974,
      -0.716824,
      -2e-6,
      -0.154733,
      5.6e-5,
      0.987956,
    ],
    [
      "capybara",
      0.632579,
      0.19997,
      -0.708086,
      -0.000164,
      -0.155828,
      -4.3e-5,
      0.987784,
    ],
    [
      "fox",
      1.092484,
      0.206521,
      -0.698275,
      -0.020306,
      -0.302502,
      -0.05676,
      0.951241,
    ],
    [
      "dog",
      -0.699891,
      0.71109,
      -0.380806,
      -0.352792,
      0.498885,
      0.338949,
      0.715378,
    ],
    [
      "frog",
      -0.484239,
      0.78066,
      -0.560587,
      0.081589,
      -0.488143,
      -0.528585,
      0.689679,
    ],
    [
      "fox",
      0.276568,
      0.826028,
      -0.52552,
      0.484329,
      0.652769,
      0.524591,
      0.253223,
    ],
    [
      "cat",
      0.861751,
      0.645834,
      -0.297015,
      -0.156139,
      -0.141062,
      -0.250609,
      0.944943,
    ],
  ];
export function fill(machine: Machine) {
  for (const [id, x, y, z, qx, qy, qz, qw] of pile) {
    const spec = prizes.find((p) => p.id === id)!;
    machine.add(spec, x, z, y, new Quaternion(qx, qy, qz, qw).normalize());
  }
  // Allow the narrow phase to populate before the first drop.
  for (let n = 0; n < 8; n++) machine.step();
}
