import { describe, expect, it } from "vitest";
import { findReadAloudTexts } from "@/integrations/readAloudAudio";

const article = '<div class="article-reading-content"><h2>見出し</h2><p>本文。</p></div>';

describe("findReadAloudTexts", () => {
  it("読み上げを有効にした記事から、本文の文だけを取り出す", () => {
    expect(
      findReadAloudTexts(`<h1>題</h1><div data-read-aloud></div>${article}<p>著者</p>`),
    ).toEqual(["見出し", "本文。"]);
  });

  it("読み上げを有効にしていない記事からは取り出さない", () => {
    expect(findReadAloudTexts(article)).toEqual([]);
  });
});
