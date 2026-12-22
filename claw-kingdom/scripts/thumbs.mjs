import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const page = await b.newPage({ viewport: { width: 800, height: 650 } });
page.on("pageerror", console.log);
await page.goto(
  "http://localhost:5173/offline-games/claw-kingdom/play.html?lab",
);
await page.waitForFunction(() => window.thumb !== undefined);
for (const id of await page.evaluate(() =>
  window.sim.toys.map((t) => t.spec.id),
)) {
  const data = await page.evaluate((id) => window.thumb(id), id);
  writeFileSync(
    "art/" + id + ".webp",
    Buffer.from(data.split(",")[1], "base64"),
  );
}
await page.locator("input").check();
await page.screenshot({ path: "captures/lab.png" });
await b.close();
