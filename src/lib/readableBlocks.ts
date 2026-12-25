export type ReadableBlock = {
  element: HTMLElement;
  text: string;
};

const BLOCK_SELECTOR = "h2, h3, h4, p, li";
/** 「参考」の見出し。リンクの一覧なので、ここから後ろは読まない */
const REFERENCES_HEADING = "参考";
/** 耳で聞いても伝わりにくい部分と、本文ではない部分 */
const SKIPPED_ANCESTORS = "figure, pre, table, [data-footnotes], [class*='rlc-']";
const SKIPPED_DESCENDANTS = "sup, ul, ol, svg, button, .article-math, [aria-hidden='true']";
/** リンクカードにならなかった、URLだけの段落 */
const BARE_URL = /^https?:\/\/\S+$/;

/** 記事本文から、読み上げる段落・見出し・箇条書きを表示順に集める。 */
export function collectReadableBlocks(root: ParentNode): ReadableBlock[] {
  const blocks = Array.from(root.querySelectorAll<HTMLElement>(BLOCK_SELECTOR))
    // 項目の中に段落があるときは、段落のほうを読む
    .filter(
      (element) => !element.closest(SKIPPED_ANCESTORS) && !element.querySelector(":scope > p"),
    )
    .map((element) => ({ element, text: readableText(element) }))
    .filter(({ text }) => text !== "" && !BARE_URL.test(text));

  const referencesIndex = blocks.findIndex(
    ({ element, text }) => element.matches("h2") && text === REFERENCES_HEADING,
  );
  if (referencesIndex >= 0) blocks.splice(referencesIndex);

  // 後ろに読む本文がない見出しは読まない
  while (blocks.at(-1)?.element.matches("h2, h3, h4")) blocks.pop();
  return blocks;
}

function readableText(element: HTMLElement): string {
  const clone = element.cloneNode(true) as HTMLElement;
  for (const skipped of clone.querySelectorAll(SKIPPED_DESCENDANTS)) skipped.remove();
  return (clone.textContent ?? "").replace(/\s+/g, " ").trim();
}
