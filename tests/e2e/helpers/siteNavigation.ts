import type { Page } from "playwright/test";

/** Headerの項目を並べた部分を、ページの言語によらず返す。狭い画面では、先にメニューを開く。 */
export async function openSiteNavigation(page: Page) {
  if ((page.viewportSize()?.width ?? 0) < 768) {
    const menuButton = page.getByRole("button", { name: /^(メニューを開く|Open menu)$/ });
    // 表示された直後のボタンは、まだ操作を受け付けない
    await page
      .locator("astro-island:not([ssr])")
      .filter({ has: menuButton })
      .waitFor({ state: "attached" });
    await menuButton.click();
  }
  return page.getByRole("navigation", { name: /^(サイト|Site)$/ });
}
