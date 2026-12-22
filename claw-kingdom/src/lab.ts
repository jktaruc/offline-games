import * as T from "three";
import { fill } from "./bed";
import { prizes } from "./prizes";
import { Machine, dt } from "./machine";
import type { createView } from "./view";
export function lab(
  view: Awaited<ReturnType<typeof createView>>,
  sim: Machine,
) {
  const { scene, renderer, models } = view;
  const panel = document.createElement("div");
  panel.style.cssText =
    "position:fixed;top:10%;left:1%;background:#180832cf;padding:12px;max-height:80vh;overflow:auto;font:12px monospace;max-width:280px";
  panel.innerHTML =
    "<b>Physics Lab · Prize Gallery</b><p><select>" +
    prizes.map((p) => "<option>" + p.name + "</option>").join("") +
    '</select></p><label>Colliders<input type="checkbox"></label><pre></pre>';
  document.body.append(panel);
  const stats = panel.querySelector("pre")!,
    toggle = panel.querySelector("input")!,
    selector = panel.querySelector("select")!;
  const wires = new T.LineSegments(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({
      color: "#ff5243",
      depthTest: false,
      transparent: true,
    }),
  );
  wires.renderOrder = 20;
  wires.frustumCulled = false;
  scene.add(wires);
  const gallery = new T.Scene(),
    camera = new T.OrthographicCamera(-0.56, 0.56, 0.56, -0.56, 0.01, 9);
  gallery.add(
    ...scene.children.filter((o) => o instanceof T.Light).map((o) => o.clone()),
  );
  camera.position.set(0, 0.6, 3);
  camera.lookAt(0, 0.475, 0);
  let rotation = 0;
  const thumb = (id: string, angle = 0) => {
    const toy = models.getObjectByName(id)!.clone();
    toy.rotation.y = angle;
    gallery.add(toy);
    const r = new T.WebGLRenderer({ antialias: true, alpha: true });
    r.setSize(320, 320);
    r.render(gallery, camera);
    const data = r.domElement.toDataURL("image/webp", 0.94);
    gallery.remove(toy);
    r.dispose();
    r.forceContextLoss();
    return data;
  };
  const img = new Image();
  img.width = 160;
  panel.append(img);
  const show = () =>
    (img.src = thumb(prizes[selector.selectedIndex].id, rotation));
  selector.onchange = show;
  show();
  Object.assign(window, { thumb, sim });
  const btn = (text: string, fn: () => void) => {
    const b = document.createElement("button");
    b.textContent = text;
    b.onclick = fn;
    b.style.cssText = "font:13px sans-serif;border-radius:8px";
    panel.append(b);
  };
  const setup = (mode: string) => {
    if (!sim.ready) return;
    for (const t of sim.toys) sim.world.removeRigidBody(t.body);
    sim.toys = [];
    if (mode === "Stock") {
      fill(sim);
      return;
    }
    sim.add(
      prizes[selector.selectedIndex],
      0,
      0.61,
      mode === "Fall" ? 1 : 0.03,
    );
    sim.aim(mode === "Offset" ? 0.37 : 0, 0.61);
    if (mode !== "Fall") sim.drop();
  };
  for (const k of ["Stock", "Fall", "Centre", "Offset"]) btn(k, () => setup(k));
  btn("Rotate", () => {
    rotation += Math.PI / 4;
    show();
  });
  btn("PNG", () => {
    view.draw();
    const a = document.createElement("a");
    a.href = renderer.domElement.toDataURL();
    a.download = "machine.png";
    a.click();
  });
  let count = 0,
    start = performance.now(),
    fps = 0;
  return () => {
    count++;
    if (performance.now() - start > 500) {
      fps = Math.round((1000 * count) / (performance.now() - start));
      count = 0;
      start = performance.now();
    }
    wires.visible = toggle.checked;
    if (wires.visible) {
      const { vertices } = sim.world.debugRender();
      wires.geometry.dispose();
      wires.geometry = new T.BufferGeometry().setAttribute(
        "position",
        new T.BufferAttribute(vertices, 3),
      );
    }
    const fmt = (p: { x: number; y: number; z: number }) =>
      [p.x, p.y, p.z].map((n) => n.toFixed(2)).join(",");
    const toy =
      sim.grips[0]?.toy ??
      sim.toys.find((t) => sim.contacts(t).size) ??
      sim.toys[0];
    stats.textContent = [
      sim.state + " " + fps + " fps " + (dt * 1000).toFixed(2) + " ms",
      "Hinges " + sim.close.map((n) => n.toFixed(2)).join(" "),
      ...sim.grips.map(
        (g) => "Grip N " + g.force.toFixed(1) + " / " + g.limit.toFixed(1),
      ),
      ...(toy
        ? [
            toy.spec.id + " μ " + toy.spec.friction,
            "COM " + fmt(toy.body.worldCom()),
            "m/s " + fmt(toy.body.linvel()),
            ...Array.from(sim.contacts(toy), ([i, p]) => i + ": " + fmt(p)),
          ]
        : []),
    ].join("\n");
  };
}
