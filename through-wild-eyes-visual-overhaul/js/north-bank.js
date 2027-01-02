export {addNorthBank, indexRoofs} from '../../shared/ronin-parramatta/north-bank.js';

// Optional airborne entry points for a phone link or a Sandbox start.
// They never change saved lighting preferences or either story's spawn.
export const outlooks={
  stadium:[347,61,135,466,-156,'The ring of lights'],
  cathedral:[714,-10,88,780,-140,'The sandstone spire'],
  square:[884,56,95,848,-96,'The green by the spire']
};
export function flyIn(g,place){
  const a=g.animal;
  if(!Object.prototype.hasOwnProperty.call(outlooks,place)||!['cockatoo','flyingfox'].includes(a.species.id))return false;
  const [x,z,y,tx,tz]=outlooks[place],yaw=Math.atan2(x-tx,z-tz);
  a.placeOnGround(x,z,yaw);
  a.pos.y=y;a.state='fly';a.speed=a.F.cruise;a.vy=0;
  a.flare=a.flip=a.roll=a.pitch=a.boost=0;a.approach=a.approachTarget=null;
  g.rig.set('third');g.rig.pos=null;g.rig.pitch=.46;g.rig.zoom=1.18;
  g.rig.overlook=6;
  return true;
}
