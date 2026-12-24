import { loadAudioUrl } from "@/lib/audioPlayback";
import { speechAudioPath } from "@/lib/speechText";

/** 段落の音声を読み込み、再生できるURLを返す。 */
export async function loadSpeech(text: string): Promise<string> {
  return loadAudioUrl(await speechAudioPath(text));
}
