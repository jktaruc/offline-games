import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  timeout: 110000,
  workers: 1,
  use: {
    actionTimeout: 10000,
    baseURL: "http://127.0.0.1:4173/offline-games/claw-kingdom/",
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  },
  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",
        launchOptions: {
          executablePath:
            process.env.CHROMIUM ||
            (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
          args: [
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
          ],
        },
      },
    },
    ...(process.env.WEBKIT
      ? [
          {
            name: "webkit",
            use: {
              browserName: "webkit" as const,
              launchOptions: {
                executablePath:
                  process.env.WEBKIT === "1" ? undefined : process.env.WEBKIT,
              },
            },
          },
        ]
      : []),
  ],
  webServer: {
    command: "node scripts/serve.mjs",
    url: "http://127.0.0.1:4173/offline-games/claw-kingdom/",
  },
});
