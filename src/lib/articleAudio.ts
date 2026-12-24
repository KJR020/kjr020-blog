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
    enhance(audio);
  }
}

function enhance(audio: HTMLAudioElement): void {
  /** 再生を押してから、止めるか、別の音声へ移るまでの間、trueになる */
  let isPlayRequested = false;

  const interrupt = () => {
    isPlayRequested = false;
    audio.pause();
  };
  audio.addEventListener("play", () => {
    isPlayRequested = true;
    takeOverPlayback(interrupt);
  });
  audio.addEventListener("pause", () => {
    // 再生に失敗したときも、ブラウザが一時停止に変えることがある
    if (!audio.error) isPlayRequested = false;
  });

  const load = async () => {
    try {
      const url = await loadAudioUrl(audio.src);
      const replace = () => {
        audio.src = url;
        // srcより先に変えると、ブラウザが差し替える前の音声を読み込み始める
        audio.preload = "metadata";
        // 差し替えると一時停止に戻るので、再生を押していたら鳴らす
        if (isPlayRequested) audio.play().catch(() => {});
      };

      // もう鳴り始めていたら、途切れたり、止めた位置が消えたりしないよう、失敗しない限り差し替えない
      if (audio.currentTime > 0 && !audio.error) {
        audio.addEventListener("error", replace, { once: true });
      } else {
        replace();
      }
    } catch {
      // 元のURLのまま残し、読者が再生したときにブラウザに読み込ませる
    }
  };

  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void load();
    },
    { rootMargin: LOADING_DISTANCE },
  );
  observer.observe(audio);
}
