import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enhanceArticleAudio } from "@/lib/articleAudio";

const loadAudioUrl = vi.fn<(path: string) => Promise<string>>();
vi.mock("@/lib/audioPlayback", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/audioPlayback")>()),
  loadAudioUrl: (path: string) => loadAudioUrl(path),
}));

let observers: { element: Element; notifyApproach: () => void }[];

/** 画面に近づいたことを、その要素を監視しているすべてのobserverへ知らせる */
const approach = (element: Element) => {
  for (const observer of observers) {
    if (observer.element === element) observer.notifyApproach();
  }
};

class TestIntersectionObserver {
  private readonly notify: (entries: { isIntersecting: boolean }[]) => void;

  constructor(notify: (entries: { isIntersecting: boolean }[]) => void) {
    this.notify = notify;
  }

  observe(element: Element) {
    this.notify([{ isIntersecting: false }]);
    observers.push({
      element,
      notifyApproach: () => this.notify([{ isIntersecting: true }]),
    });
  }

  disconnect() {}
}

function renderAudio(...names: string[]): HTMLAudioElement[] {
  document.body.innerHTML = names
    .map((name) => `<figure class="article-audio"><audio src="/${name}.flac"></audio></figure>`)
    .join("");
  return Array.from(document.querySelectorAll("audio"));
}

/**
 * jsdomは再生に対応していないので、ブラウザの再生の状態とイベントを再現する。
 *
 * 状態を変える関数と、`play()`で鳴らし始めたURLの記録を返す。
 */
function simulatePlayback(audio: HTMLAudioElement) {
  const initial = { paused: true, currentTime: 0, error: null as MediaError | null };
  const state = { ...initial };
  vi.spyOn(audio, "paused", "get").mockImplementation(() => state.paused);
  vi.spyOn(audio, "currentTime", "get").mockImplementation(() => state.currentTime);
  // jsdomのaudio要素には、errorがない
  Object.defineProperty(audio, "error", { get: () => state.error });
  // ブラウザは、srcを差し替えると、pauseイベントを出さずに一時停止へ戻す
  vi.spyOn(audio, "src", "set").mockImplementation((url) => {
    audio.setAttribute("src", url);
    Object.assign(state, initial);
  });

  const pressPlay = () => {
    state.paused = false;
    audio.dispatchEvent(new Event("play"));
  };
  const pause = () => {
    if (state.paused) return;
    state.paused = true;
    audio.dispatchEvent(new Event("pause"));
  };
  const advanceTo = (seconds: number) => {
    state.currentTime = seconds;
  };
  /** 再生に失敗すると、errorイベントの後で一時停止に変えるブラウザがある */
  const fail = () => {
    state.error = { code: 4 } as MediaError;
    audio.dispatchEvent(new Event("error"));
    pause();
  };

  const playedUrls: string[] = [];
  vi.spyOn(audio, "play").mockImplementation(async () => {
    playedUrls.push(audio.src);
    pressPlay();
  });
  vi.spyOn(audio, "pause").mockImplementation(pause);
  return { pressPlay, pause, advanceTo, fail, playedUrls };
}

type PlaybackCase = {
  state: string;
  operate: (playback: ReturnType<typeof simulatePlayback>) => void;
};

/** 音声の読み込みを、`finishLoading`を呼ぶまで終わらせない */
function holdLoading() {
  const loading = Promise.withResolvers<string>();
  loadAudioUrl.mockReturnValue(loading.promise);
  return {
    async finishLoading() {
      loading.resolve("blob:loaded");
      await loading.promise;
    },
  };
}

describe(enhanceArticleAudio, () => {
  beforeEach(() => {
    observers = [];
    loadAudioUrl.mockReset().mockResolvedValue("blob:loaded");
    vi.stubGlobal("IntersectionObserver", TestIntersectionObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("画面に近づいたときに読み込み、鳴らさずに、読み込んだ音声へ差し替える", async () => {
    const [audio] = renderAudio("voice");
    const { playedUrls } = simulatePlayback(audio);
    enhanceArticleAudio(document);
    expect(loadAudioUrl).not.toHaveBeenCalled();

    approach(audio);

    await vi.waitFor(() => expect(audio.src).toBe("blob:loaded"));
    expect(loadAudioUrl).toHaveBeenCalledExactlyOnceWith("http://localhost:3000/voice.flac");
    expect(playedUrls).toEqual([]);
  });

  it("差し替える前の音声を、ブラウザに読み込ませない", async () => {
    const [audio] = renderAudio("voice");
    const loadedUrls: string[] = [];
    // ブラウザは、preloadをnoneから変えた時点のURLを読み込み始める
    vi.spyOn(audio, "preload", "set").mockImplementation(() => loadedUrls.push(audio.src));
    enhanceArticleAudio(document);

    approach(audio);

    await vi.waitFor(() => expect(loadedUrls).toEqual(["blob:loaded"]));
  });

  it.each<PlaybackCase>([
    {
      state: "鳴り始めた",
      operate: ({ pressPlay, advanceTo }) => {
        pressPlay();
        advanceTo(1.5);
      },
    },
    {
      state: "途中で一時停止した",
      operate: ({ pressPlay, advanceTo, pause }) => {
        pressPlay();
        advanceTo(1.5);
        pause();
      },
    },
  ])("読み込みを待つ間に$state音声は、差し替えない", async ({ operate }) => {
    const [audio] = renderAudio("voice");
    const playback = simulatePlayback(audio);
    const { finishLoading } = holdLoading();
    enhanceArticleAudio(document);
    approach(audio);

    operate(playback);
    await finishLoading();

    expect(audio.src).toBe("http://localhost:3000/voice.flac");
  });

  it.each<PlaybackCase>([
    { state: "再生を押したがまだ鳴らない", operate: ({ pressPlay }) => pressPlay() },
    {
      state: "再生を押したが失敗した",
      operate: ({ pressPlay, fail }) => {
        pressPlay();
        fail();
      },
    },
    {
      state: "途中で再生に失敗した",
      operate: ({ pressPlay, advanceTo, fail }) => {
        pressPlay();
        advanceTo(1.5);
        fail();
      },
    },
  ])("読み込みを待つ間に$state音声は、差し替えて鳴らす", async ({ operate }) => {
    const [audio] = renderAudio("voice");
    const playback = simulatePlayback(audio);
    const { finishLoading } = holdLoading();
    enhanceArticleAudio(document);
    approach(audio);

    operate(playback);
    await finishLoading();

    expect(playback.playedUrls).toEqual(["blob:loaded"]);
  });

  it("読み込みを終えた後に途中で再生に失敗した音声も、差し替えて鳴らす", async () => {
    const [audio] = renderAudio("voice");
    const { pressPlay, advanceTo, fail, playedUrls } = simulatePlayback(audio);
    const { finishLoading } = holdLoading();
    enhanceArticleAudio(document);
    approach(audio);
    pressPlay();
    advanceTo(1.5);
    await finishLoading();

    fail();

    expect(playedUrls).toEqual(["blob:loaded"]);
  });

  it("鳴り始める前に一時停止した音声は、差し替えても鳴らさない", async () => {
    const [audio] = renderAudio("voice");
    const { pressPlay, pause, playedUrls } = simulatePlayback(audio);
    const { finishLoading } = holdLoading();
    enhanceArticleAudio(document);
    approach(audio);

    pressPlay();
    pause();
    await finishLoading();

    expect(audio.src).toBe("blob:loaded");
    expect(playedUrls).toEqual([]);
  });

  it("再生に失敗した後で別の音声へ移った場合は、差し替えても鳴らさない", async () => {
    const [first, second] = renderAudio("first", "second");
    const { pressPlay, fail, playedUrls } = simulatePlayback(first);
    const { finishLoading } = holdLoading();
    enhanceArticleAudio(document);
    approach(first);

    pressPlay();
    fail();
    simulatePlayback(second).pressPlay();
    await finishLoading();

    expect(first.src).toBe("blob:loaded");
    expect(playedUrls).toEqual([]);
  });

  it("読み込めない場合は、元の音声のまま残す", async () => {
    loadAudioUrl.mockRejectedValue(new Error("offline"));
    const [audio] = renderAudio("voice");
    enhanceArticleAudio(document);

    approach(audio);
    await vi.waitFor(() => expect(loadAudioUrl).toHaveBeenCalled());

    expect(audio.src).toBe("http://localhost:3000/voice.flac");
  });

  it("別の音声を再生すると、先に再生していた音声を一時停止する", () => {
    const [first, second] = renderAudio("first", "second");
    const [firstPlayback, secondPlayback] = [first, second].map(simulatePlayback);
    enhanceArticleAudio(document);

    firstPlayback.pressPlay();
    secondPlayback.pressPlay();

    expect(first.paused).toBe(true);
    expect(second.paused).toBe(false);
  });

  it("同じ記事に2回適用しても、読み込みは1回だけ行う", async () => {
    const [audio] = renderAudio("voice");
    enhanceArticleAudio(document);
    enhanceArticleAudio(document);

    approach(audio);

    await vi.waitFor(() => expect(audio.src).toBe("blob:loaded"));
    expect(loadAudioUrl).toHaveBeenCalledOnce();
  });
});
