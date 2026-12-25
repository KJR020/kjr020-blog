/** 0.05秒の無音（8kHz、8ビット、モノラルのWAV） */
const SILENCE = `data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAACA${"gICA".repeat(133)}`;

/**
 * 音声を読み込み、再生できるURLを返す。
 *
 * Workers Static AssetsはRangeリクエストに対応せず、Safariがaudio要素で直接再生できない
 * おそれがある。長くても十数秒の小さなファイルなので、全体を読み込んでから再生する。
 */
export async function loadAudioUrl(path: string): Promise<string> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`音声を取得できない: ${response.status}`);
  return URL.createObjectURL(await response.blob());
}

/**
 * 押した直後に無音を再生し、音声を読み込んだ後の再生を許可させる。
 *
 * Safariは、操作から時間が経ってからの再生を止めるため。
 */
export function unlockAudio(audio: HTMLAudioElement): void {
  audio.src = SILENCE;
  audio.play().catch(() => {});
}

let interruptPlaying: (() => void) | null = null;

/**
 * ページ内で鳴る音声を1つにする。再生を始めるときに呼ぶと、先に鳴っていた音声を止める。
 *
 * 渡した関数は、次に別の音声が始まるときに呼ぶ。同じ音声からは、毎回同じ関数を渡す。
 */
export function takeOverPlayback(interrupt: () => void): void {
  if (interruptPlaying !== interrupt) interruptPlaying?.();
  interruptPlaying = interrupt;
}
