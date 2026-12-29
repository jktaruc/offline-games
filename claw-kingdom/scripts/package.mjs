import {
  readdirSync,
  readFileSync,
  writeFileSync,
  cpSync,
  existsSync,
  unlinkSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
const read = (f) => readFileSync(f, "utf8");
const assets = readdirSync("build/assets");
if (existsSync("assets")) {
  for (const f of readdirSync("assets"))
    if (
      !assets.includes(f) &&
      /-[\w-]{8}\.(js|css|woff2?|webp|png|webmanifest)$/.test(f)
    )
      unlinkSync("assets/" + f);
}
cpSync("build/assets", "assets", { recursive: true });
writeFileSync("index.html", read("build/play.html"));
const sync = () =>
  execFileSync(
    "python",
    ["../tools/sync-mobile-touch.py", "--only", "claw-kingdom"],
    { stdio: "inherit" },
  );
sync();
const files = [
  "index.html",
  "manifest.webmanifest",
  ...assets.map((f) => "assets/" + f),
  ...readdirSync("art")
    .filter((f) => f !== "arcade.webp")
    .map((f) => "art/" + f),
];
const hash = createHash("sha256");
let bytes = 0;
for (const f of files) {
  const b = readFileSync(f);
  bytes += b.length;
  hash.update(b);
}
const template = read("scripts/worker.js");
const version = hash.update(template).digest("hex").slice(0, 14);
writeFileSync(
  "sw.js",
  template
    .replace("REVISION", version)
    .replace("ASSET_LIST", JSON.stringify(files)),
);
console.log(
  files.length,
  "offline resources,",
  bytes,
  "bytes, release",
  version,
);
