import { describe, expect, it } from "vitest";
import { rehypeFootnoteLabel } from "@/integrations/rehypeFootnoteLabel";

/** 本文の見出しと、remark-rehypeが作る脚注の見出しを1つずつ持つ記事 */
function createArticle() {
  const heading = (id: string, text: string) => ({
    type: "element",
    tagName: "h2",
    properties: { id },
    children: [{ type: "text", value: text }],
  });
  const footnotes = {
    type: "element",
    tagName: "section",
    properties: { dataFootnotes: true },
    children: [heading("footnote-label", "脚注")],
  };
  return { type: "root", children: [heading("overview", "概要"), footnotes] };
}

describe(rehypeFootnoteLabel, () => {
  it.each([
    { path: "content/posts/aws/iam.en.md", label: "Footnotes" },
    { path: "content/posts/aws/iam.md", label: "脚注" },
  ])("$path では、脚注の見出しだけが「$label」になる", ({ path, label }) => {
    const article = createArticle();

    rehypeFootnoteLabel()(article, { path });

    expect(article).toMatchObject({
      children: [
        { children: [{ value: "概要" }] },
        { children: [{ children: [{ value: label }] }] },
      ],
    });
  });
});
