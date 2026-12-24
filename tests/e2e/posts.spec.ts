import { expect, test } from "playwright/test";

test("Posts のフッターは記事一覧の後に表示される", async ({ page }) => {
  await page.goto("/__test/posts");

  const footer = page.locator("footer");
  const footerAtPageTop = await footer.boundingBox();
  const viewportHeight = page.viewportSize()?.height ?? 0;

  expect(footerAtPageTop).not.toBeNull();
  expect(footerAtPageTop?.y).toBeGreaterThanOrEqual(viewportHeight);

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

  await expect(footer).toBeInViewport();
});

test("記事一覧の題名に1行へ入らない長い語があっても、行の内側に収める", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/__test/posts");

  const overflow = await page
    .locator(".post-row__title-text")
    .first()
    .evaluate((element) => {
      element.textContent = "`dependencyoverridesdependencyoverridesdependency`が効かない";
      const range = document.createRange();
      range.selectNodeContents(element);
      const textRight = Math.max(...[...range.getClientRects()].map((rect) => rect.right));
      return textRight - (document.documentElement.clientWidth - 16);
    });

  expect(overflow).toBeLessThanOrEqual(1);
});
