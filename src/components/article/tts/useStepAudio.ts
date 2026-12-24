import { useCallback, useEffect, useRef, useState } from "react";
import { loadAudioUrl, takeOverPlayback, unlockAudio } from "@/lib/audioPlayback";

type StepAudioStatus = "idle" | "playing" | "error";

/** 途中の状態の音声を再生する。再生中にpathが変わると、同じ位置から続ける。 */
export function useStepAudio(path: string) {
  const [status, setStatus] = useState<StepAudioStatus>("idle");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  /** 読み込み済み、または読み込み中の音声のURL。pathから引く */
  const urlsRef = useRef(new Map<string, Promise<string>>());

  const stop = useCallback(() => {
    audioRef.current?.pause();
    audioRef.current = null;
    setStatus("idle");
  }, []);

  const play = useCallback(() => {
    takeOverPlayback(stop);
    const audio = new Audio();
    audio.addEventListener("ended", () => {
      if (audio === audioRef.current && isStepAudio(audio)) stop();
    });
    unlockAudio(audio);
    audioRef.current = audio;
    setStatus("playing");
  }, [stop]);

  useEffect(() => {
    const audio = audioRef.current;
    if (status !== "playing" || !audio) return;

    let isPathCurrent = true;
    // 止めてから画面が更新されるまでの間に、読み込みが終わることもある
    const isCurrent = () => isPathCurrent && audio === audioRef.current;
    const switchTo = async () => {
      // 選んだ回の音を読み込む間に、前の回の音が鳴り続けないようにする。位置は残る
      if (isStepAudio(audio)) audio.pause();
      try {
        const url = await loadOnce(urlsRef.current, path);
        if (!isCurrent()) return;
        const position = isStepAudio(audio) ? audio.currentTime : 0;
        audio.src = url;
        audio.currentTime = position;
        await audio.play();
      } catch {
        if (isCurrent()) setStatus("error");
      }
    };
    void switchTo();
    return () => {
      isPathCurrent = false;
    };
  }, [path, status]);

  useEffect(() => stop, [stop]);

  return { status, play, stop };
}

/** 再生の許可を得るための無音ではなく、途中の状態の音声が入っているか */
function isStepAudio(audio: HTMLAudioElement): boolean {
  return audio.src.startsWith("blob:");
}

function loadOnce(urls: Map<string, Promise<string>>, path: string): Promise<string> {
  const existing = urls.get(path);
  if (existing) return existing;
  const url = loadAudioUrl(path);
  urls.set(path, url);
  // 失敗した読み込みは残さず、次に再生するときに読み込み直す
  url.catch(() => urls.delete(path));
  return url;
}
