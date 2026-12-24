import { fileURLToPath } from "node:url";
import { expect, test } from "playwright/test";
import type { PageConfig } from "./helpers/snapshot";
import { capturePageSnapshot } from "./helpers/snapshot";

// 実行時のcwdに依存させないため、このファイルからの相対位置で解決する。
const snapshotStylePath = fileURLToPath(new URL("./snapshot.css", import.meta.url));

const fixturePages: PageConfig[] = [
  { route: "/__test/home", name: "index", hasIslands: true },
  { route: "/__test/posts", name: "posts", hasIslands: true },
  { route: "/__test/404", name: "404", hasIslands: true },
  { route: "/en/__test/home", name: "en-index", hasIslands: true },
  { route: "/en/__test/posts", name: "en-posts", hasIslands: true },
  { route: "/en/__test/404", name: "en-404", hasIslands: true },
];

const themes = ["light", "dark"] as const;

test("スナップショット用CSSでAstro Dev Toolbarを非表示にする", async ({ page }) => {
  await page.setContent("<astro-dev-toolbar>Toolbar</astro-dev-toolbar>");
  await page.addStyleTag({ path: snapshotStylePath });

  await expect(page.locator("astro-dev-toolbar")).toBeHidden();
});

test.describe("固定fixtureページのスナップショット", () => {
  for (const pageConfig of fixturePages) {
    for (const theme of themes) {
      test(`${pageConfig.name} - ${theme}`, async ({ page }) => {
        await capturePageSnapshot(page, {
          config: pageConfig,
          theme,
          snapshotName: `${pageConfig.name}-${theme}`,
        });
      });
    }
  }
});
