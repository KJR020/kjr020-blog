import type { HastNode } from "./hast.ts";

/**
 * 記事の表を、横にスクロールする枠で包むrehypeプラグイン。
 *
 * 表そのものをスクロールさせると、`display`を`block`に変える必要があり、列を表の幅まで広げられない。
 * 外側の枠は、スクロールの位置を示す線を置く場所になる。
 */
export function rehypeArticleTables() {
  return (tree: HastNode): void => {
    wrapTables(tree);
  };
}

function wrapTables(node: HastNode): void {
  if (!node.children) return;
  node.children = node.children.map((child) =>
    child.tagName === "table"
      ? createFrame("article-table", createFrame("article-table__scroll", child))
      : child,
  );
  // 包んだ表の中へは進まない。Markdownの表は、中に表を持たない
  for (const child of node.children) {
    if (child.properties?.className !== "article-table") wrapTables(child);
  }
}

function createFrame(className: string, child: HastNode): HastNode {
  return { type: "element", tagName: "div", properties: { className }, children: [child] };
}
