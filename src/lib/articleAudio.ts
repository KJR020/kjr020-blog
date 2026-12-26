import { addArticleAudioPlayer, type PlaybackStatus } from "@/lib/articleAudioPlayer";
import { loadAudioUrl, takeOverPlayback } from "@/lib/audioPlayback";
import { readPeaks } from "@/lib/waveform";

/** 画面に入る前に読み込みを終えられるよう、この距離まで近づいたら読み込む */
const LOADING_DISTANCE = "800px";

/**
 * 記事に埋め込んだ音声の操作部を、サイトの見た目に合わせたものへ置き換える。
 * 音声は画面に近づいたときに読み込み、同時に1つだけ再生する。
 *
 * JavaScriptが動かない環境では、ブラウザ標準の操作部が元のファイルを直接再生する。
 */
export function enhanceArticleAudio(article: ParentNode): void {
  for (const figure of article.querySelectorAll<HTMLElement>(".article-audio")) {
    const audio = figure.querySelector("audio");
    // 標準の操作部がない音声は、すでに置き換えてある
    if (audio?.controls) enhance(figure, audio);
  }
}

function enhance(figure: HTMLElement, audio: HTMLAudioElement): void {
  /** 再生を押してから、止めるか、別の音声へ移るまでの間、trueになる */
  let isPlayRequested = false;
  let isLoading = false;
  let nextFrame = 0;

  const interrupt = () => {
    isPlayRequested = false;
    audio.pause();
    update();
  };
  const play = () => {
    // 失敗した音声は、読み込み直すまで再生できない
    if (audio.error) {
      audio.load();
      void load();
    }
    audio.play().catch(() => {});
  };
  const player = addArticleAudioPlayer(figure, audio, {
    toggle: () => {
      const status = currentStatus();
      if (status === "playing" || status === "loading") interrupt();
      else play();
    },
    seek: (ratio) => {
      if (!Number.isFinite(audio.duration)) return;
      audio.currentTime = ratio * audio.duration;
      update();
    },
    play,
  });

  const currentStatus = (): PlaybackStatus => {
    // 読み込みを待つ間に失敗しても、読み込んだ音声へ差し替えれば再生できることがある
    if (audio.error && !isLoading) return "failed";
    if (!isPlayRequested) return "paused";
    const isSounding = !audio.paused && audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA;
    return isSounding ? "playing" : "loading";
  };
  /** 再生している間は、画面を描くたびに位置を進める */
  const followPosition = () => {
    // 長さは、読み込むまで分からない
    if (Number.isFinite(audio.duration)) player.showPosition(audio.currentTime, audio.duration);
    if (currentStatus() === "playing") nextFrame = requestAnimationFrame(followPosition);
  };
  const update = () => {
    player.showStatus(currentStatus());
    cancelAnimationFrame(nextFrame);
    followPosition();
  };

  const handlePlay = () => {
    isPlayRequested = true;
    takeOverPlayback(interrupt);
    update();
  };
  audio.addEventListener("play", handlePlay);
  audio.addEventListener("pause", () => {
    // 再生に失敗したときも、ブラウザが一時停止に変えることがある
    if (!audio.error) isPlayRequested = false;
    if (audio.ended) audio.currentTime = 0;
    update();
  });
  for (const type of ["playing", "waiting", "durationchange", "error"]) {
    audio.addEventListener(type, update);
  }

  const load = async () => {
    isLoading = true;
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
      // 波形を読み取れなくても、再生はできる
      readPeaks(url).then(player.showWaveform, () => {});
    } catch {
      // 元のURLのまま残し、読者が再生したときにブラウザに読み込ませる
    }
    isLoading = false;
    update();
  };

  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void load();
    },
    { rootMargin: LOADING_DISTANCE },
  );
  observer.observe(figure);

  // 置き換える前に、標準の操作部で再生を始めていることがある
  if (!audio.paused) handlePlay();
  update();
}
