"""Shared test-only hooks for deterministic flight and habitat tests."""

from pathlib import Path

src = (Path(__file__).resolve().parents[1] / "motion.js").read_text()
hook = """
  window.sim = {
   step(seconds, poseTime=.05) {
     for(let j=0; j<Math.round(seconds*60); j++) physics(1/60);
     draw(poseTime);
     return [state,position.x,position.y,position.z,velocity,rise,roll,heading,first]
   },
   frame() {
     tick(then+100);
     return [velocity,rise];
   },
   sites: perches.map(({pos})=>[pos.x,pos.y,pos.z,obstacle(pos.x,pos.z)]),
   reset, camera, position, get ground(){return H(position.x,position.z)},
   get contact(){return perches.findIndex(p=>Math.hypot(p.pos.x-position.x,p.pos.y+species.grip-position.y,p.pos.z-position.z)<.001)},
   get snap(){return this.contact>=0},
   get target(){return focus?.id},
   get sitesVisible(){return [...park.rigs.values()].filter(r=>r.root.visible).length}
  };
  window.sim.capture=renderer.render.bind(renderer,scene,camera);
  renderer.render=()=>{};
"""
src = src.replace(
    "return { run, stop, reset, select, drawMap }",
    hook + "return { run, stop, reset, select, drawMap }",
)
assert "window.sim" in src


def instrument(page):
    page.route(
        "**/motion.js",
        lambda route: route.fulfill(body=src, content_type="text/javascript"),
    )
    page.add_init_script(
        "const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name=='tick'?0:raf(f)"
    )
