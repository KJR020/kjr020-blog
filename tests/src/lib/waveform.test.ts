import { describe, expect, it } from "vitest";
import { toPeaks, waveformPath } from "@/lib/waveform";

describe(toPeaks, () => {
  it("等しい長さに区切った区間ごとに、最も大きい振幅を、全体の最大を1とした割合で返す", () => {
    expect(toPeaks([0.1, -0.5, 0.2, 0.25, 0, 0], 3)).toEqual([1, 0.5, 0]);
  });

  it("等しく割り切れない長さでも、最後の音まで含める", () => {
    expect(toPeaks([0, 0, 0, 0, 0.5], 2)).toEqual([0, 1]);
  });

  it("無音だけの音声は、すべて0にする", () => {
    expect(toPeaks([0, 0, 0, 0], 2)).toEqual([0, 0]);
  });
});

/** パスの点から、横の位置ごとの、中央の線(1)から上端と下端までの距離を求める */
function extentsOf(path: string) {
  const points = Array.from(path.matchAll(/(\S+) (\S+?)(?=[LZ])/g), ([, x, y]) => ({
    x: Number(x.replace(/^[ML]/, "")),
    offset: Number(y) - 1,
  }));
  return Array.from(new Set(points.map(({ x }) => x)), (x) => {
    const offsets = points.filter((point) => point.x === x).map(({ offset }) => offset);
    return { x, up: -Math.min(...offsets), down: Math.max(...offsets) };
  });
}

describe(waveformPath, () => {
  it("中央の線から、上下に同じ幅で、音の大きさに比例して広げる", () => {
    const [quiet, loud] = extentsOf(waveformPath([0.5, 1]));

    expect(loud.up).toBeCloseTo(loud.down);
    expect(quiet.up).toBeCloseTo(loud.up / 2);
    expect(quiet.down).toBeCloseTo(loud.down / 2);
  });

  it("音の大きさが最大でも、高さ2の枠からはみ出さない", () => {
    const [loudest] = extentsOf(waveformPath([1, 0]));

    expect(loudest.up).toBeLessThanOrEqual(1);
    expect(loudest.down).toBeLessThanOrEqual(1);
  });

  it("無音の部分も、細い線として残す", () => {
    const extents = extentsOf(waveformPath([0, 0, 0]));

    expect(extents.map(({ x }) => x)).toEqual([0, 1, 2]);
    for (const { up, down } of extents) expect(up + down).toBeGreaterThan(0);
  });
});
