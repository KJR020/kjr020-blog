/** 記事の表と図で丸め方を追う重み */
export const EXAMPLE_WEIGHT = 0.12;
/** 図で使う8個の重み。説明用の値で、モデルの重みではない */
const WEIGHTS = [-0.3, -0.15, -0.07, -0.01, EXAMPLE_WEIGHT, 0.21, 0.27, 0.45];

export const LOWEST_WEIGHT = Math.min(...WEIGHTS);
export const HIGHEST_WEIGHT = Math.max(...WEIGHTS);

/** 最小値から最大値までを等間隔に区切った目盛りを作り、それぞれの重みを一番近い目盛りへ丸める。 */
export function roundWeights(bits: number) {
  const tickCount = 2 ** bits;
  const tickWidth = (HIGHEST_WEIGHT - LOWEST_WEIGHT) / (tickCount - 1);
  const weights = WEIGHTS.map((weight) => ({
    weight,
    tick: Math.round((weight - LOWEST_WEIGHT) / tickWidth),
  }));
  return { tickCount, tickWidth, weights };
}

export function describeRounding(bits: number): string {
  const { tickCount, tickWidth, weights } = roundWeights(bits);
  const exampleTick = weights[WEIGHTS.indexOf(EXAMPLE_WEIGHT)].tick;
  const value = LOWEST_WEIGHT + tickWidth * exampleTick;
  const exact = value.toFixed(2);
  const display = Math.abs(Number(exact) - value) < 1e-10 ? exact : `約${value.toFixed(3)}`;
  return `目盛りは${tickCount}個です。重み${EXAMPLE_WEIGHT}に一番近いのは${exampleTick}番の${display}です。`;
}

export function formatWeight(weight: number): string {
  return weight.toFixed(2).replace("-", "−");
}
