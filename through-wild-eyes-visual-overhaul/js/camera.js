// Camera rig. Height, distance and field of view come from each species' `camera` block, so a cockatoo on a branch,
// a bat hanging in the camp and either one in flight are framed differently.
//   third     chase camera that swings behind the animal, drags to look, pinches/wheels to zoom
//   first     at the animal's eye (kept upright for comfort, even when a bat hangs upside down)
//   cinematic slow, smoothed drift around the animal
//   aerial    high overview that follows the animal
//   photo     simulation paused, free orbit, HUD hidden
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { wind } from '../../parramatta-park-v3/js/vegetation.js';

const V = THREE.Vector3, damp = (k, dt) => 1 - Math.exp(-k * dt), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// Comfort framing in degrees and metres. These are display approximations,
// independent of the documented visual sensitivity modes and physics.
const firstPerson = {
  cockatoo: [11,.073], flyingfox:[8,.1], duck:[13,.12], ibis:[14,.125],
  possum:[5,.14], waterdragon:[9,.1], kookaburra:[7,.087],
};
export const VIEWS = ['third', 'first', 'cinematic', 'aerial'];

// The trunk profile is too coarse to catch a bough across the chase
// camera. Trace the actual supporting tree in its local coordinates.
// Keep the requested zoom and release the correction gradually.
class PerchView {
  constructor() {
    this.ray = new THREE.Ray();
    this.a = new V();
    this.b = new V();
    this.c = new V();
    this.hit = new V();
    this.target = new V();
    this.last = new V(Infinity, Infinity, Infinity);
    this.aim = new V();
    this.pull = 0;
  }
  // The centre ray can pass cleanly between two birds even when a twig
  // hides one bill. Check the two faces, breasts and the transfer point
  // once per perch, before settling into the opening or reunion shot.
  pair(env, site, player, pip) {
    if (this.pairSite===site) return;
    this.pairSite=site;
    this.pairYaw=0;
    this.pairPitch=.24;
    const tree=env.trees[site.tree],geo=env.branches.bark?.[site.type];
    if(!tree || !geo?.index)return;
    const local=p=>new V(p.x-tree.x,p.y-tree.y,p.z-tree.z)
      .applyAxisAngle(THREE.Object3D.DEFAULT_UP,-tree.r).divideScalar(tree.s);
    const left=local(player),right=local(pip),mid=left.clone().lerp(right,.5);
    const centre=mid.clone();centre.y+=.218/tree.s;
    const body=(p,h)=>new V(p.x,p.y+h/tree.s,p.z);
    const targets=[body(left,.32),body(right,.32),centre,body(left,.16),body(right,.16),body(left,.085),body(right,.085),
      body(left,.045),body(right,.045),body(mid,.09)];
    const {ray,a,b,c,hit}=this, ix=geo.index.array, pos=geo.attributes.position;
    const nearby=[], span=2.2/tree.s;
    for(let i=0;i<ix.length;i+=3){
      a.fromBufferAttribute(pos,ix[i]);b.fromBufferAttribute(pos,ix[i+1]);c.fromBufferAttribute(pos,ix[i+2]);
      if(Math.min(a.x,b.x,c.x)>centre.x+span || Math.max(a.x,b.x,c.x)<centre.x-span ||
         Math.min(a.y,b.y,c.y)>centre.y+span || Math.max(a.y,b.y,c.y)<centre.y-span ||
         Math.min(a.z,b.z,c.z)>centre.z+span || Math.max(a.z,b.z,c.z)<centre.z-span)continue;
      nearby.push(i);
    }
    const eye=new V();
    let best=Infinity;
    // Look just above the foreground fork, including the low gap
    // between the two grips where a branch can obscure the handoff.
    for(const pitch of [.54,.43,.24,.06,.68])for(const offset of [0,.28,-.28,.52,-.52]){
      const yaw=site.yaw+Math.PI-tree.r+offset;
      eye.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
        .multiplyScalar(1.65/tree.s).add(centre);
      let cost=Math.abs(offset)+Math.abs(pitch-.54);
      for(let j=0;j<targets.length;j++){
        ray.origin.copy(targets[j]);
        const distance=ray.direction.subVectors(eye,ray.origin).length();
        ray.direction.normalize();
        for(const i of nearby) {
          a.fromBufferAttribute(pos,ix[i]);b.fromBufferAttribute(pos,ix[i+1]);c.fromBufferAttribute(pos,ix[i+2]);
          if(ray.intersectTriangle(a,b,c,false,hit) && hit.distanceTo(ray.origin)<distance){
            cost+=j<3?4:1;
            break;
          }
        }
        if(cost>=best)break;
      }
      if(cost<best){best=cost;this.pairYaw=offset;this.pairPitch=pitch;}
      if(!cost)return;
    }
  }
  update(dt, env, site, eye, focus, aim, minimum) {
    const geometry = env.branches.bark?.[site.type],
      tree = env.trees[site.tree];
    if (!tree || !geometry?.index) return;
    if (
      this.site !== site ||
      this.last.distanceToSquared(eye) > 0.000025 ||
      this.target.distanceToSquared(aim) > 0.000025
    ) {
      if (this.site !== site) this.pull = 0;
      this.site = site;
      this.last.copy(eye);
      this.target.copy(aim);
      const { ray, a, b, c, hit } = this;
      const cos = Math.cos(tree.r),
        sin = Math.sin(tree.r);
      const local = (v, out) => {
        const x = v.x - tree.x,
          z = v.z - tree.z;
        out.set(cos * x - sin * z, v.y - tree.y, sin * x + cos * z).divideScalar(tree.s);
      };
      local(aim, ray.origin);
      local(eye, ray.direction);
      ray.direction.sub(ray.origin);
      const length = ray.direction.length();
      ray.direction.normalize();
      const ix = geometry.index.array,
        p = geometry.attributes.position;
      let nearest = Infinity;
      for (let k = 0; k < ix.length; k += 3) {
        a.fromBufferAttribute(p, ix[k]);
        b.fromBufferAttribute(p, ix[k + 1]);
        c.fromBufferAttribute(p, ix[k + 2]);
        if (!ray.intersectTriangle(a, b, c, false, hit)) continue;
        const dist = hit.distanceTo(ray.origin);
        if (dist * tree.s > 0.14 && dist <= length + 0.04 / tree.s) nearest = Math.min(nearest, dist);
      }
      this.limit = Number.isFinite(nearest)
        ? Math.max(0, 1 - Math.max(minimum / tree.s, nearest - 0.14 / tree.s) / length)
        : 0;
    }
    this.pull = Math.max(this.limit, this.pull * Math.exp(-5 * dt));
    if (this.pull > 0.0001) {
      eye.lerp(aim, this.pull);
      focus.lerp(aim, this.pull);
    }
  }
}

export class CameraRig {
  constructor(camera, env) { this.cam = camera; this.env = env; this.mode = 'third'; this.yawOff = 0; this.pitch = 0.18; this.zoom = 1; this.pos = null; this.look = new V(); this.orbit = 0; this.reduced = false; }
  set(mode) {
    const had = !!this.pos;
    const photoAngle = mode === 'photo' && this.mode === 'third' && this.seatAngle
      ? wrap(this.seatAngle + this.yawOff) : 0;
    if (mode === 'photo') {
      this.photoFov = this.cam.fov;
      this.photoZoom = this.zoom;
    } else if (this.mode === 'photo' && this.closeUp) {
      this.cam.fov = this.photoFov;
      this.cam.updateProjectionMatrix();
    }
    this.closeUp = 0;
    this.seatAngle = this.focusHeight = undefined;
    this.manualView = false;
    this.mode = mode;
    this.yawOff = photoAngle;
    if (had && (mode === 'third' || mode === 'photo')) {
      // Start from the actual view, including any close branch correction.
      const offset = (this.startOffset ||= new V()).subVectors(this.pos, this.look);
      this.startYaw = Math.atan2(offset.x, offset.z);
      this.startPitch = Math.atan2(offset.y, Math.hypot(offset.x, offset.z));
      this.startRadius = Math.max(.1, offset.length());
      this.blend = this.turnArc = 0;
    } else this.pos = null;
  }
  update(dt, a, I) {
    const sp = a.species.camera, cam = this.cam, env = this.env, st = a.state;
    const bird = a.species.id === 'cockatoo', fox = a.species.id === 'flyingfox';
    const follow = this.mode === 'third' && (bird || fox);
    // The canopy uses the actual lens and rendered contact point, so
    // sharing the frame or replaying a shot won't move the clear patch.
    const barkView = env.branches?.W?.vegetation?.flow?.barkView?.value;
    if (barkView) {
      const clear = (bird || fox) && this.mode !== 'first' && this.mode !== 'aerial';
      const height = bird ? .18 : st === 'hang' ? -.195 : st === 'ground' ? .1 : -.19 * (a.flip || 0);
      const pair=clear && (a.featherPair || a.nightPair) && a.familyView;
      barkView.set(a.featherPair ? .21 : height, clear ? (st === 'fly' ? .44 : pair ? .45 : .26) : 0);
      // The partner's feet can be on a different part of the bough.
      // Clear both faces from the midpoint, leaving the grips untouched.
      const pairView=env.branches.W.vegetation.flow.pairView?.value;
      if(pairView){
        if(pair) pairView.set((pair.x-a.pos.x)*.5,(pair.y-a.pos.y)*.5,(pair.z-a.pos.z)*.5,
          Math.min(.26,.5*Math.hypot(pair.x-a.pos.x,pair.y-a.pos.y,pair.z-a.pos.z)));
        else pairView.w=0;
      }
    }
    // Blending is for one subject. Carrying the previous chase position into
    // a different habitat also makes the stem query span the whole park.
    if (this.lastEye !== a) {
      this.pos = this.lastSubject = null;
      this.seatAngle = this.focusHeight = undefined;
      this.manualView = false;
      this.nectarView = this.plumeView = 0;
      this.sharing=0; this.sharePoint=null;
      this.wasRest = undefined;
      this.easeT = this.wk = 0;
      if (this.perchView) this.perchView.site = null;
    }
    // look input (drag / right stick) offsets the view; it eases back behind the animal while flying
    this.yawOff = wrap(this.yawOff - I.lookX * 0.0065); this.pitch = Math.max(-0.6, Math.min(1.25, this.pitch + I.lookY * 0.005));
    // Continue the normal pinch/wheel gesture with an optical zoom. Keep
    // the orbit outside the wings and the extra zoom local to Photo mode.
    const portrait = this.mode === 'photo' && a.model?.head &&
      (a.species.id === 'cockatoo' || a.species.id === 'flyingfox');
    if (portrait) {
      this.photoZoom = Math.max(.09, Math.min(4, (this.photoZoom ?? this.zoom) * I.zoom));
      const amount = Math.max(0, (.45 - this.photoZoom) / .36);
      this.closeUp += (amount - this.closeUp) * (this.reduced ? 1 : damp(13, dt));
      if (this.closeUp < .0001) this.closeUp = 0;
    } else this.zoom = Math.max(0.45, Math.min(4, this.zoom * I.zoom));
    // A one-frame request from the river adventure only. Let the pan
    // reach its bearing before recentering and lift the sightline to the
    // gallery roof. Never change the player's steering or chosen zoom.
    const pan=this.galleryTarget || 0;
    this.galleryTarget=0;
    const framingCity=st==='fly' && this.mode==='third' && !this.reduced && !this.touring;
    this.gallery=framingCity ? THREE.MathUtils.lerp(this.gallery||0,pan,damp(4,dt)) : 0;
    if(this.gallery<.0001)this.gallery=0;
    if(this.overlook>0) this.overlook=I.looking||I.lookY||st!=='fly'?0:Math.max(0,this.overlook-dt);
    if ((st === 'fly' || st === 'approach') && !I.looking && this.mode !== 'photo') {
      this.yawOff *= 1 - damp(1.2*(1-.94*pan), dt);
      if(!this.overlook)this.pitch += (0.16 - this.pitch) * damp(0.8, dt);
    }
    if (a.watch && st === 'perch' && !I.looking && this.mode === 'third') this.pitch += (0.8 - this.pitch) * damp(0.9, dt);   // a watching kookaburra: the view tips down towards the ground it is watching
    const resting = st === 'perch' || st === 'hang' || st === 'ground' || st === 'climb' || st === 'swim', duck = a.species.id === 'duck';
    // Keep a forward view while walking. Food and the stalking cat
    // approach along the animal's heading, even when standing still.
    const seated = follow && (st === 'perch' || st === 'hang');
    // Open a profile on the actual hanging grip while drinking. The
    // field of view changes optically, leaving collision and zoom intact.
    const nectar = fox && seated && a.feedT > 0 && a.model?.foodKind === 'blossom' &&
      !this.manualView && !I.looking && !I.lookX && !I.lookY && this.zoom === 1 && !a.familyView;
    this.nectarView = !follow || !fox || this.reduced ? 0 :
      THREE.MathUtils.damp(this.nectarView || 0, nectar ? 1 : 0, nectar ? 5 : 8, dt);
    if (follow) {
      // A side view exposes the bill and crest above the branch. A fox
      // is best seen from below the grip, looking up at the roost.
      // Leave a manually chosen angle alone until the next flight.
      if (!resting) this.manualView = false;
      else if (I.looking || I.lookX || I.lookY || this.zoom !== 1 || (!this.pos && this.yawOff))
        this.manualView = true;
      const profile = seated && !a.familyView && !this.reduced;
      const angle = profile ? (bird ? 1.95 : .61 + .43 * this.nectarView) : 0;
      const k = this.pos ? damp(seated ? 2.8 : 5,dt) : 1;
      if (!this.manualView || !seated) {
        // Limit the initial swing at lift-off, especially from a
        // cockatoo's three-quarter view to the rear flight camera.
        const previous = this.seatAngle || 0;
        const sweep = this.pos ? 3.2 * dt : Math.PI;
        this.seatAngle = previous + THREE.MathUtils.clamp((angle - previous) * k, -sweep, sweep);
        if (profile) this.pitch += ((bird ? .18 : -.14) - this.pitch) * k;
      }
    }
    // Phase 9: after landing or taking off, ease the framing for 0.7 s instead of jumping to the new distance, height and heading
    if (this.wasRest !== undefined && resting !== this.wasRest && this.pos) this.easeT = 0.7; this.wasRest = resting; this.easeT = Math.max(0, (this.easeT || 0) - dt); const easing = this.easeT > 0;
    let fovT = this.mode === 'first' ? sp.fov + firstPerson[a.species.id][0] : this.mode === 'aerial' ? 55 : sp.fov + (st === 'fly' && !this.reduced ? Math.min(10, a.speed * 0.5) : 0);
    const pairShot=(a.featherPair||a.nightPair) && this.mode==='third' && !this.reduced && !this.manualView &&
      !I.looking && !I.lookX && !I.lookY && this.zoom===1;
    const plume=bird && seated && !this.reduced && !this.manualView && this.zoom===1;
    const inspect=plume && a.inspectFeather && a.familyView;
    this.plumeView=plume?THREE.MathUtils.damp(this.plumeView||0,inspect?1:0,5,dt):0;
    if(inspect)this.plumeYaw=a.featherBearing;
    if(inspect)fovT=cam.aspect<1?47:31;
    if(pairShot) fovT=(cam.aspect<1?60:38)+14*(a.nightPull||0);
    if(pairShot && a.featherPair)fovT=cam.aspect<1?56:32;
    if(this.gallery)fovT+=this.gallery*Math.max(0,(cam.aspect<1?85:76)-fovT);
    if (this.nectarView > .001) {
      const framing = Math.max(34, 2 * Math.atan(.22 / cam.aspect) * 180 / Math.PI);
      fovT += (Math.min(framing, fovT) - fovT) * this.nectarView;
    }
    const close = portrait ? this.closeUp : 0;
    if (close) {
      // Frame the actual rig in metres, allowing for narrow portrait screens.
      const span = a.species.id === 'cockatoo' ? .256 : .182;
      const distance = (resting ? sp.near : sp.dist) * .45 * 1.2;
      const field = 2 * Math.atan(span / (2 * distance * Math.min(1,cam.aspect)));
      const minimum = Math.min(fovT, field * 180 / Math.PI);
      fovT *= Math.pow(minimum / fovT, close);
    }
    cam.fov += (fovT - cam.fov) * (close ? 1 : damp(3, dt));
    cam.updateProjectionMatrix();
    // eye/focus point: the hanging bat's head is below its feet
    const focus = this.look.copy(a.pos);
    this.wk = (this.wk || 0) + (((a.watch && st === 'perch' && this.mode === 'third') ? 1 : 0) - (this.wk || 0)) * damp(2, dt);   // watching kookaburra: frame the ground ahead too
    if (follow) {
      // Ease just the offset in the animal's frame. A world-space lag
      // would swing the player out of the picture during fast banking.
      const flip = st === 'approach' ? a.flip || 0 : 0;
      const air = bird ? .35 : .215 - .37 * flip;
      const rest = a.familyView
        ? (bird ? (a.featherPair ? .218 : .3) : st === 'hang' ? -.22 : .215)
        : (bird ? .225 : st === 'hang' ? -.155 : .185);
      const height = resting ? rest : air;
      this.focusHeight = this.pos && this.focusHeight !== undefined
        ? THREE.MathUtils.damp(this.focusHeight, height, 9, dt) : height;
      focus.y += this.focusHeight;
    } else if (st === 'hang' || (st === 'approach' && a.flip > 0.5)) focus.y -= 0.22; else if (a.species.id === 'cockatoo') focus.y += resting ? 0.3 : 0.2; else if (duck) focus.y += st === 'swim' ? 0.16 : st === 'ground' ? 0.26 : 0.05; else if (a.species.id === 'ibis') focus.y += st === 'ground' || st === 'perch' ? 0.5 : 0.08; else if (a.species.id === 'possum') focus.y += st === 'climb' ? 0.25 : 0.16; else if (a.species.id === 'waterdragon') focus.y += st === 'climb' ? 0.15 : st === 'swim' ? 0.04 : 0.07; else if (a.species.id === 'kookaburra') focus.y += resting ? 0.2 : 0.04;
    // A grounded fox's origin is at its feet. A ray from ground level
    // collides with the near ground and pulls the lens inside the torso.
    if (!follow && st === 'ground' && fox) focus.y += .215;
    if (close) {
      const target = this.headPoint ||= new V();
      a.model.head.getWorldPosition(target);
      focus.lerp(target, close * (2 - close));
    }
    // This is transient framing. Never change the player's chosen zoom,
    // heading, lens, reduced-motion preference or collision checks.
    let shareDistance=0;
    const sharingSeat=((st==='ground' || st==='perch') && a.species.id==='cockatoo') ||
      (st==='hang' && a.species.id==='flyingfox');
    if (this.mode==='third' && sharingSeat &&
        !this.reduced && !I.looking && !I.lookX && !I.lookY && this.zoom===1) {
      const target=a.familyView;
      if (target) {
        (this.sharePoint ||= new V()).copy(target);
        this.familySpan=target.familySpan||0;
      }
      // Begin on the two perches. Easing from behind one bird would
      // hide Pip during the invitation and swing through the branch.
      this.sharing=!this.pos && (a.featherPair || a.nightPair) && target ? 1 :
        THREE.MathUtils.damp(this.sharing||0,target ? 1 : 0,target ? 6 : 3,dt);
      if (this.sharePoint && this.sharing>.001) {
        const point=this.sharePoint;
        const x=point.x-a.pos.x, z=point.z-a.pos.z;
        const gap=Math.max(this.familySpan||0,Math.hypot(x,point.y-a.pos.y,z));
        const blend=this.sharing*(1-THREE.MathUtils.smoothstep(gap,2.6,3.4));
        focus.x+=.5*x*blend; focus.z+=.5*z*blend;
        focus.y+=.5*(point.y-a.pos.y)*blend;
        const tan=Math.tan(cam.fov*Math.PI/360)*Math.min(1,cam.aspect);
        shareDistance=blend*Math.max(0,Math.min(5.6,(.55*gap+.22)/Math.max(tan,.15)+gap*.28)-sp.near);
      }
    } else this.sharing=0;
    if(this.plumeView>.001 && this.sharePoint) {
      // The clue is attached to the bark, not the midpoint between the
      // animal's chest and the branch. Keep the quill central on phones.
      focus.lerp(this.sharePoint,this.plumeView);
      shareDistance*=1-this.plumeView;
    }
    const checkPerch = this.mode === 'third' && (st === 'hang' || st === 'perch') && a.site && !a.hop && !a.site.hollow;
    if (checkPerch) (this.perchView ||= new PerchView()).aim.copy(focus);
    else if (this.perchView) this.perchView.site = null;
    let want;
    // chase heading: smooth only the camera's yaw (no positional lag, so fast flight stays framed)
    if (this.heading === undefined || this.pos === null) this.heading = a.yaw;
    const turn = st === 'fly' || st === 'approach' ? (follow ? 5.6 : 3.2) : st === 'pounce' ? 6 : 9;
    this.heading += wrap(a.yaw - this.heading) * damp(turn * (easing ? (follow ? .5 : .35) : 1), dt);
    // The compass and flight cues use chase + yawOff, including this
    // framing offset. Do not feed it into the player's head-turn input.
    this.chase = this.heading + (follow ? this.seatAngle || 0 : 0);
    let yaw = (this.mode === 'third' || this.mode === 'photo' ? this.chase : a.yaw) + this.yawOff;
    // A visitor can arrive along the sightline, behind the player or
    // between the camera and a bough. Frame the pair a little side-on while
    // sharing the branch. Leave the selected heading and zoom untouched.
    if (checkPerch && this.sharing && a.visitFrame && a.familyView) {
      const dx=a.familyView.x-a.pos.x,dz=a.familyView.z-a.pos.z;
      const gap=Math.atan2(dx,dz)-yaw;
      const axis=.5*Math.atan2(Math.sin(2*gap),Math.cos(2*gap));
      this.visitAngle=(axis<0?-1:1)*Math.max(0,(pairShot?1.26:.78)-Math.abs(axis));
    } else if (!checkPerch || !this.sharing || a.familyView) this.visitAngle=0;
    if(this.visitAngle)yaw-=this.visitAngle*this.sharing;
    let pitch=this.pitch;
    if(pairShot && a.featherPair && this.sharing && checkPerch && a.familyView){
      this.perchView.pair(env,a.site,a.pos,a.familyView);
      const offset=a.site.yaw+Math.PI+this.perchView.pairYaw-yaw;
      yaw+=Math.atan2(Math.sin(offset),Math.cos(offset))*this.sharing;
      pitch+=(this.perchView.pairPitch-pitch)*this.sharing;
    }
    if(this.plumeView>.001 && Number.isFinite(this.plumeYaw)){
      yaw+=wrap(this.plumeYaw-yaw)*this.plumeView;
      pitch+=(.63-pitch)*this.plumeView;
    }
    if (this.mode !== 'first' || this.lastEye !== a) this.eyeOffset = null;
    this.lastEye=a;
    if (this.mode === 'first') {
      want = new V(a.pos.x, a.pos.y + (st === 'hang' ? -0.3 : a.species.id === 'cockatoo' ? (resting ? 0.34 : 0.24) : duck ? (st === 'swim' ? 0.17 : st === 'ground' ? 0.29 : 0.05) : a.species.id === 'ibis' ? (resting ? 0.62 : 0.08) : a.species.id === 'possum' ? (st === 'climb' ? 0.3 : 0.17) : a.species.id === 'waterdragon' ? (st === 'swim' ? 0.17 : 0.16) : a.species.id === 'kookaburra' ? (resting ? 0.21 : 0.04) : 0.06), a.pos.z);   // the dragon's eye is low: kept above the near clip plane
      if (a.species.id === 'flyingfox') {
        // Stabilise the anatomical offset only. Keep movement immediate and
        // the horizon upright through a drop, inversion or trunk transition.
        const hanging = st === 'hang' ? 1 : st === 'approach' ? a.flip : 0;
        const height = st === 'climb' ? .244 : st === 'ground' ? .082 : .025 - .351 * hanging;
        const reach = st === 'climb' ? 0 : st === 'ground' ? .102 : .096 * (1 - hanging);
        want.set(-Math.sin(a.yaw)*reach,height,-Math.cos(a.yaw)*reach);
      } else {
        const reach=st==='climb'?0:firstPerson[a.species.id][1];
        want.set(-Math.sin(a.yaw)*reach,want.y-a.pos.y,-Math.cos(a.yaw)*reach);
        if(!this.reduced && st==='ground') want.y+=Math.min(.003,a.walk*.002)*Math.sin(a.t*8);
      }
      if (!this.eyeOffset) this.eyeOffset=want.clone();
      else this.eyeOffset.lerp(want,damp(this.reduced?6:11,dt));
      want.copy(a.pos).add(this.eyeOffset);
      cam.position.copy(want);
      cam.rotation.set(-this.pitch * 0.8 + (st === 'fly' ? a.pitch * 0.7 : 0) + 0.1, yaw, this.reduced ? 0 : a.roll * 0.4, 'YXZ');
      wind.fade.value.set(want.x, want.y, want.z, 2.2); this.pos = null; return;
    }
    if (this.mode === 'aerial') {
      const h = 45 * this.zoom; want = new V(a.pos.x + Math.sin(yaw) * h * 0.35, a.pos.y + h, a.pos.z + Math.cos(yaw) * h * 0.35);
    } else if (this.mode === 'cinematic') {
      // reduced motion: a steady three-quarter view with no orbiting drift or bobbing (Phase 9)
      const mv = this.reduced ? 0 : 1; this.orbit += dt * 0.12 * mv;
      // Carry the camera along with the animal. Ease the offset
      // separately so the camera doesn't lag several wing spans behind.
      if (this.touring || this.trackFlight) {
        if (this.pos && this.lastSubject) this.pos.add(a.pos).sub(this.lastSubject);
        (this.lastSubject ||= new V()).copy(a.pos);
      }
      const distance = this.touring ? (resting ? sp.near * 1.2 : sp.dist * 1.4) : sp.cine;
      const bearing = this.trackFlight && !this.touring ? this.heading + this.yawOff : yaw;
      const d = distance * this.zoom, ang = bearing + Math.PI * 0.75 + Math.sin(this.orbit) * 0.9 * mv;
      want = new V(a.pos.x + Math.sin(ang) * d, focus.y + d * (0.25 + 0.12 * Math.sin(this.orbit * 0.7) * mv), a.pos.z + Math.cos(ang) * d);
      if (this.touring) this.tourFrame?.(focus,want,dt,I);
    } else {
      if (this.wk > 0.01) { focus.x -= Math.sin(a.yaw) * 0.8 * this.wk; focus.z -= Math.cos(a.yaw) * 0.8 * this.wk; focus.y -= 0.3 * this.wk; }   // looking down from above and behind: the bird low in the view, the ground ahead above it
      const framing = portrait ? Math.max(.45, this.photoZoom) : this.zoom;
      // Keep a margin around both wingtips even on narrow phones. Retain
      // the selected zoom multiplier and the wider two-animal framing.
      const tan = Math.tan(cam.fov * Math.PI / 360) * cam.aspect;
      const distance = follow ? Math.max(sp.dist, Math.min(sp.dist * 1.5,
        (a.species.size?.span || 1) / (1.52 * tan))) : sp.dist;
      const near = follow && !(this.sharing > .001) ? (bird ? 1.18 : 1.1) : sp.near;
      const base = resting ? near : st === 'approach' ? distance + (near - distance) * a.flare : distance;
      const dT = THREE.MathUtils.lerp((pairShot ? (a.nightPull||0)*4 : 0) + shareDistance + base * framing * (this.mode === 'photo' ? 1.2 : 1) * (1 + 0.6 * this.wk),1,this.plumeView);
      const p = pitch + (st === 'fly' ? -a.pitch * 0.35 : 0), hT = resting ? 0 : sp.height * 0.4;
      const k = damp(easing ? (follow && !resting ? 8 : 3) : 30, dt); this.dSm = this.dSm === undefined || !this.pos ? dT : this.dSm + (dT - this.dSm) * k; this.hSm = this.hSm === undefined || !this.pos ? hT : this.hSm + (hT - this.hSm) * k; const d = this.dSm;
      want = new V(focus.x + Math.sin(yaw) * Math.cos(p) * d, focus.y + Math.sin(p) * d + this.hSm, focus.z + Math.cos(yaw) * Math.cos(p) * d);
    }
    if (!this.pos) {
      this.pos = want.clone();
      this.blend = 1;
    } else if (this.mode === 'third' || this.mode === 'photo') {
      // Ease in the moving animal's frame, with a zero-speed finish.
      // A straight line from the other side of a Photo orbit cuts through
      // the body. A fixed-time exponential also snaps at the end of an
      // aerial descent, especially at wide zoom.
      this.blend = Math.min(1, this.blend + dt * 2.5);
      if (this.blend >= 1) this.pos.copy(want);
      else {
        const t = THREE.MathUtils.smoothstep(this.blend, 0, 1);
        const end = this.pos.subVectors(want, focus);
        const radius = this.startRadius * (end.length()/this.startRadius) ** t;
        this.turnArc += wrap(Math.atan2(end.x,end.z) - this.startYaw - this.turnArc);
        const az = this.startYaw + this.turnArc * t;
        const el = THREE.MathUtils.lerp(this.startPitch, Math.atan2(end.y, Math.hypot(end.x,end.z)), t);
        this.pos.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el))
          .multiplyScalar(radius).add(focus);
      }
    } else this.pos.lerp(want, damp(this.mode === 'cinematic' ? 1.5 : 5, dt));
    // Check the actual interpolated sightline against the measured stem
    // profiles. Slide round a close trunk instead of collapsing onto the animal.
    if (this.mode !== 'aerial') {
      const dx = this.pos.x - focus.x, dz = this.pos.z - focus.z, len2 = dx*dx + dz*dz;
      if (len2 > 0.001) for (const i of env.branches.treesNear(focus.x, focus.z, Math.sqrt(len2) + 3)) {
        const o = env.trees[i], t = Math.min(1, ((o.x-focus.x)*dx + (o.z-focus.z)*dz)/len2);
        if (t <= 0) continue;
        const h = focus.y + (this.pos.y-focus.y)*t - o.y;
        if (h < 0 || h > 15*o.s) continue;
        const r = Math.min(1.1*o.s,env.branches.trunkR(o,h)) + 0.13;
        const gap = Math.hypot(o.x-focus.x-t*dx,o.z-focus.z-t*dz);
        if (gap >= r) continue;
        const d = Math.hypot(o.x-focus.x,o.z-focus.z);
        if (d < r + 0.5) {
          this.pos.x = focus.x + (focus.x-o.x) / (d || 1) * Math.sqrt(len2);
          this.pos.z = focus.z + (focus.z-o.z) / (d || 1) * Math.sqrt(len2);
        } else this.pos.lerp(focus, 1-Math.max(0,(d-r)/Math.sqrt(len2)));
        break;
      }
    }
    // Test the final lens after interpolation and trunk avoidance. A
    // clear destination can still leave the current camera inside a roof.
    const eye = this.pos;
    for (let i = 1; i <= 6; i++) {
      const t = i/6, x = focus.x + (eye.x-focus.x)*t, z = focus.z + (eye.z-focus.z)*t;
      const y = focus.y + (eye.y-focus.y)*t;
      if (y < env.roofAt(x,z,y)) {
        // Refine only the obstructed interval. A fixed fraction of zoom
        // can lift the eye all the way onto an adjacent building.
        let lo=(i-1)/6, hi=t;
        for (let j=0;j<5;j++) {
          const m=(lo+hi)*.5, h=focus.y+(eye.y-focus.y)*m;
          if (h < env.roofAt(focus.x+(eye.x-focus.x)*m,focus.z+(eye.z-focus.z)*m,h)) hi=m;
          else lo=m;
        }
        eye.lerpVectors(focus,eye,Math.max(0,lo-.08/Math.max(.08,eye.distanceTo(focus))));
        if (eye.distanceToSquared(focus)<.09) eye.y=focus.y+.3;
        break;
      }
      if (y < env.H(x,z)+.15) {
        eye.lerpVectors(focus,eye,Math.max(.25,t-.15));
        break;
      }
    }
    eye.y=Math.max(eye.y, env.floor(eye.x,eye.z,eye.y)+.25, env.overWater(eye.x,eye.z) ? env.waterLevel+.3 : -Infinity);
    // Avoid a sudden extreme close-up in tight forks. The wood fade
    // handles any remaining overlap without cropping the face or tail.
    if (checkPerch) this.perchView.update(dt, env, a.site, this.pos, focus,
      this.perchView.aim, follow && barkView ? .99 : .46);
    // Phase 9: never render from an invalid camera (a NaN anywhere draws an empty frame); fall back to the last good view
    if (!Number.isFinite(this.pos.x + this.pos.y + this.pos.z) || !Number.isFinite(focus.x + focus.y + focus.z)) { this.fixes = (this.fixes || 0) + 1; this.pos = null; if (this.good) cam.position.copy(this.good); return; }
    cam.position.copy(this.pos); cam.lookAt(focus); (this.good ||= new V()).copy(this.pos);
    if(this.gallery)cam.rotateX(.166*this.gallery);
    if (st === 'fly' && this.mode === 'third' && !this.reduced) cam.rotateZ(-a.roll * (follow ? .08 : .18));
    // fade foliage between the camera and a perched/hanging animal so it stays visible
    const dCam = cam.position.distanceTo(focus);
    // The roost shot spans several hanging foxes in a dense canopy.
    // Clear the foreground across the group, not just the centre fox.
    const roost = this.touring && this.mode === 'cinematic' && fox && st === 'hang';
    wind.fade.value.set((cam.position.x + focus.x) / 2, (cam.position.y + focus.y) / 2, (cam.position.z + focus.z) / 2, this.mode === 'aerial' ? 0 : Math.max(2.4, dCam * (roost ? 1.22 : .88)));
  }
}
