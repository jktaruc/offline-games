import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { depthGuide } from "./guide";
import { cabinet, mesh, paint } from "./cabinet";
import type { Machine, Toy } from "./machine";
const up = new T.Vector3(0, 1, 0);
export class GraphicsError extends Error {}
export async function createView(sim: Machine) {
  const canvas = document.querySelector("canvas")!;
  let renderer: T.WebGLRenderer;
  try {
    renderer = new T.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
  } catch (cause) {
    throw new GraphicsError("Unable to create the WebGL 2 renderer", { cause });
  }
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(27, 1, 0.05, 50);
  const models = (await new GLTFLoader().loadAsync("art/plush.glb")).scene;
  const fleece = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
  });
  fleece.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
 float fuzz=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 float yarn=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 outgoingLight=outgoingLight*(.87+.26*yarn)+fuzz*.21*vec3(1.,.78,.88);
 #include <opaque_fragment>`,
    );
  };
  models.traverse((o) => {
    if (o instanceof T.Mesh) o.material = fleece;
  });
  const machine = cabinet(scene, sim.rearHeight);
  const sun = new T.DirectionalLight(0xfff3dd, 2.22);
  sun.position.set(-3, 6, 4);
  const rim = new T.DirectionalLight(0xffc6ee, 2.8);
  rim.position.set(3, 5, -4);
  scene.add(new T.HemisphereLight(0xfffaff, 0xffb8ef, 1.84), sun, rim);
  const toys = new Map<Toy, { plush: T.Object3D; shade: T.Mesh }>();
  const shadeMat = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: paint(128, 128, (g) => {
      const a = g.createRadialGradient(64, 64, 4, 64, 64, 64);
      a.addColorStop(0, "#341248bd");
      a.addColorStop(1, "#54125400");
      g.fillStyle = a;
      g.fillRect(0, 0, 128, 128);
    }),
  });
  const shadow = new T.PlaneGeometry(0.85, 0.76);
  const map = depthGuide(sim);
  const marker = new T.Group();
  scene.add(marker);
  const mark = new T.MeshBasicMaterial({
    color: "#ffef58",
    depthTest: false,
    transparent: true,
    opacity: 1,
  });
  mesh(marker, new T.RingGeometry(0.141, 0.163, 48), mark).rotation.x =
    -Math.PI / 2;
  mesh(
    marker,
    new T.RingGeometry(0.123, 0.181, 48),
    new T.MeshBasicMaterial({
      color: "#46204f",
      transparent: true,
      opacity: 0.8,
      depthTest: false,
    }),
  ).rotation.x = -Math.PI / 2;
  marker.children[1].renderOrder = 7;
  for (const a of [0, 1.57])
    mesh(marker, new T.BoxGeometry(0.08, 0.009, 0.009), mark).rotation.y = a;
  marker.children.forEach((c) => (c.renderOrder ||= 8));
  // A dashed plumb line connects the hub and the actual surface below it.
  const sight = new T.Line(
    new T.BufferGeometry().setFromPoints([new T.Vector3(), up]),
    new T.LineDashedMaterial({
      color: 0xfff599,
      dashSize: 0.042,
      gapSize: 0.037,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  sight.computeLineDistances();
  sight.renderOrder = 6;
  scene.add(sight);
  let yaw = 0,
    pitch = 0.118,
    zoom = 1;
  const target = new T.Vector3(0, 1, 0);
  function frame(angle = yaw, tilt = pitch, scale = zoom) {
    yaw = T.MathUtils.clamp(angle, -1.57, 1.57);
    pitch = T.MathUtils.clamp(tilt, 0.03, 1.565);
    zoom = T.MathUtils.clamp(scale, 0.86, 1.34);
    const aspect = canvas.clientWidth / canvas.clientHeight;
    camera.aspect = aspect;
    const overhead = pitch > 1.1;
    const dist = Math.max(9.73, 9.15 / aspect) / zoom;
    machine.hatch.visible =
      matchMedia("(max-aspect-ratio:6/5)").matches ||
      document.body.classList.contains("inspect");
    // Cut away the gantry with the roof overhead. Stacking multiple
    // translucent layers above the ring still masked the intended target.
    for (const part of [machine.rail, machine.cart, machine.cable, machine.hub])
      part.visible = !overhead;
    const blend = T.MathUtils.smoothstep(pitch, 0.82, 1.56);
    target.y = T.MathUtils.lerp(
      1 - 0.47 * Math.max(0, pitch - 0.16),
      1.62,
      blend,
    );
    camera.position
      .setFromSphericalCoords(dist, Math.PI / 2 - pitch, yaw)
      .add(target);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    machine.roof.visible = pitch < 0.34;
    machine.front.visible = pitch < 0.34 && Math.abs(yaw) < 1.19;
  }
  function resize(dpr = Math.min(devicePixelRatio, 1.65)) {
    renderer.setPixelRatio(dpr);
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    frame();
  }
  resize();
  function draw() {
    for (const [t, { plush, shade }] of toys)
      if (!sim.toys.includes(t)) {
        scene.remove(plush, shade);
        toys.delete(t);
      }
    for (const t of sim.toys) {
      if (!toys.has(t)) {
        const plush = models.getObjectByName(t.spec.id)!.clone();
        scene.add(plush);
        const shade = mesh(scene, shadow, shadeMat);
        shade.rotation.x = -Math.PI / 2;
        toys.set(t, { plush, shade });
      }
      const { plush, shade } = toys.get(t)!;
      plush.position.copy(t.body.translation());
      plush.quaternion.copy(t.body.rotation());
      const bed =
        plush.position.z < -0.438
          ? sim.rearHeight
          : plush.position.z < 0.15
            ? 0.118
            : 0;
      shade.position.set(plush.position.x, bed + 0.004, plush.position.z);
      shade.scale.setScalar(Math.max(0.1, 1 - plush.position.y + bed));
    }
    const { rail, hub, cart, cable, arms } = machine;
    rail.position.z = sim.claw.z;
    cart.position.set(sim.claw.x, 0, sim.claw.z);
    hub.position.copy(sim.claw);
    cable.scale.y = 2.24 - sim.claw.y;
    cable.position.copy(sim.claw);
    cable.position.y += cable.scale.y / 2;
    sim.links.forEach(({ a, b }, i) => {
      const { a: part, bolt } = arms[i];
      part.position.copy(a).lerp(b, 0.5);
      part.scale.y = a.distanceTo(b);
      part.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
      bolt.position.copy(a);
    });
    const aiming =
      guide && sim.ready && (pitch > 0.34 || sim.state === "POSITIONING");
    map(aiming && pitch < 1.1, yaw);
    marker.visible = aiming;
    sight.visible = aiming && pitch < 1.1;
    if (aiming) {
      let height =
        sim.claw.z < -0.438
          ? sim.rearHeight + 0.02
          : sim.claw.z < 0.15
            ? 0.138
            : 0.02;
      for (const { body } of sim.toys)
        for (let i = 0; i < body.numColliders(); i++) {
          const col = body.collider(i),
            p = col.translation();
          const d =
            col.radius() ** 2 -
            (p.x - sim.claw.x) ** 2 -
            (p.z - sim.claw.z) ** 2;
          if (d >= 0) height = Math.max(height, p.y + Math.sqrt(d) + 0.018);
        }
      marker.position.set(sim.claw.x, height, sim.claw.z);
      marker.quaternion.copy(camera.quaternion);
      marker.rotateX(Math.PI / 2);
      sight.position.copy(marker.position);
      sight.scale.y = Math.max(0, sim.claw.y - height - 0.06);
      (sight.material as T.LineDashedMaterial).scale = sight.scale.y;
    }
    renderer.render(scene, camera);
  }
  let guide = true;
  return {
    draw,
    resize,
    frame,
    scene,
    renderer,
    camera,
    models,
    setGuide: (b: boolean) => (guide = b),
    rotate: (x: number, y: number, k = 1) =>
      frame(yaw + x, pitch + y, zoom * k),
  };
}
