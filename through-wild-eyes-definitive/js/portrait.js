// The painted rigs are reserved for the focal animal. Neighbours retain V3's
// lighter skeletons, distance culling and original behaviour controllers.
import { flyingFox } from './models/painted-flying-fox.js?v=3109810031';
import { cockatoo } from './models/painted-cockatoo.js?v=3109810031';
import { blackDuck } from './models/painted-duck.js?v=3109810031';

export function portrait(scene, species) {
  const make = { flyingfox: flyingFox, cockatoo, duck: blackDuck }[species.id];
  const m = make ? make(scene) : species.make(1);
  m.root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.frustumCulled = o.name === 'patagium'; // moving extremities can leave the bind-pose bounds
    if (o.material.isMeshStandardMaterial) o.material.envMapIntensity = 1.18;
  });
  if (!make || species.id === 'flyingfox') return m;
  const draw = m.pose;
  m.pose = (s) => {
    const ground = s.mode === 'ground';
    let stroke;
    if (species.id === 'duck') {
      stroke = draw(s.dt, s.time, s.mode !== 'fly', s.flapping, s.flare, s.roll, s.pitch, s.first, ground, {
        speed: s.walk || s.paddle,
        dip: ground ? 0 : s.feed,
        turn: s.roll,
      });
    } else {
      stroke = draw(s.dt, s.time, s.rest, s.flapping, s.flare, s.roll, s.pitch, s.first, !!s.walk, s.call);
      if (s.walk) m.root.position.y += Math.abs(Math.sin(s.time * 9)) * 0.016;
    }
    m.head.rotation.y += (s.look || 0) * 0.65;
    m.head.rotation.x -= (s.feed || s.chew || 0) * (0.32 + 0.12 * Math.sin(s.time * 14));
    return stroke || 0;
  };
  return m;
}
