import { expect, test } from "playwright/test";
import { openSiteNavigation } from "./helpers/siteNavigation";

test("Headerには、英語のページがある移動先と、日本語版へのリンクだけを並べる", async ({ page }) => {
  await page.goto("/en/__test/home");

  const navigation = await openSiteNavigation(page);

  await expect(navigation.getByRole("link")).toHaveText(["Home", "Posts", "日本語"]);
  await expect(navigation.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/en/");
  await expect(navigation.getByRole("link", { name: "Posts" })).toHaveAttribute(
    "href",
    "/en/posts/",
  );
  // 検索は、横に並べる幅では移動先の並びの外に、メニューでは中にある
  await expect(page.getByRole("banner").getByRole("button", { name: /^Search/ })).toBeVisible();
});

test("日本語だけで書いているメモへの導線を、ホームとFooterに出さない", async ({ page }) => {
  await page.goto("/en/__test/home");

  await expect(page.locator("#latest-posts")).toBeVisible();
  await expect(page.locator("#scrapbox")).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Footer" }).getByRole("link")).toHaveText([
    "Posts",
    "RSS",
    "GitHub",
    "X",
  ]);
});

test("英文に合わせた行の長さと行高で本文を組む", async ({ page }, testInfo) => {
  await page.goto("/en/posts/__test/article");

  const paragraph = page.locator(".article-reading-content > p").first();
  const typography = await paragraph.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      fontSize: Number.parseFloat(style.fontSize),
      lineHeight: Number.parseFloat(style.lineHeight),
      width: element.getBoundingClientRect().width,
    };
  });

  const isCompact = testInfo.project.name === "Mobile Chrome";
  const expected = isCompact
    ? { fontSize: 16, lineHeight: 1.7 }
    : { fontSize: 17, lineHeight: 1.75 };

  expect(typography.fontSize).toBe(expected.fontSize);
  expect(typography.lineHeight / typography.fontSize).toBeCloseTo(expected.lineHeight, 2);
  expect(typography.width).toBeLessThanOrEqual(expected.fontSize * 34 + 1);
});

test("広い画面では、英語の説明も本文と同じ幅に収める", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto("/en/posts/__test/article");

  const widthOf = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((element) => element.getBoundingClientRect().width);

  expect(await widthOf(".post-lead")).toBeCloseTo(await widthOf(".article-reading-content > p"), 0);
});

for (const { language, home, article, title } of [
  {
    language: "英語",
    home: "/en/__test/home",
    article: "/en/posts/__test/article/",
    title:
      "Checking how an article page with identifier_longer_than_the_screen in its title renders and behaves",
  },
  {
    language: "日本語",
    home: "/__test/home",
    article: "/posts/__test/article/",
    title: "題名にidentifier_longer_than_the_screenを含む記事ページの表示と操作を検証する",
  },
]) {
  test(`${language}のページで検索すると、${language}の記事だけが見つかる`, async ({ page }) => {
    await page.goto(`${home}?search=open`);

    // どちらの言語のfixture記事も、コードにこの名前を含んでいる
    await page.getByRole("combobox").fill("stableFixture");
    const results = page.getByRole("option");
    await expect(results).toHaveCount(1);
    await expect(results).toContainText(title);

    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`${article}$`));
  });
}

test("Notesのない英語版のホームでは、Postsを右端まで広げる", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const rightGap = () =>
    page.locator(".home-main").evaluate((element) => {
      const parent = (element.parentElement as Element).getBoundingClientRect();
      const padding = Number.parseFloat(
        getComputedStyle(element.parentElement as Element).paddingInlineEnd,
      );
      return parent.right - padding - element.getBoundingClientRect().right;
    });

  await page.goto("/en/__test/home");
  expect(await rightGap()).toBeCloseTo(0, 0);

  await page.goto("/__test/home");
  expect(await rightGap()).toBeGreaterThan(200);
});

test("英語の記事の説明文は、日本語より行間を詰める", async ({ page }) => {
  const lineHeightRatio = () =>
    page.locator(".post-lead").evaluate((element) => {
      const { lineHeight, fontSize } = getComputedStyle(element);
      return Number.parseFloat(lineHeight) / Number.parseFloat(fontSize);
    });

  await page.goto("/en/posts/__test/article");
  expect(await lineHeightRatio()).toBeCloseTo(1.65, 2);

  await page.goto("/posts/__test/article");
  expect(await lineHeightRatio()).toBeCloseTo(1.9, 2);
});
