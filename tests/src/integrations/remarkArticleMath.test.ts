import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRemarkPlugins } from "../../../astro.config.mjs";

async function render(markdown: string) {
  const processor = await createMarkdownProcessor({
    remarkPlugins: createRemarkPlugins({ linkCardFetchMode: "offline" }),
    // コードを扱わないため、読み込みに時間のかかる色分けを省く
    syntaxHighlight: false,
  });
  const { code, metadata } = await processor.render(markdown);
  const article = document.createElement("article");
  article.innerHTML = code;
  return { article, frontmatter: metadata.frontmatter };
}

describe("remarkArticleMath", () => {
  describe("独立した行の式", () => {
    it.each([
      ["1行で書いた場合", "本文\n\n$$y = \\frac{1}{2}$$\n\n続き"],
      ["複数行で書いた場合", "本文\n\n$$\ny = \\frac{1}{2}\n$$\n\n続き"],
      ["箇条書きの中に書いた場合", "- 項目\n\n  $$y = \\frac{1}{2}$$"],
      ["補足の囲みの本文に書いた場合", "> [!note]\n> $$y = \\frac{1}{2}$$"],
    ])("%s、段落とは別の枠に描く", async (_case, markdown) => {
      const { article } = await render(markdown);

      const box = article.querySelector(".article-math");
      expect(box?.closest("p")).toBeNull();
      expect(box?.querySelector("math[display='block'] mfrac")).not.toBeNull();
    });

    it("サイト内検索の対象から外す", async () => {
      const { article } = await render("$$y = x$$");

      expect(article.querySelector(".article-math")).toHaveAttribute("data-pagefind-ignore");
    });

    it("収まらない式をキーボードでも横に動かせるよう、枠がフォーカスを受け取る", async () => {
      const { article } = await render("$$y = x$$");

      expect(article.querySelector(".article-math")).toHaveAttribute("tabindex", "0");
    });
  });

  describe("文の途中の式", () => {
    it.each([
      ["$で囲んだ場合", "決定係数$R_i^2$は1以下になる"],
      ["$$で囲んだ場合", "決定係数$$R_i^2$$は1以下になる"],
    ])("%s、段落の中に描く", async (_case, markdown) => {
      const { article } = await render(markdown);

      expect(article.querySelector("p > .katex msubsup")).not.toBeNull();
      expect(article.querySelector(".article-math")).toBeNull();
    });

    it("検索と読み上げに使う文字は、TeXの記号を含まず、1回だけ現れる", async () => {
      const { article } = await render("決定係数$R_i^2$は1以下になる");

      const paragraph = article.querySelector("p");
      const visual = paragraph?.querySelector("[aria-hidden='true']");
      expect(visual).toHaveAttribute("data-pagefind-ignore");
      visual?.remove();
      expect(paragraph?.textContent).toBe("決定係数Ri2は1以下になる");
    });
  });

  describe("frontmatter.hasMath", () => {
    it.each([
      ["独立した行の式がある場合、trueになる", "$$y = x$$", true],
      ["文の途中の式がある場合、trueになる", "変数$x$", true],
      ["数式がない場合、値を持たない", "`$HOME`と\\$5", undefined],
    ])("%s", async (_case, markdown, expected) => {
      expect((await render(markdown)).frontmatter.hasMath).toBe(expected);
    });
  });

  it("\\$と書いた金額は、数式にせず$のまま残す", async () => {
    const { article } = await render("入力は\\$5、出力は\\$25です");

    expect(article.querySelector(".katex")).toBeNull();
    expect(article).toHaveTextContent("入力は$5、出力は$25です");
  });

  describe("数式として読めない原稿", () => {
    beforeEach(() => {
      // Astroは、変換を止めたエラーをconsole.errorにも出す
      vi.spyOn(console, "error").mockImplementation(() => {});
    });
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it.each([
      ["金額の$が2つあり、間が和文の場合", "入力は$5、出力は$25です", "$5、出力は$"],
      ["金額の$が2つあり、間が英文の場合", "It costs $5 for input and $25", "$5 for input and $"],
      ["金額の$が2つあり、間が記号だけの場合", "料金は$5/$25です", "$5/$"],
      ["閉じる$の後ろに文字が続く場合", "`HOME`は$HOMEと$PATHで参照する", "$HOMEと$"],
      ["閉じる$$がない場合", "$$\ny = x\n\n続きの本文", "続きの本文"],
      ["TeXにない命令がある場合", "$$\\unknown{x}$$", "\\unknown{x}"],
      ["見出しに数式がある場合", "## 決定係数$R^2$とは", "$R^2$"],
    ])("%s、該当箇所を示して変換を止める", async (_case, markdown, written) => {
      await expect(render(markdown)).rejects.toThrow(written);
    });
  });
});
