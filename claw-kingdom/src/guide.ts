import type { Machine } from "./machine";

// Project the occupied area of each toy from its real colliders. This is a
// view of the bed, with no selection, snapping or prediction of a catch.
const fabrics: Record<string, string> = {
  bear: "#ce7846",
  panda: "#fff5ff",
  rabbit: "#ffd6e9",
  fox: "#ff6f33",
  frog: "#93e879",
  cat: "#ffb658",
  dog: "#edbe91",
  penguin: "#8494df",
  dragon: "#50e3c7",
  capybara: "#c78b5f",
};
export function depthGuide(machine: Machine) {
  const screen = document.querySelector<HTMLCanvasElement>("#scope")!;
  const ctx = screen.getContext("2d");
  return (visible: boolean, yaw: number) => {
    screen.hidden = !visible || !ctx;
    if (!ctx || !visible) return;
    const { width, height } = screen;
    const c = Math.abs(Math.cos(yaw)),
      s = Math.abs(Math.sin(yaw));
    const k = Math.min(
      (width - 12) / (3 * c + 2.22 * s),
      (height - 12) / (2.22 * c + 3 * s),
    );
    ctx.resetTransform();
    ctx.clearRect(0, 0, width, height);
    ctx.translate(width / 2, height / 2);
    ctx.rotate(yaw);
    ctx.scale(k, k);
    ctx.fillStyle = "#41226a";
    ctx.fillRect(-1.5, -1.11, 3, 2.22);
    ctx.fillStyle = "#26143e";
    ctx.fillRect(-1.5, 0.16, 0.93, 0.95);
    ctx.strokeStyle = "#ab7ad2";
    ctx.lineWidth = 0.022;
    ctx.strokeRect(-1.5, -1.11, 3, 2.22);
    ctx.strokeRect(-1.5, 0.16, 0.93, 0.95);
    ctx.beginPath();
    for (const z of [-0.438, 0.15]) {
      ctx.moveTo(-1.5, z);
      ctx.lineTo(1.5, z);
    }
    ctx.stroke();
    // Draw the top layer last so buried toys cannot hide a reachable one.
    const layers = machine.toys
      .map((t) => ({ ...t, height: t.body.worldCom().y }))
      .sort((a, b) => a.height - b.height);
    for (const { body, spec } of layers) {
      ctx.fillStyle = fabrics[spec.id] ?? "#fdf2ff";
      ctx.lineWidth = 0.025;
      ctx.strokeStyle = "#351d4b";
      // The head and torso follow rotation, including a toy on its side.
      for (const i of [0, 2]) {
        if (i >= body.numColliders()) continue;
        const col = body.collider(i),
          p = col.translation();
        ctx.beginPath();
        ctx.arc(p.x, p.z, col.radius(), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      const q = body.rotation();
      if (Math.abs(1 - 2 * (q.x * q.x + q.z * q.z)) < 0.5) {
        // Mark the balance point on its longer silhouette.
        const p = body.worldCom();
        ctx.fillStyle = "#351d4b";
        ctx.fillRect(p.x - 0.032, p.z - 0.032, 0.064, 0.064);
      }
    }
    const { x, z } = machine.claw;
    ctx.beginPath();
    ctx.moveTo(x, -1.11);
    ctx.lineTo(x, 1.11);
    ctx.moveTo(-1.5, z);
    ctx.lineTo(1.5, z);
    ctx.lineWidth = 0.035;
    ctx.strokeStyle = "#fff5a2";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, z, 0.155, 0, Math.PI * 2);
    ctx.lineWidth = 0.14;
    ctx.strokeStyle = "#43214f";
    ctx.stroke();
    ctx.lineWidth = 0.075;
    ctx.strokeStyle = "#ffe655";
    ctx.stroke();
    for (const i of [2, 5, 8]) {
      const p = machine.links[i].b;
      ctx.beginPath();
      ctx.arc(p.x, p.z, 0.067, 0, Math.PI * 2);
      ctx.lineWidth = 0.06;
      ctx.strokeStyle = "#321039";
      ctx.stroke();
      ctx.fillStyle = "#fffacd";
      ctx.fill();
    }
  };
}
