import { loadAudioUrl, takeOverPlayback } from "@/lib/audioPlayback";

/** 画面に入る前に読み込みを終えられるよう、この距離まで近づいたら読み込む */
const LOADING_DISTANCE = "800px";

/**
 * 記事に埋め込んだ音声を、画面に近づいたときに読み込み、同時に1つだけ再生する。
 *
 * JavaScriptが動かない環境では、audio要素が元のファイルを直接再生する。
 */
export function enhanceArticleAudio(article: ParentNode): void {
  for (const audio of article.querySelectorAll<HTMLAudioElement>(".article-audio audio")) {
    if (audio.dataset.articleAudioEnhanced === "true") continue;
    audio.dataset.articleAudioEnhanced = "true";

    const pause = () => audio.pause();
    audio.addEventListener("play", () => takeOverPlayback(pause));

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        void load(audio);
      },
      { rootMargin: LOADING_DISTANCE },
    );
    observer.observe(audio);
  }
}

async function load(audio: HTMLAudioElement): Promise<void> {
  try {
    const url = await loadAudioUrl(audio.src);
    // 読み込みを待つ間に再生していたら、途切れたり、止めた位置が消えたりしないよう、差し替えない
    const isInUse = !audio.paused || audio.currentTime > 0;
    if (isInUse && !audio.error) {
      URL.revokeObjectURL(url);
      // 元のファイルを直接再生できないことが、この後でわかる場合もある
      audio.addEventListener("error", () => load(audio), { once: true });
      return;
    }
    audio.src = url;
    // srcより先に変えると、ブラウザが差し替える前の音声を読み込み始める
    audio.preload = "metadata";
  } catch {
    // 元のURLのまま残し、読者が再生したときにブラウザに読み込ませる
  }
}
