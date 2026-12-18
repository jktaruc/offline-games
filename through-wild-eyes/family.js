// Only one juvenile is active. Reuse the articulated animal rigs and the
// branch's actual tip axis for feet contact. Distant roosts need no animation.
function familyActor(park) {
  const rigs = new Map(),
    v = new THREE.Vector3(),
    grip = new THREE.Vector3();
  let rig,
    age = 0,
    following = false;
  return function update(route, species, position, heading, contact, rest, dt, approach) {
    if (!route?.child) {
      if (rig) rig.root.visible = false;
      rig = null;
      following = false;
      return;
    }
    const perch = route.flyingYoung ? contact : park.perches[route.familySite];
    if (!route.flyingYoung && position.distanceToSquared(perch.pos) > 24 * 24) {
      if (rig) rig.root.visible = false;
      return;
    }
    if (!rig) {
      if (!rigs.has(species.id)) rigs.set(species.id, species.model(park.scene));
      rig = rigs.get(species.id);
    }
    const scale = route.flyingYoung ? 0.86 : 0.64;
    const root = rig.root;
    root.scale.setScalar(scale);
    age += dt;
    const seated = !!perch || rest;
    const arriving = approach?.site;
    const flare = arriving ? THREE.MathUtils.smoothstep(approach.t, 0.76, 1) : 0;
    if (perch || arriving) {
      const target = perch || arriving;
      grip.copy(target.pos).addScaledVector(target.out, -0.41);
      grip.y += species.grip * scale;
    }
    if (perch) {
      root.position.copy(grip);
      root.rotation.y = Math.atan2(-perch.out.x, -perch.out.z);
    } else {
      // Clear the objective at the top centre of a landscape display.
      const wide = park.camera.aspect > 1.1;
      const ahead = seated ? 0 : wide ? 2.3 : 3.5,
        side = seated ? 0.42 : wide ? 1.67 : 0.87;
      v.set(
        position.x + Math.sin(heading) * ahead + Math.cos(heading) * side,
        position.y + (wide ? -0.27 : 0.09),
        position.z - Math.cos(heading) * ahead + Math.sin(heading) * side,
      );
      const floor = Math.max(park.H(v.x, v.z), park.obstacle(v.x, v.z), -0.4);
      v.y = seated ? floor : Math.max(floor + 0.48, v.y);
      if (arriving) v.lerp(grip, flare);
      if (!seated && following) root.position.lerp(v, 1 - Math.exp(-dt * 8) * (1 - flare));
      else root.position.copy(v);
      root.rotation.y = -heading;
    }
    following = true;
    rig.pose(dt, age, seated, !seated && Math.sin(age * 2.8) > 0.1, flare, 0, 0, false);
  };
}
