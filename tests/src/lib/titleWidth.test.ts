import { describe, expect, it } from "vitest";
import { estimateTitleWidth } from "@/lib/titleWidth";

describe(estimateTitleWidth, () => {
  it("1行の題名は、字幅の合計に余裕を足した幅になる", () => {
    expect(estimateTitleWidth("設計", 1)).toBeCloseTo(2 * 1.01 * 1.02);
  });

  it("行数を増やすと、文節で分けたときの最も長い行の幅になる", () => {
    expect(estimateTitleWidth("設計の話を書く", 3)).toBe(estimateTitleWidth("設計の", 1));
  });

  it("途中で改行できない語は、行数を増やしても幅が変わらない", () => {
    const tag = "#ソフトウェアエンジニアリング";
    expect(estimateTitleWidth(tag, 3)).toBe(estimateTitleWidth(tag, 1));
  });

  it("行末の空白は、行の幅に含めない", () => {
    expect(estimateTitleWidth("Harness Engineering", 2)).toBe(estimateTitleWidth("Engineering", 1));
  });
});
