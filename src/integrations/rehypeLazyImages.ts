import type { HastNode } from "./hast.ts";

/** remark-link-cardは、カードを要素ではなくHTMLの文字列で出力する。faviconは、最初の画像として数えない */
const RAW_IMAGE = /<img (?!class="rlc-favicon")/;

function hasImage(node: HastNode): boolean {
  return node.tagName === "img" || (node.type === "raw" && RAW_IMAGE.test(node.value ?? ""));
}

function loadLazily(node: HastNode): void {
  if (node.tagName === "img") {
    node.properties = { ...node.properties, loading: "lazy" };
  } else if (node.type === "raw") {
    node.value = node.value?.replaceAll("<img ", '<img loading="lazy" ');
  }
}

function flatten(node: HastNode): HastNode[] {
  return [node, ...(node.children ?? []).flatMap(flatten)];
}

/**
 * 記事の最初の画像より後ろにある画像を、画面に近づくまで読み込まないようにするrehypeプラグイン。
 *
 * 最初の画像は開いた直後の画面に入ることがあり、遅らせると表示が遅くなるため、そのままにする。
 * リンクカードは1枚をひとまとまりとして扱い、画像とfaviconの読み込み方を揃える。
 */
export function rehypeLazyImages() {
  return (tree: HastNode): void => {
    const nodes = flatten(tree);
    const first = nodes.findIndex(hasImage);
    if (first === -1) return;
    nodes.slice(first + 1).forEach(loadLazily);
  };
}
