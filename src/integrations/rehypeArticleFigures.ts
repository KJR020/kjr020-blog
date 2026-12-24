import { type Locale, manuscriptLocaleOf } from "../i18n/locale.ts";
import { messages } from "../i18n/messages.ts";

type HastProperties = Record<string, unknown>;

type HastNode = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: HastProperties;
  children?: HastNode[];
};

function isWhitespace(node: HastNode): boolean {
  return node.type === "text" && (node.value?.trim() ?? "") === "";
}

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/**
 * 画像だけ、または画像と強調（`*キャプション*`）だけの段落をfigureへ変換する。
 * ほかの内容を含む段落は対象外としてnullを返す。
 */
function createFigure(paragraph: HastNode, locale: Locale): HastNode | null {
  const children = paragraph.children?.filter((child) => !isWhitespace(child)) ?? [];
  const [image, caption] = children;

  if (paragraph.tagName !== "p" || image?.tagName !== "img") return null;
  if (children.length > 2 || (caption && caption.tagName !== "em")) return null;

  const src = asText(image.properties?.src);
  if (!src) return null;

  const alt = asText(image.properties?.alt);
  const figureChildren: HastNode[] = [
    {
      type: "element",
      tagName: "a",
      properties: {
        href: src,
        className: ["article-image-trigger"],
        ariaLabel: messages[locale].article.enlargeImage(alt),
        "data-article-image-trigger": "",
      },
      children: [image],
    },
  ];

  if (caption) {
    figureChildren.push({
      type: "element",
      tagName: "figcaption",
      properties: {},
      children: [
        {
          type: "element",
          tagName: "p",
          properties: {},
          children: caption.children ?? [],
        },
      ],
    });
  }

  return {
    type: "element",
    tagName: "figure",
    properties: { className: ["article-figure"] },
    children: figureChildren,
  };
}

function transformChildren(node: HastNode, locale: Locale): void {
  if (!node.children) return;

  node.children = node.children.map((child) => {
    const figure = createFigure(child, locale);
    if (figure) return figure;

    transformChildren(child, locale);
    return child;
  });
}

/**
 * 記事内の画像を、拡大表示のリンクとキャプションを持つfigureへ変換するrehypeプラグイン。
 *
 * Markdownでは画像の直後に強調を書くだけでキャプションを付けられるようにする。
 * 英語の原稿(`*.en.md`)では、拡大表示のリンクの名前を英語にする。
 */
export function rehypeArticleFigures() {
  return (tree: HastNode, file: { path?: string }): void => {
    transformChildren(tree, manuscriptLocaleOf(file.path));
  };
}
