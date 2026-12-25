import { describe, expect, it } from "vitest";
import { collectReadableBlocks } from "@/lib/readableBlocks";

function readTexts(html: string): string[] {
  const root = document.createElement("div");
  root.innerHTML = html;
  return collectReadableBlocks(root).map(({ text }) => text);
}

describe("collectReadableBlocks", () => {
  it("見出し、段落、箇条書きを表示順に集める", () => {
    expect(
      readTexts(
        "<h2>見出し</h2><p>段落\n  の文。</p><ul><li>項目<ul><li>子の項目</li></ul></li></ul>",
      ),
    ).toEqual(["見出し", "段落 の文。", "項目", "子の項目"]);
  });

  it("項目の中に段落があるときは、1回だけ読む", () => {
    expect(readTexts("<ul><li><p>項目</p></li></ul>")).toEqual(["項目"]);
  });

  it("図、コード、表、脚注を読まない", () => {
    expect(
      readTexts(`
        <p>本文<sup><a data-footnote-ref>1</a></sup>。</p>
        <figure><figcaption><p>図の説明</p></figcaption></figure>
        <pre><code><p>code</p></code></pre>
        <table><tbody><tr><td><p>表</p></td></tr></tbody></table>
        <section data-footnotes><h2>脚注</h2><ol><li><p>注</p></li></ol></section>`),
    ).toEqual(["本文。"]);
  });

  it("文の途中の数式は、見た目のために重ねた文字を除いて1回だけ読み、独立した行の式は読まない", () => {
    const formula =
      '<span class="katex"><math><mi>x</mi></math><span aria-hidden="true">x</span></span>';
    expect(
      readTexts(`
        <p>変数${formula}の値。</p>
        <ul><li>項目<div class="article-math">${formula}</div></li></ul>`),
    ).toEqual(["変数xの値。", "項目"]);
  });

  it("URLだけの段落を読まない", () => {
    expect(readTexts("<p>本文</p><p><a>https://example.com/a</a></p>")).toEqual(["本文"]);
  });

  it("後ろに本文がない見出しを読まない", () => {
    expect(readTexts("<p>本文</p><h2>関連リンク</h2><p><a class='rlc-container'></a></p>")).toEqual(
      ["本文"],
    );
  });

  it("参考の見出しから後ろを読まない", () => {
    expect(readTexts("<p>本文</p><h2>参考</h2><ul><li>論文</li></ul>")).toEqual(["本文"]);
  });
});
