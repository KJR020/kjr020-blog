import { expect, test } from "playwright/test";

const mathPath = "/posts/__test/math";

for (const width of [320, 390, 1024]) {
  test(`${width}pxで、収まらない式は本文の幅の中だけで動き、右端まで読める`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(mathPath);
    await page.evaluate(() => document.fonts.ready);

    const paragraph = page.locator(".article-reading-content > p").first();
    const paragraphBox = await paragraph.boundingBox();
    const formula = page.locator(".article-math").filter({ hasText: "log" });
    const edges = await formula.evaluate((frame) => {
      const { left, right } = frame.getBoundingClientRect();
      const lastPart = frame.querySelector(".katex-html")?.lastElementChild;
      const hiddenWidth = (lastPart?.getBoundingClientRect().right ?? 0) - right;
      frame.scrollTo({ left: frame.scrollWidth, behavior: "instant" });
      const remainingWidth = (lastPart?.getBoundingClientRect().right ?? 0) - right;
      return { left, right, hiddenWidth, remainingWidth };
    });

    expect(edges.left).toBeCloseTo(paragraphBox?.x ?? 0, 0);
    expect(edges.right).toBeLessThanOrEqual(width);
    expect(edges.hiddenWidth).toBeGreaterThan(0);
    expect(edges.remainingWidth).toBeLessThanOrEqual(1);
  });
}

test("独立した行の式を、本文の左端から描く", async ({ page }) => {
  await page.goto(mathPath);

  const paragraph = page.locator(".article-reading-content > p").first();
  const firstPart = page.locator(".article-math .katex-html > :first-child").first();
  const [paragraphBox, firstPartBox] = await Promise.all([
    paragraph.boundingBox(),
    firstPart.boundingBox(),
  ]);

  expect(firstPartBox?.x).toBeCloseTo(paragraphBox?.x ?? 0, 0);
});

test("式の文字は本文の1.21倍にし、式の中の和文は本文と同じ書体と大きさにする", async ({ page }) => {
  await page.goto(mathPath);

  const fontOf = (element: Element) => {
    const { fontFamily, fontSize } = getComputedStyle(element);
    return { family: fontFamily, size: Number.parseFloat(fontSize) };
  };
  const formula = page.locator(".katex-html").filter({ hasText: "適合率" });
  const [body, symbols, japanese] = await Promise.all([
    page.locator(".article-reading-content > p").first().evaluate(fontOf),
    formula.evaluate(fontOf),
    formula.getByText("適合率", { exact: true }).evaluate(fontOf),
  ]);

  expect(symbols.family).toContain("KaTeX_Main");
  expect(symbols.size / body.size).toBeCloseTo(1.21, 2);
  expect(japanese.family).toBe(body.family);
  expect(japanese.size).toBeCloseTo(body.size, 1);
});

test("数式のCSSと書体を、数式のある記事でだけ読み込む", async ({ page }) => {
  const findMathFonts = () =>
    page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts]
        .filter(({ family }) => family.includes("KaTeX"))
        .map(({ family, status }) => `${family}: ${status}`);
    });

  await page.goto("/posts/__test/article");
  expect(await findMathFonts()).toEqual([]);

  await page.goto(mathPath);
  expect(await findMathFonts()).toContain("KaTeX_Main: loaded");
});

test("サイト内検索の索引に、文の途中の式を1回だけ入れ、TeXの記号と独立した行の式を入れない", async ({
  page,
}) => {
  await page.goto("/__test/home");

  const indexedText = await page.evaluate(async () => {
    const pagefindUrl = "/pagefind/pagefind.js";
    const pagefind = await import(/* @vite-ignore */ pagefindUrl);
    const search = await pagefind.search("数式検証用");
    const results: { url: string; content: string }[] = await Promise.all(
      search.results.map((result: { data: () => Promise<unknown> }) => result.data()),
    );
    return results.find(({ url }) => url === "/posts/__test/math/")?.content;
  });

  expect(indexedText).toContain("決定係数Ri2は、説明変数xiを残りの変数で");
  expect(indexedText).not.toMatch(/[\\^{}]/);
  expect(indexedText).not.toContain("VIF");
});

test("式番号は記事の先頭から脚注まで順に増え、枠に収まらない式とも重ならない", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(mathPath);
  await page.evaluate(() => document.fonts.ready);

  const numbered = page.locator(".article-math").filter({ has: page.locator(".katex-tag") });
  const layouts = await numbered.evaluateAll((frames) =>
    frames.map((frame) => {
      const formulaEnd = frame.querySelector(".katex-base:nth-last-child(2)");
      const number = frame.querySelector(".katex-tag");
      return {
        scrolls: frame.scrollWidth > frame.clientWidth,
        gap:
          (number?.getBoundingClientRect().left ?? Number.NaN) -
          (formulaEnd?.getBoundingClientRect().right ?? Number.NaN),
      };
    }),
  );
  expect(layouts.map(({ scrolls }) => scrolls)).toEqual([false, true, false]);
  for (const { gap } of layouts) expect(gap).toBeGreaterThan(0);

  // CSSが生成した番号はDOMから読めない。見た目用のHTMLも支援技術に渡し、そこに届く文字で確かめる
  await numbered.locator(".katex-html").evaluateAll((parts) => {
    for (const part of parts) part.removeAttribute("aria-hidden");
  });
  const session = await page.context().newCDPSession(page);
  const { nodes } = await session.send("Accessibility.getFullAXTree");
  const texts = new Map(nodes.map(({ nodeId, name }) => [nodeId, String(name?.value ?? "")]));
  const numbers = nodes
    .map(({ childIds }) => (childIds ?? []).map((id) => texts.get(id)).join(""))
    .filter((text) => /^\(\d+\)$/.test(text));
  expect(numbers.toSorted()).toEqual(["(1)", "(1)", "(2)", "(2)", "(3)", "(3)"]);
});

test("脚注のプレビューは、式を形を保って見せ、読み上げる説明には1回だけ入れる", async ({
  page,
}) => {
  await page.goto(mathPath);

  const reference = page.locator(".prose [data-footnote-ref]");
  await expect(reference).toHaveAccessibleDescription(/比率1 2を使う式です z = 1 2 y$/);

  await reference.focus();
  const fractions = page.locator(".footnote-preview .katex-html .frac-line");
  await expect(fractions).toHaveCount(2);
  await expect(fractions.first()).toBeVisible();
});

test("文の途中の長い式は、画面の端で切れず、途中で折り返す", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto(mathPath);
  await page.evaluate(() => document.fonts.ready);

  const paragraph = page.locator("p").filter({ hasText: "とまとめて書きます" });
  const hiddenWidth = await paragraph.evaluate((element) => {
    const parts = [...element.querySelectorAll(".katex-html *")];
    const formulaEnd = Math.max(...parts.map((part) => part.getBoundingClientRect().right));
    return formulaEnd - element.getBoundingClientRect().right;
  });

  expect(hiddenWidth).toBeLessThanOrEqual(1);
});

test("拡大した画像の説明では、式を数式として1回だけ描き、ほかは文字だけにする", async ({
  page,
}) => {
  await page.goto(mathPath);
  await page.locator("[data-article-image-trigger]").click();

  const caption = page.locator("[data-article-image-dialog-caption]");
  await expect(caption.locator(".katex-html")).toBeVisible();
  await expect(caption.locator("math")).toHaveCount(1);
  await expect(caption).toContainText(/^列xの変数.*の分布。出典はテスト用のページ$/);
  await expect(caption.locator(":not(.katex, .katex *)")).toHaveCount(0);
});
