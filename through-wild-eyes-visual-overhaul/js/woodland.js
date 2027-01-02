// Animal contact, moving perches and ultraviolet vision belong to this game.
import { Vector4 } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { BranchMotion } from './branch-motion.js?v=b5270038ba';
import { habitatContact } from './habitat-contact.js?v=b5270038ba';
import { cockatooUV } from './cockatoo-uv.js?v=b5270038ba';

export function wildlifeContact(W) {
  const { flow, follow } = habitatContact(W);
  flow.uv = cockatooUV;
  const pair = flow.contacts = { value: [new Vector4(), new Vector4()] };
  const count = flow.contactCount = { value: 0 };
  flow.shadeBirds = (actors) => {
    let n = 0;
    for (let i = 0; i < 2; i++) {
      const bird = actors?.[i], body = bird?.model?.root;
      if (!body?.parent || !body.visible || bird.state !== 'ground') continue;
      const dx = Math.sin(bird.yaw), dz = Math.cos(bird.yaw);
      pair.value[n++].set(bird.pos.x - .025*dx,bird.pos.z - .025*dz,dx,dz);
    }
    count.value = n;
  };
  return { flow, follow, branchMotion: new BranchMotion(W.trees), dispose: () => { delete flow.shadeBirds; } };
}
