import { solveKnee } from './contact.js?v=cb78b3e29f';
const { sin, cos, PI, min, max } = Math;

// Match the existing five strips of 13 cross sections per foot. Store the
// offsets, never the sampler, in the replay. Poses can share this immutable
// block until the next change of support.
const count = 5 * 21 + 3;
const roosts = new WeakMap();
export function clawProfile(frame, step) {
  if (!frame?.trace) return null;
  if (!step && roosts.has(frame)) return roosts.get(frame);
  const result = new Float32Array(count * 2);
  const slope = max(-0.74, min(0.74, frame.slope));
  const radius = min(0.045, max(0.012, frame.radius));
  const delta = Math.tan(slope) - frame.tangent;
  for (let side = -1; side <= 1; side += 2) {
    const base = side < 0 ? 0 : count;
    const change = side < 0 ? step?.left : step?.right;
    const foot = frame.width * side + (change?.x || 0);
    result[base + 2] = change?.lift || 0;
    result[base + 1] = foot - 0.024 * side;
    const pad = frame.pad(foot);
    if (!pad) {
      // One foot can reach a gap while stepping. Keep that leg moving
      // and curve its free toes instead of zeroing both feet.
      for (let d = -2; d <= 2; d++)
        for (let i = 0; i < 10; i++) {
          const theta = (i * min(3.5, (0.059 - 0.003 * d * d) / radius)) / 9;
          const ring = base + 4 + (d + 2) * 21 + i * 2;
          result[ring] = radius - (radius + 0.0017) * cos(theta);
          result[ring + 1] = (radius + 0.0017) * sin(theta);
        }
      continue;
    }
    result[base] = pad.depth - frame.depth;
    for (let d = -2; d <= 2; d++) {
      const x = foot + min(0.0053, Math.abs(foot) * 0.245) * d;
      const angle = min(3.5, (0.059 - 0.003 * d * d) / radius);
      const start = base + 4 + (d + 2) * 21;
      // On a knife edge a digit may have to meet the branch a few
      // millimetres sooner or later than its neighbours.
      let shift = 0,
        score = Infinity;
      for (const dz of [0, 0.003, -0.003, 0.006, -0.006, 0.009, -0.009, 0.012, -0.012]) {
        const height = frame.trace(x, pad.depth + dz);
        if (height === null) continue;
        const error = Math.abs(height - frame.centre - x * delta);
        const cost = max(0, error - 0.009) + 0.28 * Math.abs(dz);
        if (cost < score) {
          score = cost;
          shift = dz;
        }
        if (!score) break;
      }
      result[start - 1] = shift;
      const segment = ((radius + 0.0017) * angle) / 9;
      let previous = 0,
        reach = 0;
      for (let i = 0; i < 10; i++) {
        const theta = (i * angle) / 9;
        const r = 0.0033 - (0.0016 * (i + 3)) / 12;
        let hook = i === 0 ? 0 : reach + segment * cos(theta - angle / 18);
        let rise = i === 0 ? -0.0028 : previous + (segment * sin(theta - angle / 18)) / cos(slope);
        // Roll the inside surface of the tube along the underside.
        // If the branch is flatter than the arc, extend the digit rather
        // than curling back through the wood.
        for (let pass = 0; pass < 2; pass++) {
          let limit = Infinity;
          const z = pad.depth + shift - hook;
          for (let j = 0; j < 5; j++) {
            const u = (j * 2 * PI) / 5;
            const lateral = x + r * cos(u),
              radial = r * sin(u);
            const h = frame.trace(lateral, z - radial * sin(theta));
            if (h === null) continue;
            limit = min(limit, h - frame.centre - lateral * delta + (radial * cos(theta)) / cos(slope));
          }
          if (!Number.isFinite(limit)) break;
          const permitted = limit - 0.00016;
          if (i === 0) {
            rise = max(-0.017, min(0.014, permitted));
            break;
          }
          if (rise <= permitted) break;
          rise = max(previous - segment * 0.93, permitted);
          if (pass === 0) {
            const height = (rise - previous) * cos(slope);
            hook = reach + Math.sqrt(max(0, segment * segment - height * height));
          }
        }
        result[start + 2 * i] = rise;
        result[start + 2 * i + 1] = hook;
        previous = rise;
        reach = hook;
      }
    }
  }
  if (!step) roosts.set(frame, result);
  return result;
}

// Bat hind limbs rotate outwards. Bind the furred shank to the same ankle
// as the plagiopatagium. Store local sections once in the wing's vertex buffer.
export function hindLimb(kit, holder, start, side) {
  const { grid, V } = kit,
    hip = new V(0.024 * side, 0, -0.065),
    knee = new V(),
    ankle = new V();
  const weights = [];
  const axis=new V(), across=new V(), normal=new V();
  grid(holder, 14, 10, 0x433b37, 1.375, (t, u) => {
    const angle = 2 * PI * u,
      r = .015 - .009*t + .002*sin(PI*t*2) - .0025*t**12;
    weights.push([t, r * cos(angle), r * sin(angle)]);
    return [0, 0, 0, 935 + u * 97, 531 + 76 * t, .74 + .16*t];
  });
  // Unwebbed, independently spaced toes with slender recurved claws.
  for (let i = -2; i <= 2; i++) {
    grid(holder, 12, 5, 0x382824, 3, (t, u) => {
      const r = (0.0033 - 0.0016 * t) * (t > 0.78 ? (1 - t) * 4.4 : 1);
      weights.push([t, r * cos(u * 2 * PI), r * sin(u * 2 * PI), i]);
      return [0, 0, 0, null, null, t < 0.7 ? 0.96 : 1.44];
    });
  }
  function update(attr, fold, walk, slope, radius, offset, lift, profile, swing, released) {
    const base = side < 0 ? 0 : count;
    const grip = fold * (1 - walk);
    const loose = released * grip;
    const c = cos(swing), sn = sin(swing);
    // World contact is invariant under the body's rotation. Transform
    // the contact patch back into the shortened spine frame before IK.
    ankle.set(
      side * (0.041 - 0.017 * grip + 0.02 * walk) + grip * (profile?.[base + 1] || 0),
      -0.012 + 0.012 * grip - 0.053 * walk + lift - grip * (profile?.[base] || 0),
      0.048 +
        0.016 * grip +
        ((0.024 * side + grip * (profile?.[base + 1] || 0)) * Math.tan(slope)) / 0.84 -
        0.038 * walk +
        offset -
        (grip * (profile?.[base + 2] || 0)) / 0.84,
    );
    const ay = ankle.y - .032*loose;
    const az = ankle.z - .049*loose;
    ankle.x += side * .024 * loose;
    ankle.y = c*ay + sn*(.84*az-.075);
    ankle.z = (.075 - sn*ay + c*(.84*az-.075)) / .84;
    solveKnee(hip, knee, ankle, side, 0.077);
    for (let i = 0; i < weights.length; i++) {
      const [t, x, y, digit] = weights[i];
      if (digit === undefined) {
        const p = t < 0.5 ? hip : knee,
          q = t < 0.5 ? knee : ankle,
          w = t < 0.5 ? t * 2 : t * 2 - 1;
        // Keep the rings perpendicular to the shank even at full flexion.
        // Blend the tangent through the knee. The anchor itself stays fixed.
        if(i%11===0) {
          const blend=min(1,max(0,(t-.39)/.22));
          axis.subVectors(knee,hip).lerp(normal.subVectors(ankle,knee),blend).normalize();
          across.set(axis.z,0,-axis.x).normalize();
          normal.crossVectors(axis,across);
        }
        // Round off the knee crease over the two adjacent loops.
        const soft = max(0, 1 - 5 * Math.abs(t - 0.5)) * 0.067;
        attr.setXYZ(
          start + i,
          x*across.x + y*normal.x + p.x + (q.x - p.x) * w + soft * (hip.x + ankle.x - 2 * knee.x),
          x*across.y + y*normal.y + p.y + (q.y - p.y) * w + soft * (hip.y + ankle.y - 2 * knee.y),
          x*across.z + y*normal.z + p.z + (q.z - p.z) * w + soft * (hip.z + ankle.z - 2 * knee.z),
        );
      } else {
        // Approach the bottom tangent first, then wrap the bark. The
        // longitudinal axis is scaled by .84 on the parent thorax.
        const reach = 0.059 - 0.003 * digit * digit;
        const theta = max(0, (t - 0.25) / 0.75) * min(3.5, reach / radius);
        const fan =
          (profile ? min(0.0053, (0.024 + side * profile[base + 1]) * 0.245) : 0.0053) *
          digit *
          min(1, t * 4);
        const toe = base + 4 + (digit + 2) * 21;
        const ring = toe + 2 * max(0, Math.round(t * 12) - 3);
        const hook = profile ? profile[ring + 1] : (radius + 0.0017) * sin(theta);
        // Rotate the entire claw arc about the axis of an inclined branch.
        const approach = min(1, t * 4);
        const arc = radius - (radius + 0.0017 + y) * cos(theta);
        // A traced underside already includes the inclined intercept.
        // Only a cylindrical gauge still needs its radius offset.
        const bend = profile
          ? profile[ring] - (y * cos(theta)) / cos(slope)
          : radius + (arc - radius) / cos(slope);
        const rise = (0.02124 + bend) * approach;
        const dy = y * (1 - grip) +
            grip *
              (hook + y * sin(theta) - (profile ? profile[toe - 1] * approach : 0)) -
            walk * (0.009 * sin(PI * t) + 0.003 * t);
        const dz = (1 - grip) * t * (0.029 - 0.066 * walk) * .84 +
          grip * (rise + (fan + x) * Math.tan(slope));
        // Relax the trailing claws into a hook in flight. Both the crawl
        // and the bark solver retain their original contact coordinates.
        const curl = loose * t + .72*(1-fold)*(1-walk)*t*t*t;
        attr.setXYZ(
          start + i, ankle.x + x + fan*(1-.46*loose),
          ankle.y + c*dy + sn*dz - .013*curl,
          ankle.z + (c*dz - sn*dy)/.84 - .012*curl,
        );
      }
    }
    return ankle;
  }
  return { update, hip, knee, ankle };
}
