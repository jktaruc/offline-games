import { exposure } from './ronin-wildlife/exposure.js?v=dc5b747a59';
import { equipForaging } from './ronin-wildlife/forage.js?v=dc5b747a59';
// Hero rigs and the lower-detail companion share one local painted atlas.
import { flyingFox } from './models/painted-flying-fox.js?v=dc5b747a59';
import { cockatoo } from './models/painted-cockatoo.js?v=dc5b747a59';
import { blackDuck } from './models/painted-duck.js?v=dc5b747a59';

export function portrait(scene, species) {
  const make = { flyingfox: flyingFox, cockatoo, duck: blackDuck }[species.id];
  const m = make ? make(scene) : species.make(1);
  m.root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.frustumCulled = o.name === 'patagium'; // moving extremities can leave the bind-pose bounds
    if (o.material.isMeshStandardMaterial) o.material.envMapIntensity = 1.18;
  });
  m.exposure = exposure(m, species.id);
  if (!make || species.id === 'flyingfox') return equipForaging(m, species.id);
  const draw = m.pose;
  m.pose = (s) => {
    const ground = s.mode === 'ground';
    let stroke;
    if (species.id === 'duck') {
      stroke = draw(s.dt, s.time, s.mode !== 'fly', s.flapping, s.flare, s.roll, s.pitch, s.first, ground, {
        wind:s.wind, speed: ground ? s.walk : s.paddle, contact: s.contact, groom:s.groom, look:s.look,
        resting:s.resting, stretch:s.stretch, drink:s.drink,
        dip: ground ? 0 : s.feed,
        turn: s.roll,
      });
    } else {
      stroke = draw(s.dt, s.time, s.rest, s.flapping, s.flare, s.roll, s.pitch, s.first, ground, s.call, s);

    }
    m.head.rotation.y += (s.look || 0) * 0.65;
    m.head.rotation.x -= (s.feed || s.chew || 0) * (0.32 + 0.12 * Math.sin(s.time * 14));
    return stroke || 0;
  };
  return equipForaging(m, species.id);
}

// The group factory attaches the root during assembly. Hand it back detached
// so the existing NPC and family controllers retain ownership of transforms.
export function companionFox(scene, young=false) {
  const rig = flyingFox(scene, young, true);
  scene.remove(rig.root);
  return rig;
}
