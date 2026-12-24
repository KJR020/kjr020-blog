import { expect, type Locator, test } from "playwright/test";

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

test("404では、くりを「0」の位置だけに置く", async ({ page }) => {
  await page.goto("/__test/404");

  await expect(page.locator("main [data-kuri]")).toHaveCount(1);
  await expect(page.locator("footer [data-kuri]")).toHaveCount(0);
});
