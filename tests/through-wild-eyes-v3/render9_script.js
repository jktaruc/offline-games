// Run after the modes checks, with the animation loop stopped.
(() => {
  const g = window.__twe, r = g.res, first = r.patches[0];
  const food = first.nodes.find(n => n.uses);
  const eye = g.camera.position.clone().set(food.x, food.y, food.z);
  r.updateView(eye);
  const count = first.mesh.count;
  r.strip(food); r.updateView(eye);
  const empty = first.mesh.count;
  r.bloom(food); r.updateView(eye);
  const full = first.mesh.count;
  const visible = full > 0 && empty < count && full < first.nodes.length * first.per;
  r.updateView(eye.set(1e5, 0, 1e5));
  const culled = first.mesh.count === 0 && food.uses === food.max;
  let released = false;
  first.mesh.addEventListener('dispose', () => { released = true; });
  g.setMode('sandbox', { cfg: { ...g.sandboxDefaults(), wildlife: 'busy' } });
  const extras = g.extraLife.map(f => f.birds.length);
  g.setMode('free');

  // Force a slow sample and check that the last operation on the canvas is a draw.
  const W = g.W, events = [], draw = W.render, resize = W.resize;
  W.resize = () => { events.push('resize'); resize(); };
  W.render = t => { events.push('draw'); draw(t); };
  g.fpsAcc = 3; g.frames = 6;
  g.frame(); W.resize = resize; W.render = draw;
  return { visible, culled, released, extras, events, fps: g.fps };
})()
