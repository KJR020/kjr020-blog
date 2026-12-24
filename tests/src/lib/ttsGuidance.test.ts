import { describe, expect, it } from "vitest";
import {
  describeGuidance,
  guidedPoint,
  STANDARD_STRENGTH,
  WITH_REFERENCE,
  WITHOUT_REFERENCE,
} from "@/lib/ttsGuidance";

describe(guidedPoint, () => {
  it("強さが0の場合は、見本ありの予測と一致する", () => {
    expect(guidedPoint(0)).toEqual(WITH_REFERENCE);
  });

  it("強さが1増えるごとに、見本なしから見本ありへの差の分だけ先へ進む", () => {
    const gap = {
      x: WITH_REFERENCE.x - WITHOUT_REFERENCE.x,
      y: WITH_REFERENCE.y - WITHOUT_REFERENCE.y,
    };

    expect(guidedPoint(3)).toEqual({
      x: WITH_REFERENCE.x + 3 * gap.x,
      y: WITH_REFERENCE.y + 3 * gap.y,
    });
  });
});

describe(describeGuidance, () => {
  it("強さが0の場合は、見本を渡していることを示す", () => {
    expect(describeGuidance(0)).toBe(
      "見本ありの予測のまま進みます。見本は渡しているので、声は似ます。",
    );
  });

  it("強さがある場合は、効きの何倍先へ進むかを示す", () => {
    expect(describeGuidance(2)).toBe("見本ありの予測から、効きの2倍だけ先へ進みます。");
  });

  it("標準の強さの場合は、標準の設定だと示す", () => {
    expect(describeGuidance(STANDARD_STRENGTH)).toBe(
      "見本ありの予測から、効きの5倍だけ先へ進みます。標準の設定です。",
    );
  });
});
