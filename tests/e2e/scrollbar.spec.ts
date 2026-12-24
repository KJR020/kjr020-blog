import { test as base, expect, type Locator, type Page } from "playwright/test";
import { measureContrast, measureDifference, readPixels } from "./helpers/pixels";

/** スクロールバーが幅を取る環境（マウスをつないだMacやWindowsなど）で開く。Playwrightは、既定でスクロールバーを隠す */
const test = base.extend({
  page: async ({ baseURL, playwright }, use) => {
    const browser = await playwright.chromium.launch({ ignoreDefaultArgs: ["--hide-scrollbars"] });
    await use(await browser.newPage({ baseURL, viewport: { width: 1280, height: 720 } }));
    await browser.close();
  },
});

test.skip(({ isMobile }) => isMobile, "スマートフォンのスクロールバーは幅を取らない");

const longTocPath = "/posts/__test/long-toc";

/** ページのスクロールバーが占める、画面の右端の色 */
async function readPageScrollbar(page: Page) {
  const { left, width, height } = await page.evaluate(() => ({
    left: document.documentElement.clientWidth,
    width: window.innerWidth - document.documentElement.clientWidth,
    height: window.innerHeight,
  }));
  expect(width).toBeGreaterThan(0);
  return readPixels(page, { x: left, y: 0, width, height });
}

for (const colorScheme of ["light", "dark"] as const) {
  test(`${colorScheme}で、ページのスクロールバーのつまみは、溝と3:1以上のコントラストを持つ`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto(longTocPath);

    const rows = await readPageScrollbar(page);
    const middle = Math.floor(rows[0].length / 2);
    const thumb = rows[20][middle];
    const track = rows[rows.length - 20][middle];

    expect(measureContrast(thumb, track)).toBeGreaterThanOrEqual(3);
  });
}

test("スクロールしないページの右端に、空の溝を見せない", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1600 });
  await page.goto("/__test/404");
  await expect(page.locator("footer")).toBeVisible();

  // Linuxのブラウザは、スクロールしないページでも上下の端に矢印を描く。標準のCSSでは消せないため、矢印のある端を除く
  const track = (await readPageScrollbar(page)).slice(20, -20).flat();

  expect(new Set(track.map(String))).toEqual(new Set(["255,255,255"]));
});

test("目次が画面の高さに収まらない記事でも、目次にスクロールバーを出さない", async ({ page }) => {
  await page.goto(longTocPath);

  const { hiddenHeight, scrollbarWidth } = await page
    .locator("[data-toc-scroll-container]")
    .evaluate((toc: HTMLElement) => ({
      hiddenHeight: toc.scrollHeight - toc.clientHeight,
      scrollbarWidth: toc.offsetWidth - toc.clientWidth,
    }));

  expect(hiddenHeight).toBeGreaterThan(0);
  expect(scrollbarWidth).toBe(0);
});

/** 目次の左の縦線の、下端での濃さ。ぼかしていない上端の線を1とする */
async function measureLineStrengthAtBottom(page: Page, toc: Locator): Promise<number> {
  const { x, top, bottom } = await toc.evaluate((element) => {
    const list = element.querySelector("ul");
    if (!list) throw new Error("目次に項目がありません");
    const { top, bottom } = element.getBoundingClientRect();
    return { x: list.getBoundingClientRect().left, top, bottom };
  });
  const measureStrength = async (y: number) => {
    const [row] = await readPixels(page, { x: Math.floor(x) - 4, y, width: 8, height: 1 });
    return Math.max(...row.map((color) => measureDifference(color, row[0])));
  };
  return (await measureStrength(Math.floor(bottom) - 4)) / (await measureStrength(top + 4));
}

test("目次の下端は、続きがあるあいだだけぼかす", async ({ page }) => {
  await page.goto(longTocPath);
  const toc = page.locator("[data-toc-scroll-container]");
  await expect(toc.locator('[aria-current="location"]')).toBeVisible();
  // ページの先頭では目次の下端が画面の外にあるため、目次が画面内に追従する位置まで進める
  await page.evaluate(() => window.scrollTo({ top: 800 }));
  await expect(toc.locator('[aria-current="location"]')).not.toHaveText("1番目の節");

  await expect.poll(() => measureLineStrengthAtBottom(page, toc)).toBeLessThan(0.3);
  await toc.evaluate((element) => element.scrollTo({ top: element.scrollHeight }));

  await expect.poll(() => measureLineStrengthAtBottom(page, toc)).toBeGreaterThan(0.9);
});

test("本文を読み進めても、目次の現在位置は下端のぼかしに重ならない", async ({ page }) => {
  await page.goto(longTocPath);
  const toc = page.locator("[data-toc-scroll-container]");
  const current = toc.locator('[aria-current="location"]');
  await expect(current).toBeVisible();

  await page
    .getByRole("heading", { name: "20番目の節" })
    .evaluate((heading) => window.scrollBy({ top: heading.getBoundingClientRect().top - 100 }));

  await expect(current).toHaveText("20番目の節");
  await expect
    .poll(async () => {
      const [tocBox, currentBox] = await Promise.all([toc.boundingBox(), current.boundingBox()]);
      if (!tocBox || !currentBox) throw new Error("目次が表示されていません");
      return tocBox.y + tocBox.height - (currentBox.y + currentBox.height);
    })
    .toBeGreaterThanOrEqual(48);
});
