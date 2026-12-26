import { expect, type Locator, type Page, test } from "playwright/test";

const articlePath = "/posts/__test/article";
const forwardName = "右へ動かす";
const backwardName = "左へ動かす";

test.use({ viewport: { width: 320, height: 700 } });

async function openEnlargedImage(page: Page): Promise<Locator> {
  await page.goto(articlePath);
  await page.getByRole("link", { name: "画像を拡大: テスト画像" }).click();
  return page.getByRole("dialog", { name: "画像を拡大表示" });
}

/** 矢印を、押せなくなるまで押す */
async function pressUntilEnd(arrow: Locator, scroller: Locator) {
  await expect(async () => {
    if ((await arrow.getAttribute("aria-disabled")) !== "true") await arrow.click();
    await expect(arrow).toHaveAttribute("aria-disabled", "true", { timeout: 1_000 });
  }).toPass();
  return scroller.evaluate(({ scrollLeft, clientWidth, scrollWidth }) => ({
    left: scrollLeft,
    right: scrollWidth - clientWidth - scrollLeft,
  }));
}

test("画面に入らない拡大画像を、矢印で端まで動かして戻せる", async ({ page }) => {
  const dialog = await openEnlargedImage(page);
  const image = dialog.getByRole("group", { name: "拡大した画像" });
  const forward = dialog.getByRole("button", { name: forwardName });
  const backward = dialog.getByRole("button", { name: backwardName });

  await expect(backward).toHaveAttribute("aria-disabled", "true");
  expect((await pressUntilEnd(forward, image)).right).toBeLessThanOrEqual(1);
  expect((await pressUntilEnd(backward, image)).left).toBeLessThanOrEqual(1);
});

test("位置の線は、見えている範囲を全体に対する割合で示す", async ({ page }) => {
  const dialog = await openEnlargedImage(page);
  await expect(dialog.getByRole("button", { name: forwardName })).toBeVisible();

  const { line, visible } = await dialog.evaluate((element) => {
    const track = element.querySelector(".scroll-hint__track") as HTMLElement;
    const scroller = element.querySelector(".article-image-dialog-scroll") as HTMLElement;
    const { width } = getComputedStyle(track, "::before");
    return {
      line: Number.parseFloat(width) / track.getBoundingClientRect().width,
      visible: scroller.clientWidth / scroller.scrollWidth,
    };
  });
  expect(line).toBeCloseTo(visible, 2);
});

test("横に長い表の矢印は、下の本文と重ならず、本文を動かさない", async ({ page }) => {
  await page.goto(articlePath);
  const table = page.locator(".article-reading-content .article-table__scroll");
  // 列を増やす代わりに、画面に入らない幅まで広げる
  await table
    .locator("tr")
    .first()
    .evaluate((row: HTMLElement) => {
      for (const cell of row.children) (cell as HTMLElement).style.minWidth = "12rem";
    });

  const forward = page.locator(".article-table").getByRole("button", { name: forwardName });
  await expect(forward).toBeVisible();
  const { hintBottom, nextTop, gap, tableMargin } = await page
    .locator(".article-table")
    .evaluate((frame) => {
      const next = frame.nextElementSibling as HTMLElement;
      const hint = frame.querySelector(".scroll-hint") as HTMLElement;
      const inner = frame.querySelector(".article-table__scroll") as HTMLElement;
      return {
        hintBottom: hint.getBoundingClientRect().bottom,
        nextTop: next.getBoundingClientRect().top,
        gap: next.getBoundingClientRect().top - inner.getBoundingClientRect().bottom,
        tableMargin: Math.max(
          Number.parseFloat(getComputedStyle(frame).marginBottom),
          Number.parseFloat(getComputedStyle(next).marginTop),
        ),
      };
    });
  expect(hintBottom).toBeLessThanOrEqual(nextTop + 0.5);
  expect(gap).toBeCloseTo(tableMargin, 0);

  expect((await pressUntilEnd(forward, table)).right).toBeLessThanOrEqual(1);
});

test("横に長いコードの線は、次の段落よりコードに近く、コピーの通知と重ならない", async ({
  context,
  page,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(articlePath);
  const example = page.locator(".article-code-example").first();
  const copy = example.getByRole("button", { name: "コードをコピー" });
  await expect(copy).toBeVisible();
  // 線の有無を決めた後に、書体が届いて行が伸びる場合を再現する
  await example.locator("code").evaluate((code) => code.append("x".repeat(80)));
  const forward = example.getByRole("button", { name: forwardName });
  await expect(forward).toBeVisible();

  const { above, below } = await example.evaluate((element) => {
    const line = element.querySelector(".scroll-hint__track")?.getBoundingClientRect() as DOMRect;
    const code = element.querySelector("pre")?.getBoundingClientRect() as DOMRect;
    const next = element.nextElementSibling?.getBoundingClientRect() as DOMRect;
    return { above: line.top - code.bottom, below: next.top - line.bottom };
  });
  expect(above).toBeGreaterThan(0);
  expect(below).toBeGreaterThan(above);

  await copy.click();
  const status = example.locator("[data-copy-status]");
  await expect(status).not.toBeEmpty();
  const overlap = await example.evaluate((element) => {
    const hint = element.querySelector(".scroll-hint")?.getBoundingClientRect() as DOMRect;
    const message = element.querySelector("[data-copy-status]")?.getBoundingClientRect() as DOMRect;
    return hint.bottom - message.top;
  });
  expect(overlap).toBeLessThanOrEqual(0.5);

  expect((await pressUntilEnd(forward, example.locator("pre"))).right).toBeLessThanOrEqual(1);
});

test("すべて見えている表と拡大画像には、矢印を付けない", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const dialog = await openEnlargedImage(page);

  await expect(dialog.locator("img")).toHaveJSProperty("naturalWidth", 500);
  const hints = page.locator(":is(.article-table, .article-image-dialog) .scroll-hint");
  await expect(hints).toHaveCount(2);
  for (const hint of await hints.all()) await expect(hint).toBeHidden();
});
