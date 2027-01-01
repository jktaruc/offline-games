import { fitSkin } from './ronin-wildlife/skin.js?v=947d814cb0';
export { prepareSkins } from './ronin-wildlife/skin.js?v=947d814cb0';
import { exposure } from './ronin-wildlife/exposure.js?v=947d814cb0';
import { equipForaging } from './ronin-wildlife/forage.js?v=947d814cb0';
// Hero rigs and the lower-detail companion share one local painted atlas.
import { flyingFox } from './models/painted-flying-fox.js?v=947d814cb0';
import { cockatoo } from './models/painted-cockatoo.js?v=947d814cb0';
import { blackDuck } from './models/painted-duck.js?v=947d814cb0';

// Only story actors and the player's pair use this path. They share the
// small painted rig with the flock and never request a second hero skin.
export function familyPortrait(scene, species, young=false) {
  if (species.id!=='cockatoo' && species.id!=='flyingfox') return undefined;
  const m=portrait(scene,species,null,{young});
  scene.remove(m.root);
  return m;
}

export function portrait(scene, species, skins, family=null) {
  // Keep contact geometry and the replay channels identical on the unskinned
  // path. Only the decorative feather and fur layers use the extra samples.
  const make = {
    flyingfox: scene => flyingFox(scene, !!family?.young, !!family, !!skins?.flyingfox),
    cockatoo: scene => cockatoo(scene, !!family?.young, !!family, !!skins?.cockatoo),
    duck: blackDuck,
  }[species.id];
  const m = make ? make(scene) : species.make(1);
  if (skins?.[species.id]) fitSkin(m, skins[species.id]);
  m.root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.frustumCulled = o.name === 'patagium'; // moving extremities can leave the bind-pose bounds
    if (o.material.isMeshStandardMaterial) o.material.envMapIntensity = 1.18;
  });
  if (!family) m.exposure = exposure(m, species.id);
  if (species.id==='flyingfox') {
    const draw=m.pose;
    m.pose=s=>{
      const stroke=draw(s);
      if(s.nod) m.head.rotation.x+=.27*s.nod;
      return stroke;
    };
    return equipForaging(m,species.id);
  }
  if (!make) return equipForaging(m, species.id);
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
      stroke = draw(s.dt, s.time, s.rest, s.flapping, s.flare??0, s.roll??0, s.pitch??0, s.first, ground, s.call, s);

    }
    if(s.nod) m.head.rotation.x-=.33*s.nod;
    m.head.rotation.y += (s.look || 0) * 0.65 * (1-(s.brace?.weight||0));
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
