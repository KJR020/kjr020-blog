import { expect, type Locator, type Page, test } from "playwright/test";
import { measureDifference, readPixels } from "./helpers/pixels";

/** 要素の内容領域の左右の端 */
async function getContentEdges(locator: Locator) {
  return locator.evaluate((element) => {
    const { left, right } = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      left: left + Number.parseFloat(style.paddingLeft),
      right: right - Number.parseFloat(style.paddingRight),
    };
  });
}

for (const width of [768, 1024, 1440]) {
  test(`幅${width}pxの画面で、タグ別一覧は記事一覧と同じ列に並ぶ`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/__test/posts");
    const posts = await getContentEdges(page.locator(".year__posts").first());
    await page.goto("/__test/tags/アーキテクチャ");
    const tagPosts = await getContentEdges(page.locator(".tag-posts"));

    expect(tagPosts.left).toBeCloseTo(posts.left, 0);
    expect(tagPosts.right).toBeCloseTo(posts.right, 0);
  });
}

for (const width of [375, 1024, 1440]) {
  test(`幅${width}pxの画面で、確認用カタログの左右の端はHeaderと揃う`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/design-system/components");
    const header = await getContentEdges(page.locator("header .shell").first());
    const catalog = await getContentEdges(
      page.locator("main .shell", { has: page.locator(".book") }),
    );

    expect(catalog.left).toBeCloseTo(header.left, 0);
    expect(catalog.right).toBeCloseTo(header.right, 0);
  });
}

/** 題名の先頭の字が見え始める位置。枠の左端ではなく、描かれた字の左端を測る */
async function findFirstLetterLeft(page: Page, title: Locator): Promise<number> {
  const { left, top, height } = await title.evaluate((element) => {
    const textNodes = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, (node) =>
      node.nodeValue?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP,
    );
    const textNode = textNodes.nextNode() as Text;
    const start = textNode.data.search(/\S/);
    const range = document.createRange();
    range.setStart(textNode, start);
    range.setEnd(textNode, start + 1);
    return range.getBoundingClientRect();
  });
  const x = Math.floor(left) - 10;
  const rows = await readPixels(page, { x, y: top, width: 40, height });
  const background = rows[0][0];
  const firstInkColumn = rows[0].findIndex((_, column) =>
    rows.some((row) => measureDifference(row[column], background) > 80),
  );
  return x + firstInkColumn;
}

for (const { name, path } of [
  { name: "記事の題名", path: "/posts/__test/long-toc" },
  { name: "日本語を含むタグの題名", path: "/__test/tags/アーキテクチャ" },
  { name: "「基盤」の章の題名", path: "/design-system/foundations" },
  { name: "「コンポーネント」の章の題名", path: "/design-system/components" },
  { name: "「パターン」の章の題名", path: "/design-system/patterns" },
  { name: "「コンテンツ」の章の題名", path: "/design-system/content" },
  { name: "「ガバナンス」の章の題名", path: "/design-system/governance" },
]) {
  test(`${name}は、先頭の字の左端を罫線の左端に揃える`, async ({ page }) => {
    // タグの題名は下から送り出されるため、動きを止めて最後の位置で測る
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const line = (await getContentEdges(page.locator("header .shell").first())).left;

    // カタログのPageHeroの標本にもh1があるため、ページの題名である最初のh1を測る
    const letterLeft = await findFirstLetterLeft(page, page.locator("h1").first());

    expect(Math.abs(letterLeft - line)).toBeLessThanOrEqual(1);
  });
}

test("404では、くりを「0」の位置だけに置く", async ({ page }) => {
  await page.goto("/__test/404");

  await expect(page.locator("main [data-kuri]")).toHaveCount(1);
  await expect(page.locator("footer [data-kuri]")).toHaveCount(0);
});

test("プライバシーポリシーの折り返したリンクでは、外部リンクの矢印を最後の文字の直後に置く", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto("/privacy/");
  const link = page.getByRole("link", { name: "Google のサービスを使用する" });

  const { lines, gap } = await link.evaluate((element) => {
    const text = document.createRange();
    text.selectNodeContents(element.firstChild as Node);
    const rects = [...text.getClientRects()];
    const arrow = element.querySelector("svg")?.getBoundingClientRect();
    return { lines: rects.length, gap: (arrow?.left ?? 0) - (rects.at(-1)?.right ?? 0) };
  });
  expect(lines).toBeGreaterThan(1);
  expect(gap).toBeGreaterThanOrEqual(0);
  expect(gap).toBeLessThan(8);
});
