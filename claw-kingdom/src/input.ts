import type { createView } from "./view";
export const $ = <T extends HTMLElement = HTMLButtonElement>(id: string) =>
  document.getElementById(id) as T;
type Action = (e: PointerEvent) => void | boolean;
declare global {
  interface Window {
    RoninMobileInput: {
      bindPointers: (
        el: HTMLElement,
        c: { down: Action; move: Action; up: Action; cancel: Action },
      ) => void;
    };
  }
}
export function controls(
  view: Awaited<ReturnType<typeof createView>>,
  drop: () => void,
  pause: () => void,
  learn: (step: number) => void,
) {
  const keys = new Set<string>(),
    points = new Map<number, PointerEvent>();
  let joy: number | undefined,
    x = 0,
    z = 0,
    yaw = 0;
  const stick = $("stick"),
    ball = stick.querySelector("span")!;
  const set = (a: number, b: number) => {
    const len = Math.max(1, Math.hypot(a, b));
    x = a / len;
    z = b / len;
    ball.style.transform = "translate(" + x * 40 + "%," + z * 40 + "%)";
  };
  function drag(e: PointerEvent) {
    if (e.pointerId !== joy) return;
    const r = stick.getBoundingClientRect();
    set(
      ((e.clientX - r.left) / r.width - 0.5) * 2.8,
      ((e.clientY - r.top) / r.height - 0.5) * 2.8,
    );
  }
  function end(e: PointerEvent) {
    if (e.pointerId === joy) {
      joy = undefined;
      set(0, 0);
    }
  }
  const bind = window.RoninMobileInput.bindPointers;
  // Changing focus on mouse-down triggers the shared blur reset while
  // capture is starting. Keep keyboard focus stable during either drag.
  for (const surface of [stick, $("game")])
    surface.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button === 0) e.preventDefault();
    });
  bind(stick, {
    down: (e) => {
      if (joy !== undefined) return false;
      joy = e.pointerId;
      drag(e);
    },
    move: drag,
    up: end,
    cancel: end,
  });
  const camera = ["front", "side", "top"];
  function select(id: string) {
    camera.forEach((k) => $(k).setAttribute("aria-pressed", String(k === id)));
    document.body.classList.toggle("inspect", id !== "front");
    if (id !== "front") learn(2);
  }
  camera.forEach(
    (id, i) =>
      ($(id).onclick = () => {
        yaw = i === 1 ? 1.53 : 0;
        select(id);
        view.frame(yaw, [0.118, 0.16, 1.565][i], i === 2 ? 0.94 : 1);
      }),
  );
  const remove = (e: PointerEvent) => {
    points.delete(e.pointerId);
  };
  bind($("game"), {
    down: (e) => {
      points.set(e.pointerId, e);
    },
    move: (e) => {
      const old = points.get(e.pointerId);
      if (!old) return;
      const other = [...points.values()].find(
        (o) => o.pointerId !== e.pointerId,
      );
      select("");
      if (other) {
        const len = (p: PointerEvent) =>
          Math.max(
            5,
            Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY),
          );
        view.rotate(0, 0, len(e) / len(old));
      } else {
        const dx = (old.clientX - e.clientX) * 0.007;
        yaw = Math.max(-1.57, Math.min(1.57, yaw + dx));
        view.rotate(dx, (e.clientY - old.clientY) * 0.006);
      }
      points.set(e.pointerId, e);
    },
    up: remove,
    cancel: remove,
  });
  $("game").onwheel = (e) => {
    e.preventDefault();
    select("");
    view.rotate(0, 0, Math.exp(-e.deltaY * 0.001));
  };
  $("drop").onclick = drop;
  addEventListener("keydown", (e) => {
    if (
      $("playfield").inert ||
      document.querySelector("dialog")?.open ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey
    )
      return;
    if (e.code === "KeyR") {
      e.preventDefault();
      if (!e.repeat) $("turn").click();
      return;
    }
    if (e.code === "Escape") {
      e.preventDefault();
      pause();
      return;
    }
    if (
      e.code === "Space" &&
      document.activeElement?.matches("button:focus-visible") &&
      !document.activeElement?.closest("nav") &&
      document.activeElement !== stick
    )
      return;
    if (!/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Space)$/.test(e.code)) return;
    e.preventDefault();
    if (e.code === "Space" && !e.repeat) drop();
    else keys.add(e.code);
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  const clear = () => {
    keys.clear();
    points.clear();
    joy = undefined;
    set(0, 0);
  };
  document.addEventListener("ronin:input-reset", clear);
  addEventListener("blur", clear);
  return {
    clear,
    axis() {
      const has = (a: string, b: string) =>
        Number(keys.has("Key" + a) || keys.has("Arrow" + b));
      const u = x + has("D", "Right") - has("A", "Left"),
        v = z + has("S", "Down") - has("W", "Up");
      if (Math.hypot(u, v) < 0.07) return [0, 0];
      learn(1);
      const k = Math.max(1, Math.hypot(u, v)),
        c = Math.cos(yaw),
        s = Math.sin(yaw);
      return [(u * c + v * s) / k, (v * c - u * s) / k];
    },
  };
}
