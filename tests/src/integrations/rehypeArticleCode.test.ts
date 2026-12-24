import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import { describe, expect, it } from "vitest";
import { rehypeArticleCode } from "@/integrations/rehypeArticleCode";

async function render(markdown: string, path = "posts/aws/iam.md"): Promise<HTMLElement> {
  const processor = await createMarkdownProcessor({
    syntaxHighlight: { type: "shiki", excludeLangs: ["mermaid"] },
    rehypePlugins: [rehypeArticleCode],
  });
  const article = document.createElement("article");
  const fileURL = new URL(path, "file:///");
  article.innerHTML = (await processor.render(markdown, { fileURL })).code;
  return article;
}

describe("rehypeArticleCode", () => {
  it("コードブロックを、言語名とコピー結果の通知欄を持つ枠で包む", async () => {
    const article = await render("```ts\nconst answer = 42;\n```");

    const example = article.querySelector(":scope > .article-code-example");
    const language = example?.querySelector(":scope > .article-code-language");
    const status = example?.querySelector(":scope > [data-copy-status]");
    expect(language).toHaveTextContent("TypeScript");
    expect(language).toHaveAttribute("aria-label", "コードの言語");
    // サイト内検索の抜粋に、本文ではない言語名を混ぜない
    expect(language).toHaveAttribute("data-pagefind-ignore");
    expect(example?.querySelector(":scope > .code-block-wrapper > pre")).toHaveTextContent(
      "const answer = 42;",
    );
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(status).toBeEmptyDOMElement();
  });

  it("表示名を決めていない言語は、指定された名前のまま表示する", async () => {
    const article = await render("```python\nprint(42)\n```");

    expect(article.querySelector(".article-code-language")).toHaveTextContent("python");
  });

  it("英語の原稿では、言語名に付ける説明を英語にする", async () => {
    const article = await render("```ts\nconst answer = 42;\n```", "posts/aws/iam.en.md");

    expect(article.querySelector(".article-code-language")).toHaveAttribute(
      "aria-label",
      "Code language",
    );
  });

  it("箇条書きの中のコードブロックも包む", async () => {
    const article = await render("- 手順\n\n  ```bash\n  pnpm test\n  ```");

    expect(article.querySelector("li > .article-code-example")).toHaveTextContent("Bash");
  });

  it("図に変換するコードは包まない", async () => {
    const article = await render("```mermaid\nflowchart LR\n```");

    expect(article.querySelector(".article-code-example")).toBeNull();
    expect(article.querySelector("pre > code.language-mermaid")).not.toBeNull();
  });
});
