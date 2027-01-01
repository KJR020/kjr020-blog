import { describe, expect, it } from "vitest";
import { describeRounding, roundWeights } from "@/lib/weightRounding";

describe(roundWeights, () => {
  it("4ビットの場合、0.12の重みは記事の表と同じ8番の目盛りになる", () => {
    const rounded = roundWeights(4).weights.find(({ weight }) => weight === 0.12);

    expect(rounded?.tick).toBe(8);
  });

  it("最小値は最初の目盛り、最大値は最後の目盛りになる", () => {
    const { weights } = roundWeights(3);

    expect(weights.at(0)?.tick).toBe(0);
    expect(weights.at(-1)?.tick).toBe(7);
  });

  it("4ビットの場合、8個の重みはすべて違う番号になる", () => {
    expect(new Set(roundWeights(4).weights.map(({ tick }) => tick)).size).toBe(8);
  });

  it("2ビットの場合、違う値の重みが同じ番号にまとまる", () => {
    expect(roundWeights(2).weights.map(({ tick }) => tick)).toEqual([0, 1, 1, 1, 2, 2, 2, 3]);
  });
});

describe(describeRounding, () => {
  it.each([
    [2, "4個", "2番の0.20"],
    [3, "8個", "4番の約0.129"],
    [4, "16個", "8番の0.10"],
    [8, "256個", "143番の約0.121"],
  ])("%iビットの目盛りの数と、重み0.12を丸めた値を示す", (bits, count, nearest) => {
    expect(describeRounding(bits)).toContain(count);
    expect(describeRounding(bits)).toContain(nearest);
  });
});
