import { defineConfig, devices } from "playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  testIgnore: ["**/design-system.spec.ts"],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  snapshotPathTemplate:
    "{testDir}/{testFileDir}/{testFileName}-snapshots/{projectName}/{arg}-{platform}{ext}",
  expect: {
    toHaveScreenshot: {
      // 既定値の0.2では、背景を紙色から白へ変えるような画面全体の淡い色の変化を見逃す。
      // 色差は紙色と白で約0.02、ダークの紙色と黒で約0.013なので、それより小さくする。
      threshold: 0.01,
      maxDiffPixelRatio: 0.005,
      animations: "disabled",
      stylePath: "./tests/e2e/snapshot.css",
    },
  },
  use: {
    baseURL: "http://localhost:4321",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "Mobile Chrome",
      use: { ...devices["Pixel 5"] },
    },
  ],
  webServer: {
    command: "pnpm build:test && pnpm preview --host localhost --port 4321",
    url: "http://localhost:4321/__test/home",
    timeout: 180_000,
    reuseExistingServer: false,
  },
});
