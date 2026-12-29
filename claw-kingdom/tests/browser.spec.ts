import { test, expect, type Page } from "@playwright/test";
async function start(page: Page) {
  const warnings: string[] = [];
  page.on("console", (m) => {
    if (
      m.text().includes("deprecated parameters for the initialization function")
    )
      warnings.push(m.text());
  });
  page.on("pageerror", (e) => console.error(e));
  await page.goto("./");
  await expect(page.locator("#loader")).toBeHidden({ timeout: 23000 });
  await expect(page.locator("#status")).toHaveText(/Ready|Free Play/);
  expect(warnings).toEqual([]);
}
test("viewports and camera controls", async ({ page }, info) => {
  const failures: string[] = [];
  page.on("response", (r) => {
    if (r.status() >= 400) failures.push(r.url());
  });
  await start(page);
  for (const [width, height] of [
    [375, 667],
    [390, 844],
    [430, 932],
    [844, 390],
    [768, 1024],
    [1280, 720],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(300);
    for (const id of [
      "drop",
      "stick",
      "settings",
      "front",
      "side",
      "top",
      "turn",
    ]) {
      const el = page.locator("#" + id);
      await expect(el).toBeInViewport({ ratio: 0.98 });
      expect(
        await el.evaluate((e) => {
          const b = e.getBoundingClientRect();
          return e.contains(
            document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2),
          );
        }),
      ).toBeTruthy();
    }
    await page.screenshot({
      path: "captures/" + info.project.name + width + ".png",
    });
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  for (const id of ["side", "top", "front"]) {
    await page.locator("#" + id).tap();
    await expect(page.locator("#" + id)).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.waitForTimeout(300);
    await page.screenshot({
      path: "captures/" + info.project.name + id + ".png",
    });
  }
  expect(failures).toEqual([]);
});
test("keyboard and joystick, pause, cancel, collect, persist and replay offline", async ({
  page,
  context,
}, info) => {
  // Pin only the layout seed in this collection regression. The grab
  // still requires ordinary inputs, contacts, transport and chute entry.
  await page.addInitScript(() => {
    const random = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = (array) => {
      if (array instanceof Uint32Array && array.length === 1) {
        array[0] = 1024;
        return array;
      }
      return random(array);
    };
  });
  await start(page);
  await page.keyboard.down("s");
  await expect(page.locator("#status")).toHaveText("Aim");
  await page.waitForTimeout(1450);
  await page.keyboard.up("s");
  await page.locator("#top").tap();
  await expect(page.locator("#lesson")).toContainText("Drop");
  await page.locator("#front").tap();
  await page.locator("#game").focus();
  await page.evaluate(() => {
    const timings: number[] = [];
    Object.assign(window, { timings });
    const frame = (t: number) => {
      timings.push(t);
      if (timings.length < 1800) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  await page.keyboard.press("Space");
  await expect(page.locator("#drop")).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(page.getByText("Paused")).toBeVisible();
  await expect(page.locator("#refill")).toBeDisabled();
  await page.locator("#resume").tap();
  await expect(page.locator("#status")).toHaveText(/Lift|Carry/, {
    timeout: 25000,
  });
  await page.waitForTimeout(500);
  await page.screenshot({
    path: "captures/" + info.project.name + "-lift.png",
  });
  await expect(page.locator("#status")).toHaveText("Release", {
    timeout: 25000,
  });
  await page.screenshot({
    path: "captures/" + info.project.name + "-release.png",
  });
  await expect(page.locator("#status")).toHaveText("Ready", { timeout: 25000 });
  const times = await page.evaluate(
    () => (window as unknown as { timings: number[] }).timings,
  );
  console.log(
    "Animation callbacks/s including pause",
    (1000 * (times.length - 1)) / (times.at(-1)! - times[0]),
  );
  await expect(page.locator("#book")).toContainText("1/10");
  await expect(page.locator("#tokens span")).toHaveText("11");
  await page.locator("#book").tap();
  await expect(page.locator("#shelf").getByText(/Maple Bear/)).toBeVisible();
  await page.screenshot({
    path: "captures/" + info.project.name + "-book.png",
  });
  await page.locator("#quit").tap();
  await page.locator("#tokens").tap();
  await page.locator("#free").tap();
  await expect(page.locator("#status")).toHaveText("Free Play");
  await page.waitForTimeout(300);
  expect(
    await page.evaluate(
      async () => new URL((await navigator.serviceWorker.ready).scope).pathname,
    ),
  ).toBe("/offline-games/claw-kingdom/");
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator("#loader")).toBeHidden({ timeout: 20000 });
  await expect(page.locator("#book")).toContainText("1/10");
  await expect(page.locator("#tokens span")).toHaveText("∞");
  await page.locator("#pause").tap();
  await page.locator("#refill").tap();
  await page.locator("#shuffle").tap();
  await expect(page.locator("#notice")).toContainText("17 plush");
  await expect(page.locator("#book")).toContainText("1/10");
  await expect(page.locator("#tokens span")).toHaveText("∞");
  await page.locator("#drop").tap();
  await page.reload();
  await expect(page.locator("#loader")).toBeHidden({ timeout: 15000 });
  await expect(page.locator("#book")).toContainText("1/10");
});
test("multitouch, rotation, reset and iframe controls", async ({
  page,
  context,
  browserName,
}) => {
  await start(page);
  if (browserName === "chromium") {
    const c = await context.newCDPSession(page);
    const stick = page.locator("#stick"),
      b = (await stick.boundingBox())!;
    const touch = (
      type: "touchStart" | "touchMove" | "touchCancel",
      touchPoints: { x: number; y: number; id: number }[],
    ) => c.send("Input.dispatchTouchEvent", { type, touchPoints });
    const first = { id: 1, x: b.x + b.width * 0.85, y: b.y + b.height / 2 };
    await touch("touchStart", [first]);
    await touch("touchStart", [
      first,
      { x: 151, y: 390, id: 2 },
      { x: 243, y: 390, id: 3 },
    ]);
    await touch("touchMove", [
      first,
      { x: 130, y: 390, id: 2 },
      { x: 272, y: 390, id: 3 },
    ]);
    await expect(page.locator("#status")).toHaveText("Aim");
    await expect(page.locator("body")).toHaveClass(/inspect/);
    await touch("touchCancel", []);
    await expect(stick.locator("span")).toHaveCSS(
      "transform",
      "matrix(1, 0, 0, 1, 0, 0)",
    );
  }
  await page.setViewportSize({ width: 844, height: 390 });
  await page.locator("#settings").tap();
  await page.getByLabel("Sensitivity").fill("1.2");
  await page.locator("#how").tap();
  await page.locator("#go").tap();
  await page.locator("#drop").tap();
  await page.locator("#drop").dispatchEvent("click");
  await page.reload();
  await expect(page.locator("#tokens span")).toHaveText("12");
  await page.goto("/embed.html");
  const frame = page.frameLocator("iframe");
  await expect(frame.locator("#status")).toHaveText("Ready", {
    timeout: 20000,
  });
  await frame.locator("#side").click();
  await expect(frame.locator("#side")).toHaveAttribute("aria-pressed", "true");
});
test("waiting update reloads once and preserves the selected mode", async ({
  page,
  request,
}) => {
  await start(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.locator("#tokens").tap();
  await page.locator("#free").tap();
  await request.post("/next");
  await page.evaluate(async () => {
    await (await navigator.serviceWorker.ready).update();
  });
  await expect(page.locator("#update")).toBeVisible({ timeout: 15000 });
  await Promise.all([
    page.waitForEvent("load"),
    page.locator("#update").click(),
  ]);
  await expect(page.locator("#status")).toHaveText("Free Play", {
    timeout: 15000,
  });
  await expect(page.locator("#update")).toBeHidden();
});

test("WebGL failure replaces all controls with a retry, then a fresh page can play", async ({
  page,
}, info) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("webgl-retry")) return;
    sessionStorage.setItem("webgl-retry", "true");
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      kind: string,
      ...args: unknown[]
    ) {
      if (kind === "webgl2") return null;
      return Reflect.apply(original, this, [kind, ...args]);
    } as typeof original;
  });
  await page.goto("./");
  await expect(page.locator("#status")).toBeHidden();
  await expect(page.getByRole("alert")).toContainText("WebGL 2");
  await expect(
    page.locator("#deck, header, nav, footer").filter({ visible: true }),
  ).toHaveCount(0);
  await expect(page.locator("#status")).toBeEmpty();
  await page.keyboard.press("Space");
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).toBeHidden();
  await page.screenshot({
    path: "captures/" + info.project.name + "-no-webgl.png",
  });
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.locator("#status")).toHaveText("Ready", { timeout: 20000 });
  await expect(page.locator("#drop")).toBeEnabled();
  await expect(page.locator("#tokens span")).toHaveText("12");
});

test("pending and failed model loading never expose gameplay", async ({
  page,
}) => {
  let failRequest!: () => void;
  const hold = new Promise<void>((resolve) => {
    failRequest = resolve;
  });
  await page.route("**/art/plush.glb", async (route) => {
    await hold;
    await route.abort();
  });
  const pending = page.waitForRequest("**/art/plush.glb");
  await page.goto("./", { waitUntil: "domcontentloaded" });
  await pending;
  await expect(page.locator("#loader")).toBeVisible();
  await expect(page.locator("#status")).toBeEmpty();
  await expect(page.locator("#drop")).toBeHidden();
  await expect(page.locator("#drop")).toBeDisabled();
  failRequest();
  await expect(page.getByRole("alert")).toContainText("Couldn’t load the game");
  await expect(page.getByRole("alert")).not.toContainText("WebGL");
  await expect(page.getByRole("button")).toHaveCount(1);
  await expect(page.locator("#loader")).toBeHidden();
});

test("loss of graphics during a drop stops controls and leaves an unresolved token intact", async ({
  page,
}) => {
  await start(page);
  await page.locator("#drop").tap();
  await expect(page.locator("#drop")).toBeDisabled();
  await page
    .locator("#game")
    .dispatchEvent("webglcontextlost", { cancelable: true });
  await expect(page.getByRole("alert")).toContainText("Graphics interrupted");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button")).toHaveCount(1);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.locator("#status")).toHaveText("Ready", { timeout: 20000 });
  await expect(page.locator("#tokens span")).toHaveText("12");
});
test("first drag survives camera focus and pointer mute leaves Space available", async ({
  page,
}) => {
  await start(page);
  await page.locator("#front").click();
  await page.mouse.move(210, 340);
  await page.mouse.down();
  await page.mouse.move(130, 380, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator("#front")).toHaveAttribute("aria-pressed", "false");
  await page.locator("#side").click();
  const b = (await page.locator("#stick").boundingBox())!;
  await page.mouse.move(b.x + b.width * 0.85, b.y + b.height * 0.5);
  await page.mouse.down();
  await expect(page.locator("#status")).toHaveText("Aim");
  await page.mouse.up();
  await page.locator("#sound").click();
  await page.keyboard.press("Space");
  await expect(page.locator("#drop")).toBeDisabled();
  await expect(page.locator("#sound")).toHaveAttribute(
    "aria-label",
    "Enable sound",
  );
});
test("an older tab cannot overwrite a newer prize record by closing settings", async ({
  page,
}) => {
  await start(page);
  await page.locator("#settings").click();
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const req = indexedDB.open("ronin.claw-kingdom");
      req.onsuccess = () => resolve(req.result);
    });
    const tx = db.transaction("profile", "readwrite");
    for (const key of ["career", "backup"])
      tx.objectStore("profile").put(
        {
          version: 2,
          attempts: 5,
          tokens: 7,
          practice: false,
          counts: { fox: 2, panda: 1 },
        },
        key,
      );
    await new Promise((resolve) => (tx.oncomplete = resolve));
    db.close();
  });
  await page.locator("#quit").click();
  await expect(page.locator("#notice")).toContainText("Could not save");
  await page.reload();
  await expect(page.locator("#tokens span")).toHaveText("7", {
    timeout: 20000,
  });
  await page.locator("#book").click();
  await expect(page.locator("#shelf")).toContainText("Yuzu Fox ×2");
});

test("wrist, optional depth map and quick empty return", async ({ page }) => {
  await start(page);
  const map = page.locator("#scope"),
    turn = page.locator("#turn");
  await expect(map).toBeHidden();
  await page.keyboard.press("r");
  await expect(map).toBeVisible();
  await expect(turn).toBeEnabled();
  await page.locator("#top").tap();
  await expect(map).toBeHidden();
  await page.locator("#side").tap();
  await expect(map).toBeVisible();
  for (const [width, height] of [
    [375, 667],
    [667, 375],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(map).toBeInViewport();
    expect(
      await map.evaluate((el) => {
        const a = el.getBoundingClientRect();
        return [
          ...document.querySelectorAll("header button,nav button,#deck button"),
        ].every((b) => {
          const r = b.getBoundingClientRect();
          return (
            r.right <= a.left ||
            r.left >= a.right ||
            r.bottom <= a.top ||
            r.top >= a.bottom
          );
        });
      }),
    ).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("#settings").tap();
  await page.getByLabel("Aim ring and map").uncheck();
  await page.locator("#quit").tap();
  await expect(map).toBeHidden();
  await page.locator("#front").tap();
  await turn.tap();
  await page.locator("#drop").tap();
  await expect(turn).toBeDisabled();
  await expect(page.locator("#lesson")).toContainText("nudge");
  await page.keyboard.press("r");
  await expect(turn).toBeEnabled({ timeout: 25000 });
  await expect(page.locator("#tokens span")).toHaveText("11");
  await expect(page.locator("#book")).toContainText("0/10");
});

test("free refill replaces the pile only after confirmation", async ({
  page,
}) => {
  await start(page);
  const refill = async () => {
    await page.locator("#pause").tap();
    await page.locator("#refill").tap();
    await expect(page.getByRole("heading")).toContainText(
      "Refill the machine?",
    );
  };
  await refill();
  await page.locator("#keep").tap();
  await expect(page.locator("dialog")).not.toBeVisible();
  await expect(page.locator("#notice")).toBeHidden();
  for (let i = 0; i < 3; i++) {
    await refill();
    await page.locator("#shuffle").tap();
    await expect(page.locator("#notice")).toContainText("Fresh pile");
    await expect(page.locator("#tokens span")).toHaveText("12");
    await expect(page.locator("#book")).toContainText("0/10");
    await expect(page.locator("#status")).toHaveText("Ready");
  }
  await page.locator("#turn").tap();
  await expect(page.locator("#turn")).toBeEnabled();
  await page.locator("#drop").tap();
  await expect(page.locator("#drop")).toBeEnabled({ timeout: 30000 });
  await expect(page.locator("#tokens span")).toHaveText("11");
});
