/**
 * 音声合成が読み間違える語と、その読み。
 *
 * 記事を追加して誤読を見つけたら、ここへ追加する。
 */
const READINGS: readonly (readonly [RegExp, string])[] = [
  [/\bVAD\b/g, "ブイエーディー"],
  [/TL;DR/g, "要約"],
  [/\bKyutai\b/g, "キュータイ"],
  [/\bAzure\b/g, "アジュール"],
  [/\bSyncLLM\b/g, "シンクエルエルエム"],
  [/\bVALL-E\b/g, "ヴァリー"],
  [/\bFireRedTTS\b/g, "ファイアレッドティーティーエス"],
  [/\bmame-tts\b/g, "マメティーティーエス"],
  [/\bkome-tts\b/g, "コメティーティーエス"],
  [/\bawa-tts\b/g, "アワティーティーエス"],
  [/夢前黎/g, "ゆめさきれい"],
  [/−(?=\d)/g, "マイナス"],
  [/−/g, "引く"],
];

/** 画面の文を、音声合成へ渡す文に直す。 */
export function toSpeechText(text: string): string {
  const reading = READINGS.reduce((result, [word, kana]) => result.replace(word, kana), text);
  // 見出しや箇条書きも文として言い切るよう、句点を補う
  return /[。．！？!?]$/.test(reading) ? reading : `${reading.replace(/[：:、]$/, "")}。`;
}

/** 声や音声の形式を変えたら上げる。同じ文でもファイル名が変わり、古い音声を使わなくなる。 */
const SPEECH_VERSION = "1";

/**
 * 段落の文から、その音声を配信するパスを求める。
 *
 * ビルドとブラウザが同じ計算をするため、段落と音声の対応表を持たなくてよい。
 */
export async function speechAudioPath(text: string): Promise<string> {
  const source = new TextEncoder().encode(`${SPEECH_VERSION}\n${toSpeechText(text)}`);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", source));
  const name = Array.from(digest.slice(0, 12), (byte) => byte.toString(16).padStart(2, "0"));
  return `/read-aloud/${name.join("")}.mp3`;
}
