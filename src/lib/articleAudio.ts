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
  const originalUrl = audio.src;
  /** 全体を読み込んだ音声のURL */
  let loadedUrl: string | null = null;
  let isLoading = false;
  /** 再生を押してから、止めるか、別の音声へ移るまでの間、trueになる */
  let isPlayRequested = false;
  /** 選んだ後、まだ移っていない再生位置。音声全体に対する割合で持つ */
  let selectedRatio: number | null = null;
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
      selectedRatio = ratio;
      update();
    },
    play,
  });

  const currentStatus = (): PlaybackStatus => {
    // 読み込みを待つ間に失敗しても、読み込んだ音声へ差し替えれば再生できることがある
    if (audio.error && !isLoading) return "failed";
    if (!isPlayRequested) return "paused";
    const isSounding = !audio.paused && audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA;
    return isSounding && selectedRatio === null ? "playing" : "loading";
  };

  /** 読み込んだ音声へ差し替える。読み込む前と、差し替えた後は、何もせずにfalseを返す */
  const replace = (): boolean => {
    if (loadedUrl === null || audio.src === loadedUrl) return false;
    audio.src = loadedUrl;
    // srcより先に変えると、ブラウザが差し替える前の音声を読み込み始める
    audio.preload = "metadata";
    // 差し替えると一時停止に戻るので、再生を押していたら鳴らす
    if (isPlayRequested) audio.play().catch(() => {});
    return true;
  };
  /** 選んだ位置へ移る。読み込みや長さの取得を待つ間は移らず、終わった後の`update`で移る */
  const moveToSelected = () => {
    if (selectedRatio === null || isLoading) return;
    // 元のURLのままでは、サーバーがRangeリクエストに対応していないと、どこを選んでも先頭へ戻る
    if (replace() || !Number.isFinite(audio.duration)) return;
    audio.currentTime = selectedRatio * audio.duration;
    selectedRatio = null;
  };

  /** 再生している間は、画面を描くたびに位置を進める */
  const followPosition = () => {
    const { currentTime, duration } = audio;
    const position = selectedRatio === null ? currentTime : selectedRatio * duration;
    // 長さは、読み込むまで分からない
    if (Number.isFinite(duration)) player.showPosition(position, duration);
    if (currentStatus() === "playing") nextFrame = requestAnimationFrame(followPosition);
  };
  const update = () => {
    moveToSelected();
    // 移るのを待つ間に、別の位置の音を聞かせない
    audio.muted = selectedRatio !== null;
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
    // 再生に失敗したときや、選んだ位置へ移る前に元の音声が終わったときは、鳴らすつもりのままにする
    if (!audio.error && selectedRatio === null) isPlayRequested = false;
    if (audio.ended) audio.currentTime = 0;
    update();
  });
  audio.addEventListener("error", () => {
    // 先読みしたBlobが非対応（MEDIA_ERR_SRC_NOT_SUPPORTED）でも、元のURLなら鳴らせることがある。
    if (!isPlayRequested && audio.src === loadedUrl && audio.error?.code === 4) {
      URL.revokeObjectURL(loadedUrl);
      loadedUrl = null;
      audio.src = originalUrl;
    } else {
      // 元のURLで再生に失敗しても、読み込んだ音声なら再生できることがある
      replace();
    }
    update();
  });
  for (const type of ["playing", "waiting", "durationchange"]) {
    audio.addEventListener(type, update);
  }

  const load = async () => {
    isLoading = true;
    try {
      loadedUrl = await loadAudioUrl(originalUrl);
      // もう鳴り始めていたら、途切れたり、止めた位置が消えたりしないよう、失敗するか位置を選ぶまで差し替えない
      if (audio.currentTime === 0 || audio.error) replace();
      // 波形を読み取れなくても、再生はできる
      readPeaks(loadedUrl).then(player.showWaveform, () => {});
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
