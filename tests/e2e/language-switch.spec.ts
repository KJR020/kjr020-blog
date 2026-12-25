import { expect, test } from "playwright/test";
import { openSiteNavigation } from "./helpers/siteNavigation";

const linkNames = { ja: "日本語", en: "EN (English)" } as const;

for (const { from, language, to } of [
  { from: "/__test/home", language: "en", to: "/en/__test/home" },
  { from: "/posts/__test/article", language: "en", to: "/en/posts/__test/article" },
  { from: "/en/__test/home", language: "ja", to: "/__test/home" },
  { from: "/en/posts/__test/article", language: "ja", to: "/posts/__test/article" },
] as const) {
  test(`${from} で言語を切り替えると、同じ内容の ${to} が開く`, async ({ page }) => {
    await page.goto(from);

    const navigation = await openSiteNavigation(page);
    await navigation.getByRole("link", { name: linkNames[language], exact: true }).click();

    await expect(page).toHaveURL(new RegExp(`:\\d+${to}/?$`));
    await expect(page.locator("html")).toHaveAttribute("lang", language);
  });
}

for (const { from, language, to } of [
  { from: "/__test/404", language: "en", to: "/en/" },
  { from: "/en/__test/404", language: "ja", to: "/" },
] as const) {
  test(`${from} はもう一方の言語に同じ内容のページがないため、言語を切り替えると ${to} が開く`, async ({
    page,
  }) => {
    await page.goto(from);

    const navigation = await openSiteNavigation(page);
    // 日本語版のホームのパスは、どのページのパスにも前方一致する
    await expect(navigation.locator("[aria-current]")).toHaveCount(0);
    await navigation.getByRole("link", { name: linkNames[language], exact: true }).click();

    await expect(page).toHaveURL(new RegExp(`:\\d+${to}$`));
    await expect(page.locator("html")).toHaveAttribute("lang", language);
  });
}
