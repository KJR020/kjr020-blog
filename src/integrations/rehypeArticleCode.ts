import { type Locale, manuscriptLocaleOf } from "../i18n/locale.ts";
import { messages } from "../i18n/messages.ts";
import type { HastNode } from "./hast.ts";

const LANGUAGE_NAMES: Readonly<Record<string, string>> = {
  astro: "Astro",
  bash: "Bash",
  c: "C",
  css: "CSS",
  html: "HTML",
  javascript: "JavaScript",
  js: "JavaScript",
  json: "JSON",
  markdown: "Markdown",
  plaintext: "Text",
  python: "Python",
  shell: "Shell",
  terraform: "Terraform",
  text: "Text",
  ts: "TypeScript",
  tsx: "TSX",
  typescript: "TypeScript",
  vue: "Vue",
  yaml: "YAML",
  yml: "YAML",
};

function element(tagName: string, properties: HastNode["properties"], children: HastNode[] = []) {
  return { type: "element", tagName, properties, children } satisfies HastNode;
}

function createCodeExample(pre: HastNode, language: string, locale: Locale): HastNode {
  const languageName = LANGUAGE_NAMES[language.toLowerCase()] ?? language;

  return element("div", { className: ["article-code-example"] }, [
    element(
      "span",
      {
        className: ["article-code-language"],
        ariaLabel: messages[locale].article.codeLanguage,
        // サイト内検索の対象を、記事の本文とコードに限る
        "data-pagefind-ignore": "",
      },
      [{ type: "text", value: languageName }],
    ),
    element("div", { className: ["code-block-wrapper"] }, [pre]),
    element("p", { className: ["copy-status"], "data-copy-status": "", ariaLive: "polite" }),
  ]);
}

function wrapCodeBlocks(node: HastNode, locale: Locale): void {
  node.children = node.children?.map((child) => {
    // Shikiがハイライトしたコードだけが言語名を持つ
    const language = child.tagName === "pre" && child.properties?.dataLanguage;
    if (typeof language === "string") return createCodeExample(child, language, locale);

    wrapCodeBlocks(child, locale);
    return child;
  });
}

/**
 * 記事内のコードブロックを、言語名とコピー結果の通知欄を持つ枠で包むrehypeプラグイン。
 *
 * ブラウザで包むと、記事を表示した後に言語名の高さだけ後ろの内容が動くため、ビルド時に包む。
 * コピーボタンはJavaScriptが動く環境でだけ使えるため、`enhanceArticleCodeBlocks`が追加する。
 * 英語の原稿(`*.en.md`)では、言語名に付ける説明を英語にする。
 */
export function rehypeArticleCode() {
  return (tree: HastNode, file: { path?: string }): void => {
    wrapCodeBlocks(tree, manuscriptLocaleOf(file.path));
  };
}
