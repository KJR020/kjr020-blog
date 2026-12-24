import { expect, test } from "playwright/test";

test.describe("モバイルビューポートでのメニュー動作", () => {
  test.use({ viewport: { width: 375, height: 667 } });

  test("768px未満でハンバーガーメニューが表示される", async ({ page }) => {
    await page.goto("/__test/home");

    // Astro Islandのハイドレーション完了を待機
    await page.waitForSelector("astro-island[client='load']:not([ssr])");

    const hamburgerButton = page.getByRole("button", { name: /メニューを開く/ });
    await expect(hamburgerButton).toBeVisible();
  });

  test("メニュー開閉が正しく動作する", async ({ page }) => {
    await page.goto("/__test/home");
    await page.waitForSelector("astro-island[client='load']:not([ssr])");

    const menuButton = page.getByRole("button", {
      name: /メニューを(開く|閉じる)/,
    });
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");

    await menuButton.click();
    await expect(menuButton).toHaveAttribute("aria-expanded", "true");
    await expect(menuButton).toHaveAttribute("aria-label", "メニューを閉じる");

    // モバイルメニュー内のリンクを確認
    const mobileNav = page.locator("astro-island nav");
    const homeLink = mobileNav.getByRole("link", { name: "Home" });
    await expect(homeLink).toBeVisible();
    await expect(mobileNav.getByRole("link", { name: "Design System" })).toHaveAttribute(
      "href",
      "/design-system",
    );

    await menuButton.click();
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  });

  test("リンククリック後にメニューが閉じる", async ({ page }) => {
    await page.goto("/__test/home");
    await page.waitForSelector("astro-island[client='load']:not([ssr])");

    const menuButton = page.getByRole("button", {
      name: /メニューを(開く|閉じる)/,
    });
    await menuButton.click();
    await expect(menuButton).toHaveAttribute("aria-expanded", "true");

    // モバイルメニュー内のPostsリンク
    const mobileNav = page.locator("astro-island nav");
    const postsLink = mobileNav.getByRole("link", { name: "Posts" });
    await postsLink.click();

    await page.waitForURL(/\/posts/);
    await page.waitForSelector("astro-island[client='load']:not([ssr])");
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  });

  test("Escapeキーでメニューが閉じる", async ({ page }) => {
    await page.goto("/__test/home");
    await page.waitForSelector("astro-island[client='load']:not([ssr])");

    const menuButton = page.getByRole("button", {
      name: /メニューを(開く|閉じる)/,
    });
    await menuButton.click();
    await expect(menuButton).toHaveAttribute("aria-expanded", "true");

    await page.keyboard.press("Escape");
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  });

  test("メニュー外クリックでメニューが閉じる", async ({ page }) => {
    await page.goto("/__test/home");
    await page.waitForSelector("astro-island[client='load']:not([ssr])");

    const menuButton = page.getByRole("button", {
      name: /メニューを(開く|閉じる)/,
    });
    await menuButton.click();
    await expect(menuButton).toHaveAttribute("aria-expanded", "true");

    await page.locator("main").first().click({ force: true });
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  });
});

test.describe("ナビゲーションを横に並べる最小幅での表示", () => {
  test.use({ viewport: { width: 768, height: 720 } });

  test("すべての項目を1行に収め、横にはみ出さない", async ({ page }) => {
    await page.goto("/__test/home");

    const nav = page.locator("header nav");
    await expect(nav).toBeVisible();
    const { navHeight, scrollWidth, innerWidth } = await page.evaluate(() => ({
      navHeight: document.querySelector("header nav")?.getBoundingClientRect().height ?? 0,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
    // 折り返すと項目の高さ(2.25rem)を超える
    expect(navHeight).toBeLessThanOrEqual(36);
  });
});

test.describe("デスクトップビューポートでの表示", () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test("768px以上で水平ナビゲーションが表示される", async ({ page }) => {
    await page.goto("/__test/home");

    // ヘッダー内のデスクトップナビゲーションを確認
    const header = page.locator("header");
    const desktopNav = header.locator("nav");
    await expect(desktopNav).toBeVisible();

    const homeLink = desktopNav.getByRole("link", { name: "Home" });
    await expect(homeLink).toBeVisible();
    const postsLink = desktopNav.getByRole("link", { name: "Posts" });
    await expect(postsLink).toBeVisible();
    const designSystemLink = desktopNav.getByRole("link", { name: "Design System" });
    await expect(designSystemLink).toHaveAttribute("href", "/design-system");
  });

  test("ハンバーガーメニューが非表示", async ({ page }) => {
    await page.goto("/__test/home");

    // MobileMenuコンポーネントのハンバーガーボタンがデスクトップでは非表示
    const menuButton = page.getByRole("button", { name: /メニューを開く/ });
    await expect(menuButton).toBeHidden();
  });

  test("既存のナビゲーション動作が正常", async ({ page }) => {
    await page.goto("/__test/home");

    const header = page.locator("header");
    const postsLink = header.locator("nav").getByRole("link", { name: "Posts" });
    await postsLink.click();

    await expect(page).toHaveURL(/\/posts/);
  });
});

for (const { width, reason } of [
  { width: 768, reason: "⌘Kを表示しない幅" },
  { width: 1280, reason: "⌘Kを表示する幅" },
]) {
  test(`検索ボタンの中身を、アイコンと文字の見える端で釣り合わせる: ${reason}`, async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "chromium", "デスクトップのナビゲーションだけの表示");
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");

    const gaps = await page.locator(".site-search").evaluate((button) => {
      const outer = button.getBoundingClientRect();
      const lens = button.querySelector("svg circle")?.getBoundingClientRect();
      const handle = button.querySelector("svg path")?.getBoundingClientRect();
      const shortcut = button.querySelector("kbd")?.getBoundingClientRect();
      const label = document.createRange();
      const labelNode = [...button.childNodes].find(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
      );
      if (!lens || !handle || !labelNode) {
        throw new Error("検索ボタンのアイコンかラベルがありません");
      }
      label.selectNodeContents(labelNode);
      const labelBox = label.getBoundingClientRect();

      return {
        left: lens.left - outer.left,
        between: labelBox.left - handle.right,
        right: outer.right - labelBox.right,
        shortcutRight: shortcut?.width ? outer.right - shortcut.right : undefined,
        shortcutTop: shortcut?.width ? shortcut.top - outer.top : undefined,
      };
    });

    // 形の大きさは線の太さを含まないため、1pxの差を許す
    expect(Math.abs(gaps.left - 12)).toBeLessThanOrEqual(1);
    expect(Math.abs(gaps.between - 8)).toBeLessThanOrEqual(1);
    if (gaps.shortcutRight === undefined || gaps.shortcutTop === undefined) {
      expect(Math.abs(gaps.right - 16)).toBeLessThanOrEqual(1);
    } else {
      expect(Math.abs(gaps.shortcutRight - gaps.shortcutTop)).toBeLessThanOrEqual(1);
    }
  });
}

test("丸い写真を、内容の左端より2px外へ出す", async ({ page }) => {
  await page.goto("/");

  const difference = await page.locator(".site-brand__mark").evaluate((element) => {
    const footer = document.querySelector(".site-footer__legal");
    if (!footer) throw new Error("Footerがありません");
    return element.getBoundingClientRect().left - footer.getBoundingClientRect().left;
  });

  expect(difference).toBeCloseTo(-2, 1);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`${colorScheme}で、テーマ切り替えのアイコンの絵の右端を、内容の右端に揃える`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/");
    const button = page.getByRole("button", { name: "テーマを切り替える" });
    await expect(button).toBeVisible();

    const difference = await button.evaluate((element) => {
      const icon = [...element.querySelectorAll("svg")].find(
        (svg) => getComputedStyle(svg).opacity === "1",
      );
      const footer = document.querySelector(".site-footer__legal");
      if (!icon || !footer) throw new Error("アイコンかFooterがありません");
      // 形の大きさは線の太さを含まないため、線の半分を足して、見える端にする
      const scale = icon.getBoundingClientRect().width / icon.viewBox.baseVal.width;
      const lineWidth = Number.parseFloat(getComputedStyle(icon).strokeWidth) * scale;
      const shapeRight = Math.max(
        ...[...icon.children].map((shape) => shape.getBoundingClientRect().right),
      );
      return shapeRight + lineWidth / 2 - footer.getBoundingClientRect().right;
    });

    expect(Math.abs(difference)).toBeLessThanOrEqual(0.5);
  });
}

test("狭い画面でも、検索を閉じる印をダイアログの余白の内側に収める", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/?search=open");

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const gaps = await dialog.evaluate((element) => {
    const outer = element.getBoundingClientRect();
    const icon = element.querySelector("svg")?.getBoundingClientRect();
    // 指で操作する端末ではEscの代わりに閉じるアイコンを表示する
    const close = [...element.querySelectorAll("button kbd, button svg path")]
      .map((mark) => mark.getBoundingClientRect())
      .filter((box) => box.width > 0);
    if (!icon || close.length === 0) throw new Error("検索欄のアイコンか閉じる印がありません");
    return {
      left: icon.left - outer.left,
      right: outer.right - Math.max(...close.map((box) => box.right)),
    };
  });

  expect(Math.abs(gaps.left - gaps.right)).toBeLessThanOrEqual(1);
});

test("Headerの面の後ろにある本文を、ぼかしの対象にする", async ({ page }) => {
  await page.goto("/");

  // 名前を付けた要素の内側では、外側の本文がぼかしの対象から外れる
  const { backdropFilter, namedAncestors } = await page
    .locator(".site-header")
    .evaluate((header) => {
      const namedAncestors: string[] = [];
      for (let element: Element | null = header; element; element = element.parentElement) {
        const name = getComputedStyle(element).viewTransitionName;
        // ルート要素の既定の名前は、ページ全体を含むため影響しない
        if (name !== "none" && element !== document.documentElement) {
          namedAncestors.push(name);
        }
      }
      return {
        backdropFilter: getComputedStyle(header, "::before").backdropFilter,
        namedAncestors,
      };
    });

  expect(backdropFilter).toContain("blur");
  expect(namedAncestors).toEqual([]);
});

test("検索は、Escキーのない端末でもボタンで閉じられる", async ({ page }) => {
  await page.goto("/?search=open");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  await dialog.getByRole("button", { name: "検索を閉じる" }).click();

  await expect(dialog).toBeHidden();
});

test("モバイルメニューの現在地を、色だけでなく点でも示す", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/posts");
  await expect(page.locator("header astro-island:not([ssr])").first()).toBeAttached();
  await page.getByRole("button", { name: "メニューを開く" }).click();

  const menu = page.getByRole("navigation", { name: "サイト" });
  const dotSize = (name: string) =>
    menu
      .getByRole("link", { name, exact: true })
      .evaluate((link) => Number.parseFloat(getComputedStyle(link, "::after").width) || 0);

  expect(await dotSize("Posts")).toBeGreaterThan(0);
  expect(await dotSize("Home")).toBe(0);
});

test("スクロールを始めると、Headerの下に境界線を出す", async ({ page }) => {
  await page.goto("/__test/article");
  const edgeColor = () =>
    page
      .locator(".site-header")
      .evaluate((header) => getComputedStyle(header, "::before").borderBottomColor);
  const colorAtTop = await edgeColor();

  await page.evaluate(() => window.scrollTo({ top: 400, behavior: "instant" }));

  await expect.poll(edgeColor).not.toBe(colorAtTop);
});
