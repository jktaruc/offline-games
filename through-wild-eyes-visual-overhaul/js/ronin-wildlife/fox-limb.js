import { solveKnee } from './contact.js?v=d7c3a7a404';
const { sin, cos, PI, min, max } = Math;

// Bat hind limbs rotate outwards. Bind the furred shank to the same ankle
// as the plagiopatagium. Store local sections once in the wing's vertex buffer.
export function hindLimb(kit, holder, start, side) {
  const { grid, V } = kit,
    hip = new V(0.024 * side, 0, -0.065),
    knee = new V(),
    ankle = new V();
  const weights = [];
  grid(holder, 14, 10, 0x453732, 1, (t, u) => {
    const angle = 2 * PI * u,
      r = 0.015 - 0.009 * t + 0.002 * sin(PI * t * 2);
    weights.push([t, r * cos(angle), r * sin(angle)]);
    return [0, 0, 0, 940 + u * 92, 531 + 76 * t, 0.61 + t * 0.27];
  });
  // Unwebbed, independently spaced toes with slender recurved claws.
  for (let i = -2; i <= 2; i++) {
    grid(holder, 12, 5, 0x382824, 3, (t, u) => {
      const r = (0.0033 - 0.0016 * t) * (t > 0.78 ? (1 - t) * 4.4 : 1);
      weights.push([t, r * cos(u * 2 * PI), r * sin(u * 2 * PI), i]);
      return [0, 0, 0, null, null, t < 0.7 ? 0.96 : 1.44];
    });
  }
  function update(attr, fold, walk, slope, radius, offset, lift) {
    const grip = fold * (1 - walk);
    const angle = side * slope;
    ankle.set(
      side * (0.041 - 0.017 * grip + 0.02 * walk),
      -0.012 + 0.012 * grip - 0.053 * walk + lift,
      0.048 + 0.016 * grip + (0.024 * Math.tan(angle)) / 0.84 - 0.038 * walk + offset,
    );
    solveKnee(hip, knee, ankle, side, 0.077);
    for (let i = 0; i < weights.length; i++) {
      const [t, x, y, digit] = weights[i];
      if (digit === undefined) {
        const p = t < 0.5 ? hip : knee,
          q = t < 0.5 ? knee : ankle,
          w = t < 0.5 ? t * 2 : t * 2 - 1;
        // Round off the knee crease over the two adjacent loops.
        const soft = max(0, 1 - 5 * Math.abs(t - 0.5)) * 0.067;
        attr.setXYZ(
          start + i,
          x + p.x + (q.x - p.x) * w + soft * (hip.x + ankle.x - 2 * knee.x),
          y + p.y + (q.y - p.y) * w + soft * (hip.y + ankle.y - 2 * knee.y),
          p.z + (q.z - p.z) * w + soft * (hip.z + ankle.z - 2 * knee.z),
        );
      } else {
        // Approach the bottom tangent first, then wrap the bark. The
        // longitudinal axis is scaled by .84 on the parent thorax.
        const reach = 0.059 - 0.003 * digit * digit;
        const theta = max(0, (t - 0.25) / 0.75) * min(3.5, reach / radius);
        const fan = 0.0053 * digit * min(1, t * 4);
        const hook = (radius + 0.0017) * sin(theta);
        // Rotate the entire claw arc about the axis of an inclined branch.
        const approach = min(1,t*4);
        const arc = radius - (radius+.0017+y)*cos(theta);
        const rise = .02124*approach + (radius+(arc-radius)/cos(slope))*approach;
        attr.setXYZ(
          start + i,
          ankle.x + x + fan,
          ankle.y +
            y * (1 - grip) +
            grip * (hook + y * cos(theta)) -
            walk * (0.009 * sin(PI * t) + 0.003 * t),
          ankle.z +
            (1 - grip) * t * (0.029 - 0.066 * walk) +
            (grip * (rise + (fan + x) * Math.tan(slope))) / 0.84,
        );
      }
    }
    return ankle;
  }
  return { update, hip, knee, ankle };
}
