import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
const base = "/offline-games/claw-kingdom/";
const mime = {
  ".css": "text/css",
  ".html": "text/html",
  ".webmanifest": "application/manifest+json",
  ".js": "text/javascript",
  ".webp": "image/webp",
  ".png": "image/png",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".glb": "model/gltf-binary",
};
let revision = 0;
createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost").pathname;
  if (url === "/next" && req.method === "POST") {
    revision++;
    res.writeHead(204).end();
    return;
  }
  if (url === "/embed.html") {
    res
      .writeHead(200, { "Content-Type": "text/html" })
      .end('<iframe width="390" height="844" src="' + base + '"></iframe>');
    return;
  }
  const file = url.slice(base.length) || "index.html";
  if (
    !url.startsWith(base) ||
    !/^((art|assets)\/[\w.-]+|index.html|sw.js|manifest.webmanifest)$/.test(
      file,
    )
  ) {
    res.writeHead(404).end();
    return;
  }
  try {
    const body =
      file === "sw.js"
        ? (await readFile(file, "utf8")).replace(
            "claw-kingdom-",
            "claw-kingdom-test" + revision + "-",
          )
        : await readFile(file);
    res.writeHead(200, {
      "Content-Type": mime[extname(file)],
      "Cache-Control": "no-cache",
    });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(4173, "127.0.0.1");
