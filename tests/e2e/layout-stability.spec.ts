import { type Browser, expect, type Locator, type Page, test } from "playwright/test";

// 読み込みの途中と、ページを移ったときに、内容の位置が動かないことを確かめる。
// 動いた量は時間で変わるため、前後の位置を比べる。

const articlePath = "/posts/__test/article";

type Position = { name: string; box: number[] };

/** 表示されている要素の、ページ内での位置と大きさ */
function positionsOf(elements: Locator): Promise<Position[]> {
  return elements.evaluateAll((nodes) =>
    nodes.flatMap((node) => {
      const { x, y, width, height } = node.getBoundingClientRect();
      if (width === 0 || height === 0) return [];
      // 図は、操作部が付くと中の文字が増えるので、説明の文字で見分ける
      const label = node.querySelector(":scope > figcaption") ?? node;
      const text = label.textContent?.replace(/\s+/g, " ").trim().slice(0, 16);
      const name = `${node.tagName.toLowerCase()} ${text}`;
      return [{ name, box: [x, y + window.scrollY, width, height] }];
    }),
  );
}

function expectNotMoved(before: Position[], after: Position[]): void {
  expect(after.map(({ name }) => name)).toEqual(before.map(({ name }) => name));

  const moved = after.flatMap(({ name, box }, index) => {
    const from = before[index]?.box ?? [];
    // 行の高さの端数が積み重なった1px未満の差は、目に見えないため数えない
    const isMoved = box.some((value, side) => Math.abs(value - (from[side] ?? 0)) >= 1);
    return isMoved ? [`${name}: ${from.map(Math.round)} → ${box.map(Math.round)}`] : [];
  });
  expect(moved).toEqual([]);
}

function contentsOf(page: Page): Locator {
  return page.locator("header a, main :is(h1, h2, h3, h4, p, li, pre, figure, table), footer");
}

/** HTML・CSS・書体だけが届き、スクリプトと画像がまだ届いていない状態で開く */
async function openBeforeScriptsAndImages(browser: Browser, path: string): Promise<Page> {
  const page = await browser.newPage();
  // 失敗させると代替テキストで描かれるため、応答せずに読み込み中のままにする
  await page.route("**/*", (route) =>
    ["image", "script"].includes(route.request().resourceType()) ? undefined : route.continue(),
  );
  await page.goto(path, { waitUntil: "commit" });
  await page.waitForFunction(() => document.readyState !== "loading");
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function openCompletely(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await expect(page.locator("astro-island[ssr]")).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
}

for (const path of [
  articlePath,
  "/posts/__test/audio",
  "/en/posts/__test/article",
  "/design-system/foundations",
  "/design-system/patterns",
]) {
  test(`${path} は、スクリプトと画像が届いても内容の位置が変わらない`, async ({
    browser,
    page,
  }) => {
    const loadingPage = await openBeforeScriptsAndImages(browser, path);
    const loadingPositions = await positionsOf(contentsOf(loadingPage));
    await loadingPage.close();

    await openCompletely(page, path);

    expectNotMoved(loadingPositions, await positionsOf(contentsOf(page)));
  });
}

for (const path of ["/", "/design-system/foundations"]) {
  test(`${path} は、Headerを読み終えるまで最初の描画を待たせる`, async ({ page }) => {
    await page.goto(path);

    const target = await page
      .locator('head link[rel="expect"][blocking="render"]')
      .getAttribute("href");

    // 対象が無いと、HTMLを最後まで読み終えるまで描画が止まる
    const afterHeader = page.locator(`.site-header ~ ${target}, .site-header ~ * ${target}`);
    await expect(afterHeader).toBeAttached();
  });
}

test("テーマ切り替えのHTMLが後から届いても、Headerのほかの操作の位置が変わらない", async ({
  page,
}) => {
  await page.goto(articlePath);
  const header = page.locator(".site-header");
  const others = header.locator("nav a, .site-search, button[aria-expanded]");
  const themeToggle = header.locator("astro-island").last();
  await expect(themeToggle.getByRole("button")).toBeVisible();
  const arrived = await positionsOf(others);

  await themeToggle.evaluate((element) => element.remove());

  expectNotMoved(arrived, await positionsOf(others));
});

for (const path of ["/", "/posts", "/design-system"]) {
  test(`${path} を開いても、Headerの項目は現在地がないページと同じ位置に並ぶ`, async ({ page }) => {
    const items = page.locator(".site-header").locator("a, button");
    await openCompletely(page, "/privacy");
    const withoutCurrentPage = await positionsOf(items);

    await openCompletely(page, path);

    expect(await positionsOf(items)).toEqual(withoutCurrentPage);
  });
}

test("スクロールバーが幅を取る環境で、スクロールしないページへ移ってもHeaderの項目が動かない", async ({
  baseURL,
  isMobile,
  playwright,
}) => {
  test.skip(isMobile, "スマートフォンのスクロールバーは幅を取らない");
  // Playwrightは、既定でスクロールバーを隠す
  const browser = await playwright.chromium.launch({ ignoreDefaultArgs: ["--hide-scrollbars"] });
  const page = await browser.newPage({ baseURL, viewport: { width: 1280, height: 1600 } });
  const items = page.locator(".site-header").locator("a, button");
  const canScroll = () =>
    page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight);

  await openCompletely(page, articlePath);
  expect(await canScroll()).toBe(true);
  const onLongPage = await positionsOf(items);
  await openCompletely(page, "/tags/SSH");
  expect(await canScroll()).toBe(false);
  const onShortPage = await positionsOf(items);
  await browser.close();

  expect(onShortPage).toEqual(onLongPage);
});

test("Footerは、最後の要素が届くまで表示しない", async ({ page }) => {
  await page.goto(articlePath);
  const footer = page.locator(".site-footer");
  await expect(footer).toBeVisible();

  await footer.locator("[data-kuri]").evaluate((kuri) => kuri.parentElement?.remove());

  await expect(footer).toBeHidden();
});

test("くりを立たせない404でも、読み込みが終わればFooterを表示する", async ({ page }) => {
  await page.goto("/__test/404");

  await expect(page.locator(".site-footer")).toBeVisible();
});

test("リンクカードは、画像のHTMLが届く前から画像の列の幅を空けておく", async ({ page }) => {
  await page.goto("/design-system/patterns");
  const card = page.locator(".link-card-specimens .rlc-container").first();
  const textWidth = async () => (await card.locator(".rlc-info").boundingBox())?.width;

  await card.locator(".rlc-image").evaluate((image) => image.remove());
  const onlyFrameArrived = await textWidth();
  await card.locator(".rlc-image-container").evaluate((frame) => frame.remove());
  const nothingArrived = await textWidth();

  expect(onlyFrameArrived).toBe(nothingArrived);
});

test("メモの一覧が届いても、後ろの内容は1件分の高さより大きく動かない", async ({ page }) => {
  let respond = () => {};
  const requested = new Promise<void>((resolve) => {
    void page.route("**/api/pages/**", (route) => {
      respond = () =>
        void route.fulfill({
          json: Array.from({ length: 5 }, (_, index) => ({
            id: `note-${index}`,
            title: `メモ${index}`,
            imageUrl: null,
            description: "説明が2行に折り返す長さのメモ。".repeat(8),
            updatedAt: "2026-01-15T00:00:00.000Z",
            url: `https://example.com/${index}`,
          })),
        });
      resolve();
    });
  });
  await page.goto("/");
  await requested;
  const more = page.locator("#scrapbox .home-aside__more");
  const loadingTop = (await more.boundingBox())?.y ?? 0;

  respond();

  const notes = page.locator("#scrapbox li");
  await expect(notes).toHaveCount(5);
  const loadedTop = (await more.boundingBox())?.y ?? 0;
  const noteHeight = (await notes.first().boundingBox())?.height ?? 0;
  expect(Math.abs(loadedTop - loadingTop)).toBeLessThan(noteHeight);
});
