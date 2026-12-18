// World units are metres. These control constants are game tuning, not animal measurements.
const wildlife = {
  cockatoo: {
    id: "cockatoo",
    name: "Sulphur-crested cockatoo",
    model: cockatoo,
    controller: birdFlight,
    movement: ["flap", "glide", "dive", "perch", "land"],
    start: 0,
    light: "day",
    grip: 0,
    rest: "Perched",
    approach: "Perching",
    action: "Perch",
    launch: "Take off",
    camera: { chase: 1.38, close: 0.87, eye: 0.31, centre: 0.183, yaw: 1.18 },
    range: 48,
    span: 1,
    diet: ["seed", "nuts"],
    schedule: "day",
  },
  fox: {
    id: "fox",
    name: "Grey-headed flying-fox",
    model: flyingFox,
    controller: foxFlight,
    movement: ["flap", "glide", "dive", "hang", "return"],
    start: 1,
    light: "dusk",
    grip: -0.092,
    rest: "Hanging",
    approach: "Gripping",
    action: "Hang",
    launch: "Drop",
    camera: { chase: 1.36, close: 0.78, eye: -0.278, centre: -0.175, yaw: 2.19 },
    range: 55,
    span: 1.13,
    diet: ["nectar", "pollen", "fruit"],
    schedule: "night",
  },
};
function birdFlight() {
  return {
    launch() {
      return { velocity: 5.8, rise: 4.3, boost: 0.43 };
    },
    step(dt, steer, lift, flap, speed, rise, roll, edge) {
      const v = THREE.MathUtils.damp(speed, (flap ? 11.7 : 9.6) - lift * 4.25, 1.65, dt);
      const vertical = flap
        ? 4.25 + lift * 3.8
        : -1.26 + lift * (lift < 0 ? 5.9 : 1.16 + Math.max(0, v - 6) * 0.61);
      const bank = THREE.MathUtils.damp(roll, -steer * 0.71, 5, dt);
      return [
        v,
        THREE.MathUtils.damp(rise, vertical, 2.75, dt),
        bank,
        -bank * (edge ? 2.67 : 1.74),
      ];
    },
  };
}
// Adapted from V3's along-path dynamics. Store airspeed and incidence separately
// from the world's horizontal and vertical speeds. Release the feet before lifting.
function foxFlight() {
  let air = 0,
    angle = 0,
    drop = 0;
  return {
    launch() {
      air = 4.5;
      angle = -0.27;
      drop = 0.34;
      return { velocity: 4.5, rise: -2.25, boost: 0.88 };
    },
    resume(speed, vertical) {
      air = THREE.MathUtils.clamp(Math.hypot(speed, vertical), 4, 11);
      angle = 0;
      drop = 0;
    },
    step(dt, steer, lift, flap, speed, rise, roll, edge) {
      drop = Math.max(0, drop - dt);
      const power = flap && !drop;
      const desired = drop
        ? -0.32
        : power
          ? 0.34 + lift * (lift > 0 ? 0.26 : 1)
          : -0.09 + lift * (lift > 0 ? 0.4 : 0.65);
      angle = THREE.MathUtils.damp(angle, desired, 3, dt);
      if (air < 3.2) angle = Math.max(-0.78, angle - 1.2 * dt);
      air = THREE.MathUtils.clamp(
        air + dt * ((power ? 4.5 : 0) - 6 * Math.sin(angle) - 0.07 * air * air),
        2.5,
        15,
      );
      const bank = THREE.MathUtils.damp(roll, -steer * 0.72, 3.45, dt);
      const turn = -bank * (edge ? 2.65 : 1.46) * (0.55 + 0.45 * Math.min(1, air / 8));
      return [air * Math.cos(angle), air * Math.sin(angle) - (power ? 0.15 : 0.85), bank, turn];
    },
  };
}
