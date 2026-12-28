import { expect, type Locator, test } from "playwright/test";

const articlePath = "/posts/__test/article";

test("画面幅に応じた本文組版を使う", async ({ page }, testInfo) => {
  await page.goto(articlePath);

  const content = page.locator(".article-reading-content");
  const paragraph = content.locator(":scope > p").first();
  const typography = await paragraph.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      fontSize: Number.parseFloat(style.fontSize),
      lineHeight: Number.parseFloat(style.lineHeight),
      width: element.getBoundingClientRect().width,
    };
  });

  const isCompact = testInfo.project.name === "Mobile Chrome";
  const expectedFontSize = isCompact ? 16 : 17;
  const expectedLineHeight = isCompact ? 1.9 : 2;

  expect(typography.fontSize).toBe(expectedFontSize);
  expect(typography.lineHeight / typography.fontSize).toBeCloseTo(expectedLineHeight, 1);
  expect(typography.width).toBeLessThanOrEqual(expectedFontSize * 43 + 1);
});

test("Figureを本文の左端へ揃え、枠とキャプションを画像の幅まで縮める", async ({ page }) => {
  await page.goto(articlePath);

  const content = page.locator(".article-reading-content");
  const paragraph = content.locator(":scope > p").first();
  const figure = content.locator("figure.article-figure").last();
  const image = figure.locator("img");
  const caption = figure.locator("figcaption");

  await expect(caption).toContainText("画像を拡大表示できる");
  await expect(caption).not.toContainText(/FIGURE \d+/);

  // fixtureの画像は幅500px。Desktopでは本文幅より小さく、Mobileでは本文幅より大きい。
  await figure.scrollIntoViewIfNeeded();
  await expect(image).toHaveJSProperty("naturalWidth", 500);

  const [paragraphBox, figureBox, imageBox, captionBox] = await Promise.all([
    paragraph.boundingBox(),
    figure.boundingBox(),
    image.boundingBox(),
    caption.boundingBox(),
  ]);
  const frameBorderWidth = 2;
  const expectedImageWidth = Math.min(500, (paragraphBox?.width ?? 0) - frameBorderWidth);

  expect(figureBox?.x).toBeCloseTo(paragraphBox?.x ?? 0, 0);
  expect(imageBox?.width).toBeCloseTo(expectedImageWidth, 0);
  expect(figureBox?.width).toBeCloseTo(expectedImageWidth + frameBorderWidth, 0);
  expect(captionBox?.width).toBeCloseTo(figureBox?.width ?? 0, 0);
});

test("本文、見出しの罫線、脚注の罫線の右端を揃える", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "狭い画面では画面の幅がそのまま上限になる");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(articlePath);

  const rights = await page.locator(".article-reading-content").evaluate((content) =>
    [":scope > p", ":scope > h2", ":scope > [data-footnotes]"].map((selector) => {
      const element = content.querySelector(selector);
      if (!element) throw new Error(`${selector}がありません`);
      return Math.round(element.getBoundingClientRect().right);
    }),
  );

  expect(new Set(rights).size).toBe(1);
});

test("日本時間0時に公開した記事を当日の日付で表示する", async ({ page }) => {
  // fixture記事のdateは2026-01-15T00:00:00+09:00。UTCのビルド環境では前日になりやすい境界値。
  await page.goto(articlePath);

  await expect(page.locator("article time").first()).toHaveText("2026年1月15日");
});

test("Mermaidのコードブロックをビルド時にSVGの図へ変換する", async ({ page }) => {
  await page.goto(articlePath);

  const content = page.locator(".article-reading-content");
  const diagram = content.locator(":scope > .mermaid");

  await expect(diagram.locator(".beoe-light svg")).toBeVisible();
  await expect(diagram.locator(".beoe-dark svg")).toBeHidden();
  await expect(content.locator('[data-language="mermaid"]')).toHaveCount(0);
});

test("ダークテーマではダーク用のMermaid図を表示する", async ({ page }) => {
  await page.goto(articlePath);
  await page.evaluate(() => document.documentElement.classList.add("dark"));

  const diagram = page.locator(".article-reading-content > .mermaid");

  await expect(diagram.locator(".beoe-dark svg")).toBeVisible();
  await expect(diagram.locator(".beoe-light svg")).toBeHidden();
});

test("Mermaid図のラベルを、折り返して枠からはみ出させない", async ({ page }) => {
  // サイトの書体は図の寸法を測った書体より幅が広く、空白を含む英語のラベルは折り返しやすい
  await page.goto("/en/posts/__test/article");
  await page.evaluate(() => document.fonts.ready);

  const labelFrames = page.locator(".article-reading-content > .mermaid .beoe-light foreignObject");
  const overflowingLabels = await labelFrames.evaluateAll((frames) =>
    frames
      .filter((frame) => {
        const label = frame.firstElementChild;
        if (!label) return false;
        return label.getBoundingClientRect().height > frame.getBoundingClientRect().height + 1;
      })
      .map((frame) => frame.textContent?.trim()),
  );

  await expect(labelFrames.filter({ hasText: "Markdown file" })).toHaveCount(1);
  expect(overflowingLabels).toEqual([]);
});

test("Mermaid図を本文と同じReading laneへ揃える", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium");
  await page.goto(articlePath);

  const content = page.locator(".article-reading-content");
  const paragraph = content.locator(":scope > p").first();

  const [paragraphBox, diagramBox] = await Promise.all([
    paragraph.boundingBox(),
    content.locator(":scope > .mermaid").boundingBox(),
  ]);
  expect(diagramBox?.width).toBeCloseTo(paragraphBox?.width ?? 0, 0);
});

test("768pxからMediumの文字サイズへ切り替える", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto(articlePath);

  const paragraph = page.locator(".article-reading-content > p").first();
  await expect(paragraph).toHaveCSS("font-size", "17px");
});

test("デスクトップでは記事ヘッダーの下に本文と目次を並べる", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(articlePath);

  const article = page.getByRole("article");
  const header = article.locator(":scope > header");
  const readingLayout = article.locator(":scope > .post-reading-layout");
  const main = readingLayout.locator(":scope > .post-reading-main");
  const desktopToc = readingLayout.locator(":scope > aside");

  await expect(readingLayout).toBeVisible();
  const [headerBox, layoutBox, mainBox, tocBox] = await Promise.all([
    header.boundingBox(),
    readingLayout.boundingBox(),
    main.boundingBox(),
    desktopToc.boundingBox(),
  ]);

  expect(headerBox).not.toBeNull();
  expect(layoutBox).not.toBeNull();
  expect(mainBox).not.toBeNull();
  expect(tocBox).not.toBeNull();
  expect(headerBox?.x).toBeCloseTo(layoutBox?.x ?? 0, 0);
  expect(headerBox?.width).toBeCloseTo(layoutBox?.width ?? 0, 0);
  expect(layoutBox?.y ?? 0).toBeGreaterThanOrEqual((headerBox?.y ?? 0) + (headerBox?.height ?? 0));
  expect(tocBox?.x ?? 0).toBeGreaterThan((mainBox?.x ?? 0) + (mainBox?.width ?? 0));
});

test("記事ヘッダーにはキャラクターを置かない", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(articlePath);

  await expect(page.getByRole("article").locator("[data-kuri]")).toHaveCount(0);
});

test("モバイルでは記事ヘッダー直後に折りたたみ目次を表示する", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(articlePath);

  const article = page.getByRole("article");
  const mobileToc = article.locator(".post-mobile-toc");
  const trigger = mobileToc.getByRole("button", { name: "目次を開く" });

  await expect(mobileToc).toBeVisible();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  // ボタンはSSRで先に表示されるため、ハイドレーション前に押すと開閉が反映されない
  await expect(mobileToc.locator("astro-island:not([ssr])")).toBeAttached();
  await trigger.click();
  await expect(mobileToc.getByRole("navigation", { name: "目次" })).toBeVisible();
  await expect(mobileToc.getByRole("button", { name: "目次を閉じる" })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await expect(article.locator("header + .post-mobile-toc")).toBeVisible();
});

test("デスクトップ目次の現在位置アイコンをスクロール領域内に表示する", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(articlePath);

  const desktopToc = page.locator(".post-desktop-toc");
  const navigation = desktopToc.getByRole("navigation", { name: "目次" });
  // 現在位置の写真は装飾なので、代替テキストを持たない
  const currentLocationIcon = desktopToc.locator('li:has([aria-current="location"]) img');
  await expect(currentLocationIcon).toHaveAttribute("alt", "");
  const [navigationBox, iconBox] = await Promise.all([
    navigation.boundingBox(),
    currentLocationIcon.boundingBox(),
  ]);

  expect(navigationBox).not.toBeNull();
  expect(iconBox).not.toBeNull();
  expect(iconBox?.x ?? 0).toBeGreaterThanOrEqual(navigationBox?.x ?? 0);
  expect((iconBox?.x ?? 0) + (iconBox?.width ?? 0)).toBeLessThanOrEqual(
    (navigationBox?.x ?? 0) + (navigationBox?.width ?? 0),
  );
});

test("デスクトップ目次はページをスクロールしても画面内に追従する", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(articlePath);

  const desktopToc = page.locator(".post-desktop-toc .sticky");
  await expect(desktopToc).toBeVisible();

  await page.mouse.wheel(0, 1_200);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1_000);

  const firstScrolledTop = (await desktopToc.boundingBox())?.y;
  expect(firstScrolledTop).toBeCloseTo(96, 0);

  await page.mouse.wheel(0, 1_200);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(2_000);

  const secondScrolledTop = (await desktopToc.boundingBox())?.y;
  expect(secondScrolledTop).toBeCloseTo(firstScrolledTop ?? 0, 0);
});

test("本文をスクロールすると現在の見出しへ目次マーカーが移動する", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(articlePath);

  const targetHeading = page.getByRole("heading", { name: "構造レイヤー" });
  const targetTop = (await targetHeading.boundingBox())?.y;
  expect(targetTop).toBeDefined();

  await page.mouse.wheel(0, (targetTop ?? 0) - 96);
  await expect
    .poll(() => targetHeading.boundingBox().then((box) => box?.y ?? 0))
    .toBeCloseTo(96, 0);

  const currentHeading = page.locator(".post-desktop-toc").locator('[aria-current="location"]');
  await expect(currentHeading).toHaveText("構造レイヤー");
});

test("見出しへの直接リンクを開いても目次の更新でページ上部へ戻らない", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`${articlePath}#表層レイヤー`);

  const heading = page.getByRole("heading", { name: "表層レイヤー" });
  await page.waitForTimeout(1_000);

  await expect(heading).toBeInViewport();
});

test("記事の末尾に著者と前後の記事への導線を置く", async ({ page }) => {
  await page.goto(articlePath);

  const end = page.locator(".post-end");
  await expect(end.getByRole("heading", { level: 2, name: "KJR020" })).toBeVisible();
  const pager = end.getByRole("navigation", { name: "前後の記事" });
  await expect(pager.getByRole("link").first()).toHaveAttribute("href", /^\/posts\//);
});

test("目次の現在位置と記事の末尾の著者は、縮小した写真で表示する", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(articlePath);

  const currentLocation = page.locator('.post-desktop-toc li:has([aria-current="location"]) img');
  await expect(currentLocation).toHaveJSProperty("naturalWidth", 125);

  const author = page.locator(".post-author img");
  await author.scrollIntoViewIfNeeded();
  await expect(author).toHaveJSProperty("naturalWidth", 250);
});

test("記事画像を拡大表示し、閉じると画像リンクへフォーカスを戻す", async ({ page }) => {
  await page.goto(articlePath);

  const viewportWidths = await page.evaluate(() => ({
    client: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
  }));
  expect(viewportWidths.scroll).toBe(viewportWidths.client);

  const trigger = page.getByRole("link", { name: "画像を拡大: テスト画像" });
  await trigger.click();

  const dialog = page.getByRole("dialog", { name: "画像を拡大表示" });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("img")).toHaveAttribute("src", "/images/kuri_photo.png");

  await dialog.getByRole("button", { name: "拡大表示を閉じる" }).click();
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("画像拡大パネルをビューポート中央に表示する", async ({ page }) => {
  await page.goto(articlePath);

  await page.getByRole("link", { name: "画像を拡大: テスト画像" }).click();

  const dialog = page.getByRole("dialog", { name: "画像を拡大表示" });
  await expect(dialog.locator("img")).toHaveJSProperty("naturalWidth", 500);
  const [dialogBox, viewport] = await Promise.all([
    dialog.boundingBox(),
    page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.cssText =
        "position:fixed;inline-size:100dvw;block-size:100dvh;visibility:hidden;pointer-events:none";
      document.body.append(probe);
      const box = probe.getBoundingClientRect();
      probe.remove();
      return {
        width: window.innerWidth,
        height: box.height - (window.visualViewport?.offsetTop ?? 0),
      };
    }),
  ]);

  expect(dialogBox).not.toBeNull();
  if (!dialogBox) return;

  expect(dialogBox.x + dialogBox.width / 2).toBeCloseTo(viewport.width / 2, 0);
  expect(dialogBox.y + dialogBox.height / 2).toBeCloseTo(viewport.height / 2, 0);
});

test("コード言語を表示し、コピー結果をテキストで通知する", async ({ context, page }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(articlePath);

  const code = page.locator('.article-code-example:has(pre[data-language="typescript"])').first();
  await expect(code.getByText("TypeScript", { exact: true })).toHaveAttribute(
    "aria-label",
    "コードの言語",
  );

  const copyButton = code.locator(".copy-button");
  await expect(copyButton).toHaveAttribute("aria-label", "コードをコピー");
  await copyButton.click();

  await expect(code.locator('[aria-live="polite"]')).toHaveText("コードをコピーしました");
  await expect(copyButton).toHaveAttribute("aria-label", "コピーしました");
});

test("狭い画面でも、題名、章見出し、本文の順に大きさの差を付ける", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(articlePath);
  // fixtureの長い題名は縮むため、3行に収まる題名の大きさにして比べる
  await page
    .locator(".post-title")
    .evaluate((element) => element.style.setProperty("--title-width", "1"));

  const [title, section, paragraph] = await Promise.all(
    [".post-title", ".article-reading-content > h2", ".article-reading-content > p"].map(
      (selector) =>
        page
          .locator(selector)
          .first()
          .evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize)),
    ),
  );

  expect(title).toBeGreaterThanOrEqual(section * 1.25);
  expect(section).toBeGreaterThanOrEqual(paragraph * 1.25);
});

// 開発サーバーとビルド後ではCSSの読み込み順が変わり、共通クラスの太さが勝つことがあった
test("題名と章見出しを、仕様で決めた太さで表示する", async ({ page }) => {
  await page.goto(articlePath);

  await expect(page.locator(".post-title")).toHaveCSS("font-weight", "900");
  await expect(page.locator(".article-reading-content > h2").first()).toHaveCSS(
    "font-weight",
    "800",
  );
});

test("離れた位置へ一度に移動しても、目次は読んでいる節を示す", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(articlePath);
  const toc = page.locator("[data-toc-scroll-container]");
  await expect(toc.getByRole("link").first()).toBeVisible();

  const target = await page
    .locator(".article-reading-content > h2")
    .nth(1)
    .evaluate((heading) => {
      // 見出しが画面の外へ出た、節の途中へ移動する
      window.scrollTo({
        top: heading.getBoundingClientRect().bottom + window.scrollY + 40,
        behavior: "instant",
      });
      return heading.id;
    });

  await expect(toc.locator('[aria-current="location"]')).toHaveAttribute("href", `#${target}`);
});

test("読んだ割合を示す線を、スクロールに合わせて伸ばす", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(articlePath);
  const progress = () =>
    page
      .locator(".reading-progress")
      .evaluate((bar) => bar.getBoundingClientRect().width / document.documentElement.clientWidth);

  await expect.poll(progress).toBeCloseTo(0, 1);

  await page.evaluate(() =>
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }),
  );
  await expect.poll(progress).toBeCloseTo(1, 1);
});

test("記事ヘッダーの日付、説明、タグは、罫線より題名の近くに置く", async ({ page }) => {
  await page.goto(articlePath);

  const gaps = await page.locator(".post-article-header").evaluate((header) => {
    const [date, title, lead, tags] = [
      ".post-header-meta",
      ".post-title",
      ".post-lead",
      ".tag-list",
    ].map((selector) => (header.querySelector(selector) as Element).getBoundingClientRect());
    return {
      dateToTitle: title.top - date.bottom,
      titleToLead: lead.top - title.bottom,
      leadToTags: tags.top - lead.bottom,
      tagsToRule: header.getBoundingClientRect().bottom - tags.bottom,
    };
  });

  expect(gaps.dateToTitle).toBeLessThan(gaps.titleToLead);
  expect(gaps.leadToTags).toBeCloseTo(gaps.titleToLead, 0);
  expect(gaps.leadToTags).toBeLessThan(gaps.tagsToRule);
});

test("広い画面では、題名は罫線の右端まで使い、説明は本文と同じ幅に収める", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto(articlePath);

  const right = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((element) => element.getBoundingClientRect().right);

  expect(await right(".post-title")).toBeCloseTo(await right(".post-article-header"), 0);
  expect(await right(".post-lead")).toBeCloseTo(await right(".article-reading-content > p"), 0);
});

for (const width of [320, 375]) {
  test(`幅${width}pxの画面で、表の語を1文字ずつ改行しない`, async ({ page }) => {
    await page.setViewportSize({ width, height: 760 });
    await page.goto(articlePath);

    const lines = await page
      .locator(".article-reading-content td:first-child")
      .evaluateAll((cells) =>
        cells.map((cell) => {
          const range = document.createRange();
          range.selectNodeContents(cell);
          const tops = [...range.getClientRects()].map((rect) => Math.round(rect.top));
          return { text: cell.textContent ?? "", lines: new Set(tops).size };
        }),
      );

    expect(lines.length).toBeGreaterThan(0);
    for (const { text, lines: count } of lines) {
      expect(count, text).toBeLessThanOrEqual(2);
    }
  });
}

for (const width of [375, 768, 1280]) {
  test(`幅${width}pxの画面で、列の少ない表の右端を本文に揃える`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(articlePath);
    const content = page.locator(".article-reading-content");
    // 列を短い語だけにし、内容の幅を本文より狭くする
    const table = content.locator("table").first();
    await table.evaluate((element) => {
      for (const cell of element.querySelectorAll("th, td")) cell.textContent = "語";
    });

    const paragraph = await content.locator(":scope > p").first().boundingBox();
    const row = await table.locator("tr").first().boundingBox();

    expect(row?.x).toBeCloseTo(paragraph?.x ?? 0, 0);
    expect(row?.width).toBeCloseTo(paragraph?.width ?? 0, 0);
  });
}

test("図のキャプションの下に、節の区切りと同じ罫線を引かない", async ({ page }) => {
  await page.goto(articlePath);

  await expect(page.locator(".article-figure figcaption").last()).toHaveCSS(
    "border-bottom-width",
    "0px",
  );
});

test("狭い画面のリンクカードは、横長の画像だけを省き、文章に幅を使う", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/design-system/patterns#link-card");
  const landscape = page.locator(".link-card-specimens .rlc-container--landscape");
  const textOnly = page.locator(".link-card-specimens .rlc-container--text");
  const textWidth = async (card: Locator) => (await card.locator(".rlc-info").boundingBox())?.width;

  await expect(page.locator(".link-card-specimens .rlc-image").first()).toBeVisible();
  await expect(landscape.locator(".rlc-image")).toBeHidden();
  expect(await textWidth(landscape)).toBe(await textWidth(textOnly));

  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(landscape.locator(".rlc-image")).toBeVisible();
});

test("画像の縦横比が分からないリンクカードでも、画像の右に帯を残さない", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/design-system/patterns#link-card");
  const card = page.locator(".link-card-specimens .rlc-container").nth(1);
  // 横長と判定できず、狭い画面でも画像を出すカード
  await card.evaluate((element) => element.classList.remove("rlc-container--landscape"));
  await expect(card.locator(".rlc-image")).toBeVisible();

  const gap = await card.evaluate((element) => {
    const right = (selector: string) =>
      element.querySelector(selector)?.getBoundingClientRect().right ?? 0;
    return right(".rlc-image-container") - right(".rlc-image");
  });
  expect(gap).toBeLessThanOrEqual(0.5);
});

test("段落の先頭にある文中のコードを、ほかの行と左端で揃える", async ({ page }) => {
  await page.goto(articlePath);
  const offsets = await page.locator(".prose .leading-code").evaluateAll((codes) =>
    codes.map((code) => {
      const block = code.parentElement as HTMLElement;
      const padding = Number.parseFloat(getComputedStyle(block).paddingLeft);
      return code.getBoundingClientRect().left - block.getBoundingClientRect().left - padding;
    }),
  );
  expect(offsets.length).toBeGreaterThan(0);
  for (const offset of offsets) expect(Math.abs(offset)).toBeLessThanOrEqual(0.5);
});

test("入れ子の箇条書きは、次の項目より親の項目の近くに置く", async ({ page }) => {
  await page.goto(articlePath);

  const gaps = await page.locator(".article-reading-content li > ul").evaluateAll((lists) =>
    lists.map((list) => {
      const parent = list.parentElement as HTMLElement;
      const text = document.createRange();
      text.setStart(parent, 0);
      text.setEndBefore(list);
      const next = document.createRange();
      next.selectNodeContents(parent.nextElementSibling as Element);
      const bottom = (range: Range) =>
        Math.max(...[...range.getClientRects()].map((rect) => rect.bottom));
      const top = (range: Range) =>
        Math.min(...[...range.getClientRects()].map((rect) => rect.top));
      const children = document.createRange();
      children.selectNodeContents(list);
      return {
        parentToChild: top(children) - bottom(text),
        childToNext: top(next) - bottom(children),
      };
    }),
  );

  // 子の一覧の前が文字だけの項目と、段落の項目
  expect(gaps).toHaveLength(2);
  for (const { parentToChild, childToNext } of gaps) {
    expect(parentToChild).toBeLessThan(childToNext);
  }
});

for (const viewport of [
  { width: 375, height: 700 },
  { width: 667, height: 375 },
]) {
  test(`幅${viewport.width}pxの拡大表示では、画像を縮めず、動かして端まで見られる`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto(articlePath);
    await page.getByRole("link", { name: "画像を拡大: テスト画像" }).click();

    const dialog = page.getByRole("dialog", { name: "画像を拡大表示" });
    const image = dialog.getByRole("img");
    await expect(image).toHaveJSProperty("naturalWidth", 500);
    await expect(image).toHaveJSProperty("clientWidth", 500);

    const edges = await dialog.getByRole("group", { name: "拡大した画像" }).evaluate((scroller) => {
      const img = scroller.querySelector("img") as HTMLElement;
      const panel = scroller.closest("dialog") as HTMLElement;
      const close = panel.querySelector("button") as HTMLElement;
      const start = img.getBoundingClientRect();
      const area = scroller.getBoundingClientRect();
      scroller.scrollTo({
        left: scroller.scrollWidth,
        top: scroller.scrollHeight,
        behavior: "instant",
      });
      const end = img.getBoundingClientRect();
      return {
        left: start.left - area.left,
        top: start.top - area.top,
        right: area.right - end.right,
        bottom: area.bottom - end.bottom,
        closeToImageArea: area.top - close.getBoundingClientRect().bottom,
        panelTop: panel.getBoundingClientRect().top,
        panelBottom: window.innerHeight - panel.getBoundingClientRect().bottom,
      };
    });

    // どの辺も、動かせば画面の中に収まる。閉じるボタンも画像に重ならない
    for (const [edge, gap] of Object.entries(edges)) {
      expect(gap, edge).toBeGreaterThanOrEqual(-0.5);
    }
  });
}

test("見出しから始まる記事では、最初の見出しの上に罫線を引かない", async ({ page }) => {
  await page.goto(articlePath);

  const borders = await page.locator(".article-reading-content").evaluate((content) => {
    while (content.firstElementChild && content.firstElementChild.tagName !== "H2") {
      content.firstElementChild.remove();
    }
    return [...content.querySelectorAll(":scope > h2")]
      .slice(0, 2)
      .map((heading) => getComputedStyle(heading).borderTopWidth);
  });

  expect(borders).toEqual(["0px", "1px"]);
});

test("記事の題名に、Markdownのコードを示す記号を表示しない", async ({ page }) => {
  await page.goto(articlePath);

  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "identifier_longer_than_the_screen",
  );
  await expect(page.getByRole("heading", { level: 1 })).not.toContainText("`");
  await expect(page).toHaveTitle(/^[^`]+$/);
});

for (const { language, path, width } of [
  { language: "日本語", path: articlePath, width: 768 },
  { language: "日本語", path: articlePath, width: 1440 },
  { language: "英語", path: `/en${articlePath}`, width: 768 },
  { language: "英語", path: `/en${articlePath}`, width: 1440 },
]) {
  test(`幅${width}pxの画面で、${language}の記事の終わりを本文と同じ幅に収める`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(path);

    const box = (selector: string) =>
      page
        .locator(selector)
        .first()
        .evaluate((element) => {
          const { left, right } = element.getBoundingClientRect();
          return { left, right };
        });
    const [text, author, pager] = await Promise.all([
      box(".article-reading-content > p"),
      box(".post-author"),
      box(".post-pager"),
    ]);

    for (const end of [author, pager]) {
      expect(end.left).toBeCloseTo(text.left, 0);
      expect(end.right).toBeCloseTo(text.right, 0);
    }
  });
}

test("区切り線の直後に見出しが続くときは、罫線を1本だけ引く", async ({ page }) => {
  await page.goto(articlePath);

  const rules = await page.locator(".article-reading-content").evaluate((content) => {
    const heading = content.querySelectorAll(":scope > h2")[1] as HTMLElement;
    const separator = document.createElement("hr");
    heading.before(separator);
    return {
      separator: getComputedStyle(separator).display,
      heading: getComputedStyle(heading).borderTopWidth,
    };
  });

  expect(rules).toEqual({ separator: "none", heading: "1px" });
});

test("見出しの段が下がっても、直後の本文を離さない", async ({ page }) => {
  await page.goto(articlePath);

  const gaps = await page.locator(".article-reading-content").evaluate((content) =>
    ["h2", "h3", "h4"].map((tag) => {
      const heading = document.createElement(tag);
      heading.textContent = "見出し";
      const paragraph = document.createElement("p");
      paragraph.textContent = "本文";
      content.append(heading, paragraph);
      return paragraph.getBoundingClientRect().top - heading.getBoundingClientRect().bottom;
    }),
  );

  expect(gaps).toEqual([...gaps].sort((a, b) => b - a));
});

for (const width of [768, 834]) {
  test(`目次が横に並ばない幅${width}pxでは、本文を題名の罫線と同じ右端まで使う`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(articlePath);

    const rightOf = (selector: string) =>
      page
        .locator(selector)
        .first()
        .evaluate((element) => element.getBoundingClientRect().right);
    const [text, header] = await Promise.all([
      rightOf(".article-reading-content > p"),
      rightOf(".post-article-header"),
    ]);

    expect(text).toBeCloseTo(header, 0);
  });
}

test("広い画面の拡大表示では、枠を画像の幅に合わせる", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(articlePath);
  await page.getByRole("link", { name: "画像を拡大: テスト画像" }).click();

  const dialog = page.getByRole("dialog", { name: "画像を拡大表示" });
  const image = dialog.locator("img");
  await expect(image).toHaveJSProperty("naturalWidth", 500);
  const [frameBox, imageBox, captionBox] = await Promise.all([
    dialog.boundingBox(),
    image.boundingBox(),
    dialog.locator("p").boundingBox(),
  ]);
  if (!frameBox || !imageBox || !captionBox) throw new Error("拡大表示がありません");

  expect(frameBox.width - imageBox.width).toBeLessThan(40);
  expect(captionBox.x).toBeCloseTo(imageBox.x, 0);
});

for (const viewport of [
  { width: 320, height: 480 },
  { width: 1440, height: 500 },
]) {
  test(`幅${viewport.width}px・高さ${viewport.height}pxの拡大表示で、閉じるボタンを枠の外の、画面に入る位置に置く`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto(articlePath);
    await page.getByRole("link", { name: "画像を拡大: テスト画像" }).click();

    const dialog = page.getByRole("dialog", { name: "画像を拡大表示" });
    await expect(dialog.locator("img")).toHaveJSProperty("naturalWidth", 500);
    const close = dialog.getByRole("button", { name: "拡大表示を閉じる" });
    await expect(close).toBeInViewport({ ratio: 1 });
    const [frameBox, closeBox] = await Promise.all([dialog.boundingBox(), close.boundingBox()]);
    if (!frameBox || !closeBox) throw new Error("拡大表示がありません");

    expect(closeBox.y + closeBox.height).toBeLessThanOrEqual(frameBox.y + 1);
    expect(frameBox.y + frameBox.height).toBeLessThanOrEqual(viewport.height);
  });
}

test("コピーのボタンは、横に長いコードの文字を隠さない", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(articlePath);
  const example = page.locator(".article-code-example").first();
  await expect(example.locator(".copy-button")).toBeAttached();

  const { button, code, language } = await example.evaluate((element) => {
    const rect = (selector: string) => {
      const { top, bottom } = element.querySelector(selector)?.getBoundingClientRect() as DOMRect;
      return { top, bottom, center: (top + bottom) / 2 };
    };
    return {
      button: rect(".copy-button"),
      code: rect("pre"),
      language: rect(".article-code-language"),
    };
  });
  expect(button.bottom).toBeLessThanOrEqual(code.top + 0.5);
  expect(Math.abs(button.center - language.center)).toBeLessThanOrEqual(2);
});

test("引用の最後にコードがあるとき、コードの下を文章の上と同じだけ空ける", async ({ page }) => {
  await page.goto(articlePath);
  const quote = page.locator(".prose blockquote").filter({ has: page.locator("pre") });

  const { above, below } = await quote.evaluate((element) => {
    const frame = element.getBoundingClientRect();
    const [text, code] = ["p", "pre"].map(
      (selector) => element.querySelector(selector)?.getBoundingClientRect() as DOMRect,
    );
    return { above: text.top - frame.top, below: frame.bottom - code.bottom };
  });
  expect(Math.abs(above - below)).toBeLessThanOrEqual(1);
});

test("Footerの案内文を、狭い画面で文節の途中から折り返さない", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(articlePath);

  const lines = await page
    .locator(".site-footer__legal p")
    .last()
    .evaluate((element) => {
      const text = element.firstChild as Text;
      const range = document.createRange();
      const start = text.data.indexOf("詳しくは");
      range.setStart(text, start);
      range.setEnd(text, start + "詳しくは".length);
      return range.getClientRects().length;
    });
  expect(lines).toBe(1);
});

for (const tag of ["h2", "h3"]) {
  test(`${tag}から始まる記事で、最初の見出しの上に余分な余白を付けない`, async ({ page }) => {
    await page.goto(articlePath);
    const gap = await page.locator(".article-reading-content").evaluate((content, name) => {
      const heading = document.createElement(name);
      heading.textContent = "最初の見出し";
      content.prepend(heading);
      return heading.getBoundingClientRect().top - content.getBoundingClientRect().top;
    }, tag);
    expect(gap).toBeLessThanOrEqual(0.5);
  });
}

for (const width of [375, 768, 1024, 1280, 1600]) {
  test(`幅${width}pxの画面で、短いコードの枠の右端を本文に揃える`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(articlePath);

    const content = page.locator(".article-reading-content");
    const paragraph = await content.locator(":scope > p").first().boundingBox();
    const code = await content.locator(":scope > .article-code-example pre").first().boundingBox();

    expect(code?.width).toBeCloseTo(paragraph?.width ?? 0, 0);
  });
}

test("本文に収まらないコードの枠は、記事の幅までで止める", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(articlePath);

  const widths = await page.locator(".article-reading-content").evaluate((content) => {
    const code = content.querySelector(":scope > .article-code-example pre > code");
    if (!code) throw new Error("コードがありません");
    code.textContent = "x".repeat(400);
    const frame = code.closest(".article-code-example")?.getBoundingClientRect().width;
    return { frame, article: content.getBoundingClientRect().width };
  });

  expect(widths.frame).toBeCloseTo(widths.article, 0);
});

test("題名が2行になっても、2行目を罫線の左端より左へ出さない", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(articlePath);

  const { header, lines } = await page.locator(".post-title").evaluate((title) => {
    // 固定記事の題名は左へ出す量が小さく、差が誤差に埋もれる。「で始まる題名と同じ量にする
    title.style.setProperty("--title-outdent", "0.15em");
    const range = document.createRange();
    range.selectNodeContents(title);
    return {
      header: title.closest("header")?.getBoundingClientRect().left ?? 0,
      lines: [...range.getClientRects()].map(({ left, top }) => ({ left, top: Math.round(top) })),
    };
  });
  const firstTop = Math.min(...lines.map(({ top }) => top));
  const following = lines.filter(({ top }) => top > firstTop);

  expect(following.length).toBeGreaterThan(0);
  expect(Math.min(...following.map(({ left }) => left))).toBeGreaterThanOrEqual(header - 0.5);
});

test("Tagの題名が2行になっても、1行目の字と2行目の左端を罫線に揃える", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/tags/Astro");

  const { left, outdent, lines } = await page.locator(".page-hero__title").evaluate((title) => {
    const text = title.querySelector(".page-hero__title-mask > span");
    if (!text) throw new Error("題名がありません");
    text.textContent = "Posts Posts Posts Posts";
    title.style.setProperty("--title-outdent", "0.15em");
    const range = document.createRange();
    range.selectNodeContents(text);
    return {
      left: title.closest(".page-hero__content")?.getBoundingClientRect().left ?? 0,
      outdent: Number.parseFloat(getComputedStyle(title).fontSize) * 0.15,
      lines: [...range.getClientRects()].map((rect) => rect.left),
    };
  });

  expect(lines.length).toBeGreaterThan(1);
  expect(lines[0]).toBeCloseTo(left - outdent, 0);
  for (const line of lines.slice(1)) expect(line).toBeCloseTo(left, 0);
});

test("リンクの中や小さい見出しでも、見出しの中のコードには枠を付けない", async ({ page }) => {
  await page.goto(articlePath);

  const borders = await page.locator(".article-reading-content").evaluate((content) =>
    ['<h2><a href="#x"><code>a</code></a></h2>', "<h5><code>b</code></h5>"].map((html) => {
      content.insertAdjacentHTML("beforeend", html);
      const code = content.lastElementChild?.querySelector("code");
      return code && getComputedStyle(code).borderTopWidth;
    }),
  );

  expect(borders).toEqual(["0px", "0px"]);
});

test("見出しの中のコードには枠を付けず、文中のコードは行ごとに枠を閉じる", async ({ page }) => {
  await page.goto(articlePath);

  const content = page.locator(".article-reading-content");
  await expect(content.locator("h4 > code")).toHaveCSS("border-top-width", "0px");
  await expect(content.locator("h4 > code")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(content.locator("p > code").first()).toHaveCSS("box-decoration-break", "clone");
});
