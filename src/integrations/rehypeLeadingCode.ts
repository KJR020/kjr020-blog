import type { HastNode } from "./hast.ts";

/** 文章を直接入れる要素。先頭が段落の左端に来る */
const TEXT_BLOCKS = new Set(["p", "li", "td", "th", "dt", "dd", "h2", "h3", "h4", "h5", "h6"]);

/**
 * 段落、項目、見出し、表のセルの先頭にある文中のコードへ、`leading-code`を付けるrehypeプラグイン。
 *
 * 文中のコードは前後を空けて置く。先頭でも空けると、ほかの行より左端が内側に入って見えるため、
 * 先頭かどうかをCSSで見分けられるようにする。CSSの`:first-child`は、前に文字があっても当てはまる。
 */
export function rehypeLeadingCode() {
  return (tree: HastNode): void => {
    markLeadingCode(tree);
  };
}

function markLeadingCode(node: HastNode): void {
  if (node.tagName && TEXT_BLOCKS.has(node.tagName)) {
    const first = node.children?.find((child) => child.type !== "text" || child.value?.trim());
    if (first?.tagName === "code") {
      first.properties = { ...first.properties, className: ["leading-code"] };
    }
  }
  node.children?.forEach(markLeadingCode);
}
