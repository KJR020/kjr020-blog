type MdastNode = {
  type: string;
  data?: object;
  children?: MdastNode[];
};

/** remark-link-cardは、`data`を持つ段落を処理しない */
function excludeFromLinkCards(node: MdastNode): void {
  if (node.type === "paragraph") node.data ??= {};
  node.children?.forEach(excludeFromLinkCards);
}

/**
 * 箇条書きや引用などの中の段落を、リンクカードの対象から外す。remark-link-cardの前に実行する。
 *
 * remark-link-cardは、入れ子の段落を置き換えるときも、親の中での番号を記事の直下の番号として使う。
 * そのため、URLの段落ではなく、記事の冒頭など関係のない部分がカードで上書きされて消える。
 * 上流のIssue: https://github.com/gladevise/remark-link-card/issues/18
 */
export function remarkSkipNestedLinkCards() {
  return (tree: MdastNode): void => {
    for (const block of tree.children ?? []) {
      block.children?.forEach(excludeFromLinkCards);
    }
  };
}
