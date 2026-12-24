import { manuscriptLocaleOf } from "../i18n/locale.ts";
import { messages } from "../i18n/messages.ts";

type HastNode = {
  type: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

/** remark-rehypeが脚注の見出しに付けるid */
const FOOTNOTE_LABEL_ID = "footnote-label";

function findById(node: HastNode, id: string): HastNode | undefined {
  if (node.properties?.id === id) return node;
  for (const child of node.children ?? []) {
    const found = findById(child, id);
    if (found) return found;
  }
  return undefined;
}

/**
 * 英語の原稿(`*.en.md`)で、脚注の見出しを英語にするrehypeプラグイン。
 *
 * remark-rehypeの`footnoteLabel`はすべての原稿で共通のため、変換した後に書き換える。
 */
export function rehypeFootnoteLabel() {
  return (tree: HastNode, file: { path?: string }): void => {
    const locale = manuscriptLocaleOf(file.path);
    if (locale === "ja") return;

    const label = findById(tree, FOOTNOTE_LABEL_ID);
    if (label) label.children = [{ type: "text", value: messages[locale].article.footnotes }];
  };
}
