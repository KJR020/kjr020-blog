import { expect, type Locator, test } from "playwright/test";

const texts = [
  {
    name: "画面に収まらない識別子を含む記事の題名",
    path: "/posts/__test/article",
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
