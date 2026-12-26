/** 波形を描くために、音声全体を区切る数 */
const PEAK_COUNT = 240;

/** 無音の部分も線が消えないように残す、中央の線から端までの距離 */
const MIN_EXTENT = 0.026;

/** 音声のファイルを読み取り、`waveformPath`に渡す音の大きさを返す。 */
export async function readPeaks(url: string): Promise<number[]> {
  const response = await fetch(url);
  // 鳴らさずにデコードするだけなので、長さは最小でよい
  const context = new OfflineAudioContext(1, 1, 44_100);
  const audio = await context.decodeAudioData(await response.arrayBuffer());
  return toPeaks(audio.getChannelData(0), PEAK_COUNT);
}

/** 音声を等しい長さに区切り、区間ごとの最も大きい振幅を、全体の最大を1とした割合で返す。 */
export function toPeaks(samples: ArrayLike<number>, count: number): number[] {
  const peaks = new Array<number>(count).fill(0);
  for (let i = 0; i < samples.length; i++) {
    const section = Math.floor((i * count) / samples.length);
    peaks[section] = Math.max(peaks[section], Math.abs(samples[i]));
  }
  const loudest = Math.max(...peaks) || 1;
  return peaks.map((peak) => peak / loudest);
}

/**
 * 音の大きさを、中央の線から上下に広げた形のSVGパスにする。
 *
 * 横は区間の番号、縦は中央の線を1とした0から2までの座標で描く。
 */
export function waveformPath(peaks: readonly number[]): string {
  const extents = peaks.map((peak) => Math.max(peak, MIN_EXTENT));
  const top = extents.map((extent, x) => `${x} ${(1 - extent).toFixed(3)}`);
  const bottom = extents.map((extent, x) => `${x} ${(1 + extent).toFixed(3)}`).reverse();
  return `M${[...top, ...bottom].join("L")}Z`;
}
