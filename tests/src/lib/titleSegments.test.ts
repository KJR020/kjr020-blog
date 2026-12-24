import { describe, expect, it } from "vitest";
import { splitAtBreakPoints, splitTitle } from "@/lib/titleSegments";

function keptWords(title: string): string[] {
  return splitTitle(title)
    .filter((segment) => segment.keepTogether)
    .map((segment) => segment.text);
}

describe("splitTitle", () => {
  it.each([
    ["漢字と略語が続く語をまとめる", "読んだら、生成AIで作った画面", ["生成AI"]],
    ["かなと略語の間は分けられる", "PythonでDAGを並列実行する", []],
    ["欧文の語の頭文字は略語とみなさない", "技術Blog", []],
    ["和文だけの題名はまとめない", "依存関係とグラフ", []],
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

describe("splitAtBreakPoints", () => {
  it.each([
    [
      "識別子は_の後で分ける",
      "`dependency_overrides`が効かない",
      ["`dependency_", "overrides`が効かない"],
    ],
    [
      "空白を含む欧文の名前と漢字の間で分ける",
      "Full Duplex音声対話モデル",
      ["Full Duplex", "音声対話モデル"],
    ],
    ["1語の欧文と漢字は分けない", "API設計の話", ["API設計の話"]],
    ["欧文とかなの間は分けない", "Claude Codeで試す", ["Claude Codeで試す"]],
    ["端にある_では分けない", "__init__の役割", ["__init__の役割"]],
  ])("%s", (_case, text, expected) => {
    expect(splitAtBreakPoints(text)).toEqual(expected);
  });
});
