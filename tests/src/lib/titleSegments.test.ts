import { describe, expect, it } from "vitest";
import { splitTitle } from "@/lib/titleSegments";

function keptWords(title: string): string[] {
  return splitTitle(title)
    .filter((segment) => segment.keepTogether)
    .map((segment) => segment.text);
}

describe("splitTitle", () => {
  it.each([
    ["漢字と略語が続く語をまとめる", "読んだら、生成AIで作った画面", ["生成AI"]],
    ["ハイフンでつないだ欧文の語をまとめる", "実践するAgent-First時代の開発", ["Agent-First"]],
    ["番号の範囲をまとめる", "Vue3 Tutorial 11-12 ChildComponent", ["11-12"]],
    ["日付はまとめない", "2024-10-11の記録", []],
    ["長い欧文の語はまとめない", "component-configurations-reference", []],
    ["かなと略語の間は分けられる", "PythonでDAGを並列実行する", []],
    ["欧文の語の頭文字は略語とみなさない", "技術Blog", []],
    ["和文だけの題名はまとめない", "依存関係とグラフ", []],
    [
      "かぎ括弧の短い語句を続く助詞までまとめる",
      "画面の「なんか違う」を整理する",
      ["「なんか違う」を"],
    ],
    ["かぎ括弧の長い語句はまとめない", "「依存関係をグラフで表す方法」を読む", []],
  ])("%s", (_case, title, expected) => {
    expect(keptWords(title)).toEqual(expected);
  });

  it("分けた語をつなぐと元の題名に戻る", () => {
    const title = "生成AIと音声UIの設計";
    expect(
      splitTitle(title)
        .map((segment) => segment.text)
        .join(""),
    ).toBe(title);
  });
});
