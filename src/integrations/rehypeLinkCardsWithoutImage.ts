import type { HastNode } from "./hast.ts";

const LINK_CARD = '<a class="rlc-container"';
const LINK_CARD_IMAGE = "rlc-image-container";

/**
 * 画像のないリンクカードへ、`rlc-container--text`を付けるrehypeプラグイン。
 *
 * 表示の途中では、画像がないカードと、画像のHTMLがまだ届いていないカードをCSSで区別できない。
 * remark-link-cardがカードをHTMLの文字列で出力するため、文字列のまま書き換える。
 */
export function rehypeLinkCardsWithoutImage() {
  return (tree: HastNode): void => {
    markCards(tree);
  };
}

function markCards(node: HastNode): void {
  if (node.type === "raw" && node.value && !node.value.includes(LINK_CARD_IMAGE)) {
    node.value = node.value.replace(LINK_CARD, '<a class="rlc-container rlc-container--text"');
  }
  node.children?.forEach(markCards);
}
