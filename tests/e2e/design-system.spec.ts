import { expect, test } from "playwright/test";

test("概要と5つの章を、ブログのほかのページと同じ枠で表示する", async ({ page }) => {
  const designSystemPages = [
    { path: "/design-system", title: "Design System" },
    { path: "/design-system/foundations", title: "基盤" },
    { path: "/design-system/components", title: "コンポーネント" },
    { path: "/design-system/patterns", title: "パターン" },
    { path: "/design-system/content", title: "コンテンツ" },
    { path: "/design-system/governance", title: "ガバナンス" },
  ];

  for (const { path, title } of designSystemPages) {
    const response = await page.goto(path);

    expect(response?.ok()).toBe(true);
    await expect(page.getByRole("heading", { level: 1, name: title, exact: true })).toBeVisible();
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
  }
});

test("章のページでは、章の移動に現在地を示す", async ({ page }) => {
  for (const { path, chapter } of [
    { path: "/design-system/foundations", chapter: "基盤" },
    { path: "/design-system/governance", chapter: "ガバナンス" },
  ]) {
    await page.goto(path);

    const chapters = page.getByRole("navigation", { name: "デザインシステム", exact: true });
    await expect(chapters.getByRole("link")).toHaveText([
      "概要",
      "基盤",
      "コンポーネント",
      "パターン",
      "コンテンツ",
      "ガバナンス",
    ]);
    await expect(chapters.locator('[aria-current="page"]')).toHaveText([chapter]);
  }
});

test("章の末尾から、並び順で隣の章へ移動できる", async ({ page }) => {
  const adjacentChapters = page.getByRole("navigation", { name: "前後の章" });

  await page.goto("/design-system/foundations");
  await expect(adjacentChapters.getByRole("link")).toHaveCount(1);
  await adjacentChapters.getByRole("link", { name: /次の章.*コンポーネント/ }).click();
  await expect(page).toHaveURL(/\/design-system\/components\/$/);

  await expect(adjacentChapters.getByRole("link")).toHaveCount(2);
  await expect(adjacentChapters.getByRole("link", { name: /前の章.*基盤/ })).toHaveAttribute(
    "href",
    "/design-system/foundations/",
  );
  await expect(adjacentChapters.getByRole("link", { name: /次の章.*パターン/ })).toHaveAttribute(
    "href",
    "/design-system/patterns/",
  );
});

test("概要の索引は、章の名前と要約をリンク名にし、行のどこを押しても章へ移動する", async ({
  page,
}) => {
  await page.goto("/design-system");

  const chapters = page.getByRole("navigation", { name: "デザインシステムの章" });
  await expect(chapters.getByRole("link")).toHaveCount(5);
  await expect(
    chapters.getByRole("link", {
      name: "基盤 色、文字、余白、配置。すべてのページが共有する値とルール",
    }),
  ).toHaveAttribute("href", "/design-system/foundations/");
  await expect(chapters).not.toContainText("開く");

  // 標本の中の部品は、見せるだけで操作の対象にしない
  await expect(chapters.getByRole("button")).toHaveCount(0);
  await expect(chapters.getByRole("textbox")).toHaveCount(0);

  await chapters.getByText("記事を読む", { exact: true }).click({ force: true });
  await expect(page).toHaveURL(/\/design-system\/components\/$/);
});

test("各ページの見出しの下で、そのページの目的を説明する", async ({ page }) => {
  const pageDescriptions = [
    { path: "/design-system", description: "デザイン仕様書で定めた" },
    { path: "/design-system/foundations", description: "同じ見た目が同じ意味を表す" },
    { path: "/design-system/components", description: "どのページでも同じ部品で実装する" },
    {
      path: "/design-system/patterns",
      description: "記事を探し、読み、別のページへ移動できる",
    },
    {
      path: "/design-system/content",
      description: "現在地、起きたこと、次の操作を判断できる",
    },
    { path: "/design-system/governance", description: "同じ仕様にそろえる" },
  ] as const;

  for (const pageDescription of pageDescriptions) {
    await page.goto(pageDescription.path);
    await expect(page.locator(".page-hero__description").first()).toContainText(
      pageDescription.description,
    );
  }

  await page.goto("/design-system/foundations");
  // 節のリード文も、目的の段落を先に、扱う範囲の段落を後に置く
  await expect(page.locator("#tokens > p.src").first()).toContainText("1か所の変更で更新できる");
  await expect(page.locator("#tokens > p.src").nth(1)).toContainText("用途を表す名前");
  await expect(page.locator("#layout > p.src").first()).toContainText("ページの骨格をそろえる");
  await expect(page.locator("#layout > p.src").nth(1)).toContainText("読み順");
});

test("概要から、基準を定めるデザイン仕様書を開ける", async ({ page }) => {
  await page.goto("/design-system");

  await expect(page.getByRole("link", { name: "docs/design/design-system.md" })).toHaveAttribute(
    "href",
    "https://github.com/KJR020/kjr020-blog/blob/main/docs/design/design-system.md",
  );
});

test("説明はルールの見出しを親に、説明を子にした箇条書きで書き、項目末尾に句点を付けない", async ({
  page,
}) => {
  for (const path of [
    "/design-system/foundations",
    "/design-system/components",
    "/design-system/patterns",
    "/design-system/content",
    "/design-system/governance",
  ]) {
    await page.goto(path);

    // 子の箇条書きを除いた、その項目自身の文だけを検査する
    const ruleItems = await page.locator(".rule-list li").evaluateAll((items) =>
      items.map((item) => ({
        text: [...item.childNodes]
          .filter((node) => node.nodeName !== "UL" && node.nodeName !== "OL")
          .map((node) => node.textContent)
          .join("")
          .trim(),
      })),
    );
    expect(ruleItems.filter(({ text }) => text.endsWith("。"))).toEqual([]);
  }

  await page.goto("/design-system/foundations#radius");
  const radiusRules = page.locator("#radius > .rule-list > li");
  await expect(radiusRules.locator(":scope > strong")).toHaveText(["角丸", "影"]);
  // 原則を先に、それに従う規則を後に置き、理由は子の箇条書きへ下げる
  await expect(radiusRules.nth(1).locator(":scope > ul > li")).toHaveText([
    /^Dialog・Popover・Menuなど、本文の前面に重なる面にだけ使う\s*罫線だけでは/,
    /^面の区切りには使わず、罫線と余白で示す\s*枠や影を重ねず/,
  ]);
});

test("カタログの段落は「です・ます」で書き、箇条書きは常体で書く", async ({ page }) => {
  for (const path of [
    "/design-system",
    "/design-system/foundations",
    "/design-system/components",
    "/design-system/patterns",
    "/design-system/content",
    "/design-system/governance",
  ]) {
    await page.goto(path);

    const plainSentences = await page
      .locator(".page-hero__description, p.src, .demo-instruction")
      .evaluateAll((elements) =>
        elements
          .flatMap((element) => (element.textContent ?? "").split("。"))
          .map((sentence) => sentence.trim())
          .filter((sentence) => sentence !== "" && !/(です|ます|ません)$/.test(sentence)),
      );
    expect(plainSentences, path).toEqual([]);

    // 子の箇条書きを除いた、その項目自身の文だけを検査する
    const politeItems = await page.locator(".rule-list li").evaluateAll((items) =>
      items
        .map((item) =>
          [...item.childNodes]
            .filter((node) => node.nodeName !== "UL" && node.nodeName !== "OL")
            .map((node) => node.textContent)
            .join("")
            .trim(),
        )
        .filter((text) => /(です|ます|ません)$/.test(text)),
    );
    expect(politeItems, path).toEqual([]);
  }
});

test("Button標本は実装例のコードを重ねず状態とvariantだけを表示する", async ({ page }) => {
  await page.goto("/design-system/components#button");

  await expect(page.locator("#primitives > .src")).toContainText("複数の場所で使う最小単位のUI");

  const buttonSpecimen = page.locator("#button");
  await expect(buttonSpecimen).not.toContainText("使用例を表示");
  await expect(buttonSpecimen.locator(".code-sample")).toHaveCount(0);
  await expect(buttonSpecimen.getByRole("button", { name: "記事を読む" })).toBeVisible();
  await expect(buttonSpecimen.getByText("src/components/ui/button.tsx")).toBeVisible();
});

test("Scrapbox Card Listの標本は実在するCosenseのページへリンクしない", async ({ page }) => {
  await page.goto("/design-system/components#scrapbox-card-list");

  const links = page.locator("#scrapbox-card-list .scrapbox-specimen").getByRole("link");
  await expect(links).toHaveCount(2);
  for (const href of await links.evaluateAll((elements) =>
    elements.map((element) => element.getAttribute("href") ?? ""),
  )) {
    expect(new URL(href).hostname).toBe("example.com");
  }
});

test("カタログの面には影を付けず、罫線で区切る", async ({ page }) => {
  await page.goto("/design-system/foundations#radius");
  await expect(page.locator("#radius > .demo")).toHaveCSS("box-shadow", "none");

  // 影は本文の前面に重なる面にだけ使うため、標本もOverlayの1種類だけを示す
  const shadowSpecimens = page.locator("#radius .shadow-specimen");
  await expect(shadowSpecimens).toHaveCount(1);
  await expect(shadowSpecimens).toContainText("--shadow-overlay");
  await expect(page.locator("#radius")).not.toContainText("--shadow-card");
});

for (const { theme, name } of [
  { theme: "light", name: "ライト" },
  { theme: "dark", name: "ダーク" },
] as const) {
  test(`${name}の色の標本には、画面で使っている値を添える`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/design-system/foundations#color");

    // 標本の値はビルド時にCSSから読むため、ブラウザが使っている値と照らす
    const fields = await page.locator(".color-map [data-token]").evaluateAll((elements) => {
      const tokens = getComputedStyle(document.documentElement);
      return elements.map((element) => {
        const token = element.getAttribute("data-token") ?? "";
        const shown = [...element.querySelectorAll(":scope > code")]
          .filter((value) => getComputedStyle(value).display !== "none")
          .map((value) => value.textContent);
        return { token, shown, used: [tokens.getPropertyValue(token)] };
      });
    });

    expect(fields.length).toBeGreaterThan(0);
    for (const { token, shown, used } of fields) expect(shown, token).toEqual(used);
  });
}

test("モーションはUIとキャラクターに分け、それぞれのトークンだけを並べる", async ({ page }) => {
  await page.goto("/design-system/foundations#motion");

  const motion = page.locator("#motion");
  await expect(motion.locator("h4.motion-group-heading")).toHaveText([
    "UIのモーション",
    "キャラクターのモーション",
  ]);

  const [uiDurations, characterDurations] = await motion
    .locator(".duration-list")
    .evaluateAll((lists) =>
      lists.map((list) =>
        Array.from(list.querySelectorAll("[data-duration]"), (row) =>
          row.getAttribute("data-duration"),
        ),
      ),
    );
  expect(uiDurations).toContain("--duration-quick");
  expect(uiDurations.some((token) => /kuri|blink/.test(token ?? ""))).toBe(false);
  expect(characterDurations.every((token) => /kuri|blink/.test(token ?? ""))).toBe(true);
});

test("Card部品は罫線で面を示し、影を付けない", async ({ page }) => {
  await page.goto("/design-system/components#card");

  await expect(page.locator('#card [data-slot="card"]')).toHaveCSS("box-shadow", "none");
});

test("記事ページの仕様をパターンページに統合して表示する", async ({ page }) => {
  const response = await page.goto("/design-system/patterns#article-reading");

  expect(response?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1, name: "パターン" })).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 3, name: "記事ページ", exact: true }),
  ).toBeVisible();
  await expect(page.locator("#reading-model")).toBeVisible();
  await expect(page.locator("#reading-layout")).toBeVisible();
  await expect(page.locator("#reading-layout .lane-header")).toContainText("シェルの1〜16列");
  await expect(page.locator("#reading-typography")).toBeVisible();
  await expect(page.locator("#figure-pattern")).toBeVisible();
  await expect(page.locator("#math-pattern")).toBeVisible();
  await expect(page.locator("#code-pattern")).toBeVisible();
});

test("記事ページを記事要素ではなくページの型として分類する", async ({ page }) => {
  await page.goto("/design-system/patterns#article-reading");

  await expect(page.locator("#article > .spec-item > h3")).toHaveText([
    "Markdown本文",
    "Callout",
    "Link Card",
    "Code Copy / Image",
  ]);
  await expect(page.locator("#pages > .spec-item > h3")).toHaveText([
    "ホーム",
    "記事一覧",
    "記事ページ",
    "検索ユーティリティ",
    "ポリシー・状態",
  ]);
  await expect(page.locator("#pages > #article-reading")).toBeVisible();
});

test("Headerの標本では、写真が大文字の上端と下端の線から同じだけ出る", async ({ page }) => {
  await page.goto("/design-system/components#global-navigation");

  const { above, below } = await page
    .locator("#global-navigation .brand-specimen")
    .evaluate((specimen) => {
      const photo = specimen.querySelector("img")?.getBoundingClientRect();
      const capHeight = specimen
        .querySelector(".brand-specimen__cap-height")
        ?.getBoundingClientRect();
      if (!photo || !capHeight) throw new Error("写真か大文字の高さの線がありません");
      return { above: capHeight.top - photo.top, below: photo.bottom - capHeight.bottom };
    });

  expect(above).toBeGreaterThan(0);
  expect(Math.abs(above - below)).toBeLessThanOrEqual(1);
});

test("Headerの標本の写真は、3倍の画面でもぼやけない大きさの画像で表示する", async ({ page }) => {
  await page.goto("/design-system/components#global-navigation");

  const { displayedWidth, imageWidth } = await page
    .locator("#global-navigation .brand-specimen img")
    .evaluate((photo: HTMLImageElement) => ({
      displayedWidth: photo.clientWidth,
      imageWidth: photo.naturalWidth,
    }));

  expect(imageWidth).toBeGreaterThanOrEqual(displayedWidth * 3);
});

test("目次標本はモバイル幅でインライン目次を開閉できる", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/design-system/components#table-of-contents");

  const specimen = page.locator("#table-of-contents");
  const trigger = specimen.getByRole("button", { name: "目次を開く" });

  // ボタンはSSRで先に表示されるため、ハイドレーション前に押すと開閉が反映されない
  await expect(specimen.locator("astro-island[client='load']:not([ssr])")).toBeAttached({
    timeout: 30_000,
  });
  await expect(trigger).toBeVisible();
  await trigger.click();
  await expect(specimen.getByRole("navigation", { name: "目次" })).toBeVisible();
  await expect(specimen.getByRole("button", { name: "目次を閉じる" })).toBeVisible();
});

test("本文組版の標本も768pxからMediumの文字サイズを使う", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto("/design-system/patterns#reading-typography");

  const paragraphs = page.locator("#reading-typography .type-candidate p");
  await expect(paragraphs).toHaveCount(2);
  for (const paragraph of await paragraphs.all()) {
    await expect(paragraph).toHaveCSS("font-size", "17px");
  }
});

for (const { language, locale, measure, lineHeight } of [
  { language: "和文", locale: "ja", measure: 43, lineHeight: 2 },
  { language: "英文", locale: "en", measure: 34, lineHeight: 1.75 },
]) {
  test(`${language}の本文組版の標本は、記事本文と同じ${measure}icの上限と行高${lineHeight}で組む`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto("/design-system/patterns#reading-typography");

    const paragraph = page.locator(
      `#reading-typography .article-reading-content:lang(${locale}) > p`,
    );
    const width = await paragraph.evaluate((element) => element.getBoundingClientRect().width);

    expect(width).toBeCloseTo(17 * measure, 0);
    await expect(paragraph).toHaveCSS("line-height", `${17 * lineHeight}px`);
  });
}

test("目次は、本文の見出しを同じ順序と文言で並べる", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  for (const path of [
    "/design-system/foundations",
    "/design-system/components",
    "/design-system/patterns",
    "/design-system/content",
    "/design-system/governance",
  ]) {
    await page.goto(path);

    const headings = await page.locator(".spec > h2, .spec-item > h3").evaluateAll((elements) =>
      elements.map((heading) => ({
        text: heading.textContent,
        href: `#${heading.parentElement?.id}`,
      })),
    );
    const items = await page
      .getByRole("complementary")
      .getByRole("navigation", { name: "目次" })
      .getByRole("link")
      .evaluateAll((links) =>
        links.map((link) => ({ text: link.textContent, href: link.getAttribute("href") })),
      );

    expect(headings.length, path).toBeGreaterThan(0);
    expect(items, path).toEqual(headings);
  }
});

test("目次から移動すると、見出しをHeaderの下に表示し、現在位置を示す", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/design-system/patterns");
  await expect(page.locator(".chapter-toc astro-island:not([ssr])")).toBeAttached();

  const link = page
    .getByRole("complementary")
    .getByRole("navigation", { name: "目次" })
    .getByRole("link", { name: "記事コンテンツ", exact: true });
  await link.click();

  await expect(page).toHaveURL(/\/design-system\/patterns#article$/);
  await expect(link).toHaveAttribute("aria-current", "location");
  const headerBottom = await page
    .getByRole("banner")
    .evaluate((header) => header.getBoundingClientRect().bottom);
  await expect
    .poll(() => page.locator("#article").evaluate((section) => section.getBoundingClientRect().top))
    .toBeLessThan(headerBottom + 60);
  expect(
    await page.locator("#article").evaluate((section) => section.getBoundingClientRect().top),
  ).toBeGreaterThanOrEqual(headerBottom);
});

test("分割前のアンカーを新しいページへ引き継ぐ", async ({ page }) => {
  await page.goto("/design-system#typography");

  await expect(page).toHaveURL(/\/design-system\/foundations\/#typography$/);
  await expect(page.getByRole("heading", { level: 3, name: "文字階層" })).toBeVisible();
});

test("旧記事読書設計URLからパターン内の統合位置へ移動する", async ({ page }) => {
  for (const legacyUrl of [
    "/design-system/article-reading",
    "/design-system/patterns/article-reading",
  ]) {
    await page.goto(legacyUrl);

    await expect(page).toHaveURL(/\/design-system\/patterns\/#article-reading$/);
  }
});

test("実装とつながったデザインシステムを表示する", async ({ page }) => {
  const response = await page.goto("/design-system");

  expect(response?.ok()).toBe(true);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Design System",
    }),
  ).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex,nofollow");

  const header = page.getByRole("banner");
  await expect(header).toBeVisible();
  await expect(header.getByRole("link", { name: "KJR020's Blog" })).toHaveAttribute("href", "/");
  await expect(header.getByRole("link", { name: "Posts" })).toHaveAttribute("href", "/posts/");
  await expect(header.getByRole("link", { name: "Design System" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(header.getByRole("button", { name: /Search/ })).toBeVisible();
  await expect(header.getByRole("link", { name: /Cosense/ })).toHaveAttribute(
    "href",
    "https://scrapbox.io/kjr020/",
  );

  await page.goto("/design-system/foundations#color");
  await expect(page.locator('[data-token="--background"]')).toBeVisible();
  await page.goto("/design-system/components#button");
  await expect(page.locator('[data-slot="button"][data-variant="default"]').first()).toBeVisible();
  await expect(page.locator('[data-slot="badge"]').first()).toBeVisible();
  await expect(page.locator('[data-slot="input"]').first()).toBeVisible();
  await expect(page.locator('[data-slot="card"]').first()).toBeVisible();
});

test("モーションの標本は、くり専用の値をKuri.astroから読んで描画する", async ({ page }) => {
  await page.goto("/design-system/foundations#motion");

  const kuriCurve = page.locator('.curve-card[data-easing="--ease-emerge"]');
  await expect(kuriCurve.locator(".curve-value")).toHaveText("cubic-bezier(0.2, 0, 0, 1) / 540ms");
  await expect(kuriCurve.locator(".curve-line")).toHaveAttribute("d", "M0 100C20 100 0 0 100 0");
  await expect(
    page.locator('.duration-row[data-duration="--duration-kuri-jump"] .duration-value'),
  ).toHaveText("620ms");

  // くり専用の値はページ全体のトークンに置かない
  const rootValue = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue("--duration-kuri-jump"),
  );
  expect(rootValue).toBe("");
});

test("共通ヘッダーはページに関わらず本文と同じ書体を使う", async ({ page }) => {
  await page.goto("/design-system");
  const designSystemFont = await page
    .getByRole("banner")
    .evaluate((element) => getComputedStyle(element).fontFamily);

  await page.goto("/__test/home");
  const blogFont = await page
    .getByRole("banner")
    .evaluate((element) => getComputedStyle(element).fontFamily);

  expect(designSystemFont).toBe(blogFont);
  expect(blogFont).toContain("Noto Sans JP");
});

test("ヘッダー・本文・コードで合意したフォントを使い分ける", async ({ page }) => {
  await page.goto("/__test/home");

  const headerFont = await page
    .getByRole("banner")
    .evaluate((element) => getComputedStyle(element).fontFamily);
  const bodyFont = await page
    .locator("body")
    .evaluate((element) => getComputedStyle(element).fontFamily);

  expect(headerFont).toBe(bodyFont);
  expect(bodyFont).toContain("Noto Sans JP");
  await expect(
    page.locator(
      'link[href^="https://fonts.googleapis.com"], link[href^="https://fonts.gstatic.com"]',
    ),
  ).toHaveCount(0);
  const notoFontCSS = await page
    .locator("style")
    .evaluateAll((styles) =>
      styles
        .map((style) => style.textContent ?? "")
        .find((css) => css.includes("--font-noto-sans-jp")),
    );
  expect(notoFontCSS).toMatch(/font-weight:\s*400 900/);
  await page.evaluate(() => document.fonts.ready);
  const fontResources = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .map((entry) => entry.name)
      .filter((url) => url.endsWith(".woff2")),
  );
  expect(fontResources.length).toBeGreaterThan(0);
  const pageOrigin = new URL(page.url()).origin;
  expect(
    fontResources.every((url) => {
      const resourceURL = new URL(url);
      return resourceURL.origin === pageOrigin && resourceURL.pathname.startsWith("/_astro/fonts/");
    }),
  ).toBe(true);
  expect(
    await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .map((entry) => entry.name)
        .filter((url) => /fonts\.(?:googleapis|gstatic)\.com/.test(url)),
    ),
  ).toEqual([]);

  await page.goto("/design-system/foundations#typography");
  const typographyDescription = page.locator("#typography > .rule-list");
  await expect(typographyDescription).toContainText("Header、本文、見出しには、Noto Sans JPを使う");
  await expect(typographyDescription).toContainText("コードとトークン名には、JetBrains Monoを使う");
  const codeFont = await page
    .locator("#typography code")
    .first()
    .evaluate((element) => getComputedStyle(element).fontFamily);
  expect(codeFont).toContain("JetBrains Mono");
});

test("Wideでは、見出しを1列目、説明を5列目、目次を13列目から置く", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/design-system/foundations");
  await expect(page.locator(".chapter-toc astro-island:not([ssr])")).toBeAttached();

  const { columns, edges } = await page.evaluate(() => {
    const left = (selector: string) => {
      const element = document.querySelector(selector);
      if (!element) throw new Error(`${selector}がありません`);
      return element.getBoundingClientRect().left;
    };
    // Headerと本文が同じ列に乗ることを確かめるため、列の位置は.grid-16から実測する
    const probe = document.createElement("div");
    probe.className = "shell grid-16";
    probe.innerHTML = "<i></i>".repeat(16);
    document.body.append(probe);
    const columns = [...probe.children].map((column) => column.getBoundingClientRect().left);
    probe.remove();

    const navigationLink = document.querySelector(".site-nav__link");
    if (!navigationLink) throw new Error("移動先がありません");
    const navigationText = document.createRange();
    navigationText.selectNodeContents(navigationLink);

    return {
      columns: { first: columns[0], fifth: columns[4], thirteenth: columns[12] },
      edges: {
        sectionHeading: left("#tokens > h2"),
        itemHeading: left("#color > h3"),
        specimen: left("#color > .demo"),
        headerNavigation: navigationText.getBoundingClientRect().left,
        description: left("#color > .src"),
        headerSearch: left(".site-search"),
        tableOfContents: left(".chapter-toc h2"),
      },
    };
  });

  for (const edge of ["sectionHeading", "itemHeading", "specimen"] as const) {
    expect(Math.abs(edges[edge] - columns.first), edge).toBeLessThanOrEqual(1);
  }
  for (const edge of ["headerNavigation", "description"] as const) {
    expect(Math.abs(edges[edge] - columns.fifth), edge).toBeLessThanOrEqual(1);
  }
  for (const edge of ["headerSearch", "tableOfContents"] as const) {
    expect(Math.abs(edges[edge] - columns.thirteenth), edge).toBeLessThanOrEqual(1);
  }
});

test("章の移動は、概要と章を等間隔に並べる", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/design-system/foundations");

  const gaps = await page
    .locator(".chapter-nav__link")
    .evaluateAll((links) =>
      links
        .slice(1)
        .map((link, index) =>
          Math.round(
            link.getBoundingClientRect().left - links[index].getBoundingClientRect().right,
          ),
        ),
    );

  expect(gaps).toHaveLength(5);
  expect(new Set(gaps).size).toBe(1);
});

test("章の現在地は、Headerの現在地と同じ色と点で示す", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/design-system/foundations");

  const currentStyles = await page.locator('nav a[aria-current="page"]').evaluateAll((links) =>
    links.map((link) => {
      const style = getComputedStyle(link);
      const dot = getComputedStyle(link, "::after");
      return {
        color: style.color,
        fontWeight: style.fontWeight,
        dotColor: dot.backgroundColor,
        dotSize: dot.width,
      };
    }),
  );

  expect(currentStyles).toHaveLength(2);
  const [header, chapter] = currentStyles;
  expect(chapter).toEqual(header);
  expect(chapter.dotSize).toBe("4px");
});

test("Headerの検索は、カタログのどのページでも開ける", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  for (const path of [
    "/design-system",
    "/design-system/foundations",
    "/design-system/components",
    "/design-system/governance",
  ]) {
    await page.goto(path);
    await page
      .getByRole("banner")
      .getByRole("button", { name: /Search/ })
      .click();

    // 標本の中にも検索を置くと、2つ同時に開く
    await expect(page.getByRole("dialog"), path).toHaveCount(1);
    await expect(page.getByRole("dialog"), path).toBeVisible();
  }
});

test("狭い画面では、目次を折りたたみ、章の移動の下に置く", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/design-system/foundations");
  await expect(page.locator(".chapter-mobile-toc astro-island:not([ssr])")).toBeAttached();

  const toggle = page.locator(".chapter-mobile-toc").getByRole("button", { name: "目次を開く" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();

  const contents = page.locator(".chapter-mobile-toc").getByRole("navigation", { name: "目次" });
  await expect(contents.getByRole("link", { name: "文字階層", exact: true })).toBeVisible();
  await contents.getByRole("link", { name: "文字階層", exact: true }).click();
  await expect(page).toHaveURL(/#typography$/);
  await expect(contents).toBeHidden();
});

for (const width of [320, 390, 768, 1024]) {
  test(`${width}pxで、カタログの内容を画面の外へはみ出させない`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });

    for (const path of [
      "/design-system",
      "/design-system/foundations",
      "/design-system/components",
      "/design-system/patterns",
      "/design-system/content",
      "/design-system/governance",
    ]) {
      await page.goto(path);

      // ページ全体は横方向を切り取るため、scrollWidthでははみ出しに気づけない
      const overflowing = await page.locator("main *").evaluateAll((elements) => {
        const isInsideScroller = (element: Element) => {
          for (let parent = element.parentElement; parent; parent = parent.parentElement) {
            if (parent.tagName === "MAIN") return false;
            if (getComputedStyle(parent).overflowX !== "visible") return true;
          }
          return false;
        };
        return elements
          .filter((element) => {
            const { right, width: elementWidth } = element.getBoundingClientRect();
            return (
              elementWidth > 0 &&
              right > document.documentElement.clientWidth + 1 &&
              !element.closest("svg") &&
              !isInsideScroller(element)
            );
          })
          .map((element) => element.outerHTML.slice(0, 80));
      });
      expect(overflowing, path).toEqual([]);
    }
  });
}

test("Tag interactionの正規仕様を実装された標本とともに表示する", async ({ page }) => {
  await page.goto("/design-system/components#badge");

  const specification = page.locator('[data-specification="tag-interaction"]');

  await expect(page.getByRole("heading", { name: "Tag interaction" })).toBeVisible();
  await expect(specification.locator('a[href="/tags/Astro/"]')).toBeVisible();
  await expect(specification).toContainText("--foreground");
  await expect(specification).toContainText("--secondary");
  await expect(specification).toContainText("--duration-fast");
  await expect(specification).toContainText("#記号");
  await expect(specification).toContainText("PostListItem");
  await expect(specification).toContainText("Reduced motion");
});

test("記事ページの読書設計をパターンの共通レイアウト内に表示する", async ({ page }) => {
  const response = await page.goto("/design-system/patterns#article-reading");

  expect(response?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1, name: "パターン" })).toBeVisible();
  await expect(page).toHaveTitle("パターン - KJR020's Blog Design System");
  await expect(page.locator("body")).not.toContainText("Working Draft");
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "KJR020's Blog" })).toHaveAttribute("href", "/");
  await expect(header.getByRole("link", { name: "Posts" })).toHaveAttribute("href", "/posts/");
  await expect(header.getByRole("button", { name: /Search/ })).toBeVisible();
  await expect(header.getByRole("link", { name: /Cosense/ })).toHaveAttribute(
    "href",
    "https://scrapbox.io/kjr020/",
  );
  await expect(page.locator("body")).not.toContainText("DEV ONLY");
  await expect(page.locator("body")).not.toContainText("開発環境限定");
  await expect(header.getByText("DRAFT", { exact: true })).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex,nofollow");
  await expect(page.getByText("適用範囲", { exact: true })).toBeVisible();
  await expect(page.getByText("正規仕様ではありません")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "パターンへ戻る" })).toHaveCount(0);

  await expect(page.locator("#reading-model")).toBeVisible();
  await expect(page.locator("#reading-layout")).toBeVisible();
  await expect(page.locator("#reading-typography")).toBeVisible();
  await expect(page.locator("#figure-pattern")).toBeVisible();
  await expect(page.locator("#math-pattern")).toBeVisible();
  await expect(page.locator("#code-pattern")).toBeVisible();

  await expect(page.locator("[data-reading-lane]")).toBeVisible();
  await expect(page.locator("#figure-pattern figure img")).toHaveAttribute("width", "1078");
  await expect(page.locator("#figure-pattern figcaption")).toBeVisible();
  await expect(page.locator("#figure-pattern figcaption")).not.toContainText(/FIGURE \d+/);
  await expect(page.locator("#figure-pattern")).toContainText(
    "Reading lane(8 / 9)の左端へそろえる",
  );
  await expect(page.locator("#figure-pattern")).toContainText(
    "枠は画像の幅に合わせ、画像より広げない",
  );
  const imageTrigger = page.locator("#figure-pattern").getByRole("link", { name: /画像を拡大/ });
  await imageTrigger.click();
  const imageDialog = page.getByRole("dialog", { name: "画像を拡大表示" });
  await expect(imageDialog).toBeVisible();
  await imageDialog.getByRole("button", { name: "拡大表示を閉じる" }).click();
  await expect(imageTrigger).toBeFocused();
  await expect(page.locator("#code-pattern pre")).toHaveAttribute("tabindex", "0");
  await expect(
    page.locator("#code-pattern").getByRole("button", { name: "コードをコピー" }),
  ).toBeVisible();
});

test("記事ページの仕様はモバイルで横溢れしない", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/design-system/patterns#article-reading");

  const viewport = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));

  expect(viewport.scrollWidth).toBeLessThanOrEqual(viewport.innerWidth);
  await expect(page.locator("#code-pattern pre")).toHaveCSS("overflow-x", "auto");
});

test("コード標本はコピー完了をテキストで通知する", async ({ context, page }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/design-system/patterns#code-pattern");

  const specimen = page.locator("#code-pattern");
  await specimen.getByRole("button", { name: "コードをコピー" }).click();

  await expect(specimen.locator("[data-copy-status]")).toHaveText("コードをコピーしました");
  await expect(specimen.getByRole("button", { name: "コピーしました" })).toBeFocused();
});

test("音声の標本は、記事と同じ操作部で再生できる", async ({ page }) => {
  await page.goto("/design-system/patterns#audio-pattern");

  const specimen = page.locator("#audio-pattern");
  await specimen.getByRole("button", { name: "再生: ゆっくり" }).click();

  await expect(specimen.getByRole("button", { name: "一時停止: ゆっくり" })).toBeVisible();
  await expect(specimen.getByText(/^0:0\d \/ 0:06$/)).toBeVisible();
});

test("記事ページの仕様は他の仕様項目と同じ見出し・説明・標本の反復で表示する", async ({ page }) => {
  await page.goto("/design-system/patterns#article-reading");

  const sections = page.locator("#article-reading > .article-reading-section");

  await expect(sections).toHaveCount(7);
  await expect(sections.locator(":scope > h4")).toHaveText([
    "Content model",
    "Layout",
    "Typography",
    "Figure",
    "Audio",
    "Math",
    "Code example",
  ]);
  // 各項目は、リード文かルールの箇条書きの少なくとも一方を持つ
  const descriptionCounts = await sections.evaluateAll((elements) =>
    elements.map((element) => element.querySelectorAll(":scope > .src").length),
  );
  expect(descriptionCounts.every((count) => count > 0)).toBe(true);
  await expect(sections.locator(":scope > .demo")).toHaveCount(7);
  await expect(page.locator("#article-reading .section-heading")).toHaveCount(0);
  await expect(page.locator("#article-reading .section-lead")).toHaveCount(0);
  await expect(page.locator("#decision-log")).toHaveCount(0);
  await expect(page.locator(".type-candidate")).toHaveCount(1);
  await expect(page.locator("main")).not.toContainText("COMPARE");
  await expect(page.locator("main")).not.toContainText("PROPOSED");
  await expect(page.locator("main")).not.toContainText("レビュー順");
  await expect(page.locator("main")).not.toContainText("現行実装から確認すること");
});

test("画面に入らない表の下に、位置の線と矢印を1組ずつ付ける", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/design-system/content", { waitUntil: "networkidle" });

  const tables = page.locator(".table-scroll");
  await expect(page.locator(".table-scroll + .scroll-hint")).toHaveCount(await tables.count());
  await expect(page.locator(".scroll-hint + .scroll-hint")).toHaveCount(0);

  const wide = page.locator(".table-scroll[data-scroll-hint]").first();
  await wide.locator("+ .scroll-hint").getByRole("button", { name: "右へ動かす" }).click();
  await expect.poll(() => wide.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
});

test("コード標本は記事のコード面を踏襲し言語だけを追加表示する", async ({ page }) => {
  await page.goto("/design-system/patterns", { waitUntil: "networkidle" });

  const specimen = page.locator("#code-pattern > .article-code-example");
  const code = specimen.locator("pre");
  const copyButton = specimen.getByRole("button", { name: "コードをコピー" });

  await expect(specimen.getByText("TypeScript", { exact: true })).toHaveAttribute(
    "aria-label",
    "コードの言語",
  );
  await expect(specimen.locator(".code-toolbar")).toHaveCount(0);
  await expect(code).toHaveClass(/\bastro-code\b/);
  await expect(code).toHaveAttribute("data-language", "typescript");
  await expect(copyButton.locator("svg")).toHaveCount(1);
  await expect(copyButton).not.toHaveText("コードをコピー");

  const codeStyle = await code.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      backgroundColor: style.backgroundColor,
      borderTopWidth: style.borderTopWidth,
      borderRadius: style.borderRadius,
      overflowX: style.overflowX,
    };
  });

  // 記事のコード面と同じトークンを使う
  const codeSurface = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.backgroundColor = "var(--code-surface)";
    document.body.append(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  });
  expect(codeStyle.backgroundColor).toBe(codeSurface);
  expect(codeStyle.borderTopWidth).toBe("0px");
  expect(Number.parseFloat(codeStyle.borderRadius)).toBeGreaterThan(0);
  expect(codeStyle.overflowX).toBe("auto");

  const canHover = await page.evaluate(() => window.matchMedia("(hover: hover)").matches);
  if (canHover) {
    await expect(copyButton).toHaveCSS("opacity", "0");
    await specimen.locator(".code-block-wrapper").hover();
    await expect(copyButton).toHaveCSS("opacity", "1");
  } else {
    await expect(copyButton).toHaveCSS("opacity", "1");
  }

  await page.locator("html").evaluate((element) => element.classList.add("dark"));
  const darkCodeSurface = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.backgroundColor = "var(--code-surface)";
    document.body.append(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  });
  await expect(code).toHaveCSS("background-color", darkCodeSurface);
});

test("本文標本はデザインシステムの標準面を使用する", async ({ page }) => {
  await page.goto("/design-system/patterns#reading-typography");

  const bodySpecimen = page.locator("#reading-typography .type-candidate");

  await expect(bodySpecimen).toHaveClass(/\bdemo\b/);
  await expect(bodySpecimen).not.toHaveClass(/\btype-standard\b/);
});

test("Markdown本文の標本を、記事と同じ変換とスタイルで表示する", async ({ page }) => {
  await page.goto("/design-system/patterns#markdown-content");
  const specimen = page.locator("#markdown-content .demo");

  await expect(specimen.locator("pre.astro-code")).toBeVisible();
  await expect(specimen.locator("blockquote")).toHaveCSS("border-left-width", "2px");
  await expect(specimen.locator("h2")).toHaveCSS("border-top-width", "1px");
  await expect(specimen.locator("th").first()).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
});
