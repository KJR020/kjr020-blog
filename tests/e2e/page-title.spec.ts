import { expect, type Locator, test } from "playwright/test";

const texts = [
  {
    name: "画面に収まらない識別子を含む記事の題名",
    path: "/posts/__test/article",
    selector: "h1",
    widths: [320, 360, 375, 390, 414],
  },
  {
    name: "画面に収まらない識別子を含む英語の記事の題名",
    path: "/en/posts/__test/article",
    selector: "h1",
    widths: [320, 360, 375, 390, 414],
  },
  {
    name: "画面に収まらない識別子を題名に含む記事の説明文",
    path: "/posts/__test/article",
    selector: ".post-lead",
    widths: [320, 360, 375, 390, 414],
  },
  {
    name: "画面に収まらないタグ名",
    path: "/__test/tags/ソフトウェアエンジニアリング",
    selector: "h1",
    widths: [320, 360, 375, 390, 414],
  },
  {
    name: "画面には収まるが、くりの手前には収まらないタグ名",
    path: "/__test/tags/アーキテクチャ",
    selector: "h1",
    widths: [320, 360, 375],
  },
];

/** 画面の外へ出るか、切り取られるか、ほかの要素に隠れて見えない文字を、つなげて返す */
function findHiddenCharacters(target: Locator) {
  return target.evaluate((element) => {
    const textNodes = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let hiddenCharacters = "";

    while (textNodes.nextNode()) {
      const textNode = textNodes.currentNode as Text;
      for (const { 0: character, index } of textNode.data.matchAll(/\S/g)) {
        range.setStart(textNode, index);
        range.setEnd(textNode, index + 1);
        const { left, right, top, bottom } = range.getBoundingClientRect();
        const isVisible = [left + 1, right - 1].every((x) =>
          element.contains(document.elementFromPoint(x, (top + bottom) / 2)),
        );
        if (!isVisible) hiddenCharacters += character;
      }
    }

    return hiddenCharacters;
  });
}

test.skip(({ isMobile }) => !isMobile, "スマートフォンの幅だけを確かめる");

for (const { name, path, selector, widths } of texts) {
  test.describe(name, () => {
    for (const width of widths) {
      test(`幅${width}pxの画面で、すべての文字が見える`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        // 題名は下から送り出されるため、動きを止めて最後の位置で確かめる
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto(path);

        expect(await findHiddenCharacters(page.locator(selector))).toBe("");
      });
    }
  });
}

/** 題名の文字の大きさと行数 */
function measureTitle(title: Locator) {
  return title.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const fontSize = Number.parseFloat(getComputedStyle(element).fontSize);
    const lineTops: number[] = [];
    for (const { top } of range.getClientRects()) {
      if (!lineTops.some((lineTop) => Math.abs(lineTop - top) < fontSize / 2)) lineTops.push(top);
    }
    return { fontSize, lineCount: lineTops.length };
  });
}

test.describe("題名の大きさ", () => {
  for (const tag of ["ソフトウェアエンジニアリング", "アーキテクチャ"]) {
    for (const width of [320, 375, 414]) {
      test(`幅${width}pxの画面で、タグ名「${tag}」は1行に収まる`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        // 題名は下から送り出されるため、動きを止めて最後の位置で測る
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto(`/__test/tags/${tag}`);

        expect((await measureTitle(page.locator("h1"))).lineCount).toBe(1);
      });
    }
  }

  test("3行に収まらない記事の題名は、下限の21.8pxまで縮む", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/posts/__test/article");

    expect((await measureTitle(page.locator("h1"))).fontSize).toBeCloseTo(21.8, 1);
  });
});

test("404とプライバシーポリシーの見出しを、仕様で決めた太さで表示する", async ({ page }) => {
  await page.goto("/__test/404");
  await expect(page.locator("h1")).toHaveCSS("font-weight", "900");

  await page.goto("/privacy");
  await expect(page.locator(".policy-section h2").first()).toHaveCSS("font-weight", "800");
});

test("狭い画面では、プライバシーポリシーの見出しを20pxにする", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/privacy");
  await expect(page.locator(".policy-section h2").first()).toHaveCSS("font-size", "20px");
});
