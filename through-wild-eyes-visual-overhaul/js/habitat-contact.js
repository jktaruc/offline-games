// Render-only bridge. Positions are world metres, y is up. All observers
// read the same frame, including when a tour replays a recorded root.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { wind } from '../../parramatta-park-v3/js/vegetation.js';

export const prevailing = new THREE.Vector2(.92, -.38);

export function habitatContact(W) {
  const flow = {
    ...wind,
    direction: { value: prevailing },
    contact: { value: new THREE.Vector4(0, 0, 0, 0) },
    shadow: { value: new THREE.Vector4(0, 0, 0, 0) },
    axis: { value: new THREE.Vector2() },
  };
  // Only the focal animal disturbs near detail. No secondary physics step,
  // collision edits, tile invalidation, render pass or per-frame allocation.
  function follow(pos, yaw, size, scale, speed, swimming, clearance, flying = false) {
    const { x, y, z } = pos;
    const length = Math.min(.85, size.length * scale);
    const reach = .16 + .5 * length + .06 * Math.min(2, speed);
    flow.contact.value.set(x, y, z, reach);
    const sun = W.atmo.dir;
    const h = Math.max(0, clearance);
    // Below the canopy, widen and soften a wing-shaped ground shadow as
    // the flyer climbs. Keep it faint when a real shadow map is active.
    const spread = flying && size.span > 0;
    const weight = spread ? (1 - THREE.MathUtils.smoothstep(h, 0, 17)) / (1 + .13 * h)
      : swimming ? 0 : THREE.MathUtils.clamp(1 - Math.abs(clearance) * 2.5, 0, 1);
    const radius = spread ? .67 * size.span * scale + .06 * h : .09 + length * .52;
    const offset = .04 + h * .3;
    flow.shadow.value.set(x - offset * sun.x, z - offset * sun.z, 1 / radius,
      weight * (W.P.shadows ? (spread ? .17 : .29) : .56));
    if (spread) flow.axis.value.set(Math.cos(yaw), -Math.sin(yaw));
    else flow.axis.value.set(Math.sin(yaw), Math.cos(yaw));

    // Painted rigs share this uniform with the duck's cloned eye material.
    // Standard materials already use the park's directional light.
    const u = W.scene.userData.coat?.uniforms;
    if (u) {
      u.sunDirection.value.copy(sun);
      const map = W.vegetation.field.map;
      const i = Math.floor(x - map.x0), j = Math.floor(z - map.z0);
      const cover = i >= 0 && j >= 0 && i < map.width && j < map.height
        ? map.ground[2 * (j * map.width + i)] / 255 : 0;
      const shade = cover * THREE.MathUtils.clamp(1 - clearance / 16, 0, 1);
      u.directLight.value = (.58 + .42 * Math.min(1, W.atmo.sun.intensity / 2.6)) * (1 - .44 * shade);
    }
  }
  return { flow, follow };
}
