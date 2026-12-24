import { describe, expect, it } from "vitest";
import { remarkJoinJapaneseLines } from "@/integrations/remarkJoinJapaneseLines";

function join(value: string): string {
  const text = { type: "text", value };
  remarkJoinJapaneseLines()({
    type: "root",
    children: [{ type: "paragraph", children: [text] }],
  });
  return text.value;
}

describe("remarkJoinJapaneseLines", () => {
  it.each([
    ["句点の後の改行を取り除く", "調べました。\nその中で", "調べました。その中で"],
    ["文の途中の改行を取り除く", "依存関係を\nグラフとして", "依存関係をグラフとして"],
    ["欧文の前の改行は残す", "調べました。\nPostgreSQLでは", "調べました。\nPostgreSQLでは"],
    ["欧文どうしの改行は残す", "wait-for\ngraph", "wait-for\ngraph"],
  ])("%s", (_case, input, expected) => {
    expect(join(input)).toBe(expected);
  });

  it("コードの改行は残す", () => {
    const code = { type: "code", value: "// 一行目\n// 二行目\n開始\n終了" };
    remarkJoinJapaneseLines()({ type: "root", children: [code] });
    expect(code.value).toBe("// 一行目\n// 二行目\n開始\n終了");
  });
});
