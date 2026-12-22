import { readFileSync } from "node:fs";
import { defineConfig } from "vitest/config";
export default defineConfig({
  plugins: [
    {
      name: "ronin-input",
      apply: "serve",
      transformIndexHtml(html, ctx) {
        if (ctx.path.endsWith("play.html"))
          return html.replace(
            "</head>",
            '<script id="ronin-touch-config" type="application/json">' +
              JSON.stringify(
                JSON.parse(
                  readFileSync("../tools/mobile-touch-targets.json", "utf8"),
                )["claw-kingdom/index.html"],
              ) +
              "</script><script>" +
              readFileSync("../shared/ronin-mobile-input.js", "utf8") +
              "</script></head>",
          );
      },
    },
  ],
  base: "/offline-games/claw-kingdom/",
  publicDir: false,
  build: { outDir: "build", rollupOptions: { input: "play.html" } },
  test: { include: ["tests/**/*.test.ts"] },
});
