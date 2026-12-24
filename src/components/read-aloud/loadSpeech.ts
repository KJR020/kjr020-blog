import { speechAudioPath } from "@/lib/speechText";

/**
 * 段落の音声を読み込み、再生できるURLを返す。
 *
 * Workers Static AssetsはRangeリクエストに対応せず、Safariがaudio要素で直接再生できない
 * おそれがある。段落ごとの小さなファイルなので、全体を読み込んでから再生する。
 */
export async function loadSpeech(text: string): Promise<string> {
  const response = await fetch(await speechAudioPath(text));
  if (!response.ok) throw new Error(`音声を取得できない: ${response.status}`);
  return URL.createObjectURL(await response.blob());
}
