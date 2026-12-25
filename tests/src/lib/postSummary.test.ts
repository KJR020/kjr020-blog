import { describe, expect, it } from "vitest";
import { createExcerpt, toPlainText } from "@/lib/postSummary";

describe("toPlainText", () => {
  it.each([
    ["見出し記号", "## 見出し", "見出し"],
    ["リンク", "[Astro](https://astro.build)の話", "Astroの話"],
    ["画像", "前![alt](/a.png)後", "前 後"],
    ["強調とインラインコード", "**太字**と`code`", "太字とcode"],
    ["コードブロック", "前\n```ts\nconst a = 1;\n```\n後", "前 後"],
    ["脚注参照", "本文[^1]です", "本文 です"],
    ["Callout記号", "> [!note] メモ\n> 内容", "内容"],
    ["独立した行の数式", "前\n\n$$\ny = x^2\n$$\n\n後", "前 後"],
    ["文の途中の数式", "決定係数$R_i^2$は1以下", "決定係数は1以下"],
    ["式の中で改行した数式", "決定係数$R_i^2\n= 0.9$と変数$x$", "決定係数と変数"],
  ])("%sを取り除く", (_, input, expected) => {
    expect(toPlainText(input)).toBe(expected);
  });

  it.each([
    ["数式と区別するために\\を付けた$", "入力は\\$5、出力は\\$25です", "入力は$5、出力は$25です"],
    ["コードの中の$", "`$HOME`と`$HOME/$USER`を使う", "$HOMEと$HOME/$USERを使う"],
    ["コードの中の\\$", "`echo \\$HOME`を使う", "echo \\$HOMEを使う"],
    ["別の段落にある$どうし", "月$20です。\n\n年$200です。", "月$20です。 年$200です。"],
    ["別の項目にある$どうし", "- 月$20\n- 年$200", "月$20 年$200"],
    ["表の別の行にある$どうし", "| 月 | $20 |\n| 年 | $200 |", "月 $20 年 $200"],
  ])("%sは、$として残す", (_, input, expected) => {
    expect(toPlainText(input)).toBe(expected);
  });
});

describe("createExcerpt", () => {
  it("上限以下ならそのまま返す", () => {
    expect(createExcerpt("短い本文です。")).toBe("短い本文です。");
  });

  it("上限の後半に句点があれば、その文で切る", () => {
    const text = `${"あ".repeat(70)}。${"い".repeat(100)}`;
    expect(createExcerpt(text, 120)).toBe(`${"あ".repeat(70)}。`);
  });

  it("句点がなければ上限で切って省略記号を付ける", () => {
    expect(createExcerpt("あ".repeat(200), 10)).toBe(`${"あ".repeat(10)}…`);
  });
});
