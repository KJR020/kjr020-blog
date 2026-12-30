import { fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enhanceArticleAudio } from "@/lib/articleAudio";

const loadAudioUrl = vi.fn<(path: string) => Promise<string>>();
vi.mock("@/lib/audioPlayback", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/audioPlayback")>()),
  loadAudioUrl: (path: string) => loadAudioUrl(path),
}));

let observers: { element: Element; notifyApproach: () => void }[];

/** 音声が画面に近づいたことを、音声を含む要素を監視しているobserverへ知らせる */
const approach = (audio: HTMLAudioElement) => {
  for (const observer of observers) {
    if (observer.element.contains(audio)) observer.notifyApproach();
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
    .map(
      (name) =>
        `<figure class="article-audio"><figcaption>${name}</figcaption><audio controls src="/${name}.flac" aria-label="${name}"></audio></figure>`,
    )
    .join("");
  return Array.from(document.querySelectorAll("audio"));
}

/**
 * jsdomは再生に対応していないので、ブラウザの再生の状態とイベントを再現する。
 *
 * 状態を変える関数と、`play()`で鳴らし始めたURLの記録を返す。
 */
function simulatePlayback(audio: HTMLAudioElement) {
  const initial = {
    paused: true,
    currentTime: 0,
    duration: Number.NaN,
    readyState: HTMLMediaElement.HAVE_NOTHING as number,
    error: null as MediaError | null,
  };
  const state = { ...initial };
  vi.spyOn(audio, "paused", "get").mockImplementation(() => state.paused);
  vi.spyOn(audio, "ended", "get").mockImplementation(() => state.currentTime >= state.duration);
  vi.spyOn(audio, "duration", "get").mockImplementation(() => state.duration);
  vi.spyOn(audio, "readyState", "get").mockImplementation(() => state.readyState);
  Object.defineProperty(audio, "currentTime", {
    get: () => state.currentTime,
    set: (seconds: number) => {
      state.currentTime = seconds;
    },
  });
  // jsdomのaudio要素には、errorがない
  Object.defineProperty(audio, "error", { get: () => state.error });
  // ブラウザは、srcを差し替えると、pauseイベントを出さずに一時停止へ戻す
  vi.spyOn(audio, "src", "set").mockImplementation((url) => {
    audio.setAttribute("src", url);
    Object.assign(state, initial);
  });
  vi.spyOn(audio, "load").mockImplementation(() => void Object.assign(state, initial));

  const receive = (duration: number) => {
    Object.assign(state, { duration, readyState: HTMLMediaElement.HAVE_ENOUGH_DATA });
    audio.dispatchEvent(new Event("durationchange"));
  };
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
  const playToEnd = () => {
    advanceTo(state.duration);
    pause();
    audio.dispatchEvent(new Event("ended"));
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
  return { receive, pressPlay, pause, advanceTo, playToEnd, fail, playedUrls };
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

  it("聴き比べの順序を変えた後は、再生中も新しい名前で操作できる", () => {
    const [audio] = renderAudio("おかえり A");
    const { receive, pressPlay } = simulatePlayback(audio);
    enhanceArticleAudio(document);
    audio.setAttribute("aria-label", "おかえり B");
    receive(4);
    pressPlay();
    expect(screen.getByRole("button")).toHaveAccessibleName("一時停止: おかえり B");
    expect(screen.getByRole("slider")).toHaveAccessibleName("再生位置: おかえり B");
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
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  describe("操作部", () => {
    const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
    const slider = () => screen.getByRole("slider", { name: "再生位置: voice" });
    /** 波形を指で押す。`ratio`は、左端を0、右端を1とした位置 */
    const tapWaveform = (ratio: number) => {
      const waveform = slider().parentElement as HTMLElement;
      vi.spyOn(waveform, "getBoundingClientRect").mockReturnValue({
        left: 0,
        width: 200,
      } as DOMRect);
      fireEvent.click(waveform, { clientX: ratio * 200 });
    };

    it("ボタンを押すたびに、再生と一時停止を切り替える", () => {
      const [audio] = renderAudio("voice");
      simulatePlayback(audio);
      enhanceArticleAudio(document);

      press("再生: voice");
      expect(audio.paused).toBe(false);

      press("一時停止: voice");
      expect(audio.paused).toBe(true);
      expect(screen.getByRole("button", { name: "再生: voice" })).toBeVisible();
    });

    it("再生する前は音声の長さを、再生を始めた後は再生した位置も示す", async () => {
      const [audio] = renderAudio("voice");
      const { receive, advanceTo } = simulatePlayback(audio);
      enhanceArticleAudio(document);

      receive(4.6);
      expect(screen.getByText("0:04")).toBeVisible();

      press("再生: voice");
      advanceTo(1.5);

      expect(await screen.findByText("0:01 / 0:04")).toBeVisible();
      expect(slider()).toHaveAttribute("aria-valuetext", "4秒のうち1秒");
    });

    it("最後まで再生すると、最初の位置に戻って止まる", () => {
      const [audio] = renderAudio("voice");
      const { receive, playToEnd } = simulatePlayback(audio);
      enhanceArticleAudio(document);
      receive(4.6);
      press("再生: voice");

      playToEnd();

      expect(audio.currentTime).toBe(0);
      expect(screen.getByRole("button", { name: "再生: voice" })).toBeVisible();
      expect(screen.getByText("0:04")).toBeVisible();
    });

    it("キーボードで再生位置を変えても、止めた音声は鳴らさない", () => {
      const [audio] = renderAudio("voice");
      const { receive, playedUrls } = simulatePlayback(audio);
      enhanceArticleAudio(document);
      receive(4);

      fireEvent.input(slider(), { target: { value: "50" } });

      expect(audio.currentTime).toBe(2);
      expect(screen.getByText("0:02 / 0:04")).toBeVisible();
      expect(playedUrls).toEqual([]);
    });

    it.each<PlaybackCase>([
      { state: "まだ鳴らしていない", operate: () => {} },
      {
        state: "元のURLで鳴り始めた",
        operate: ({ pressPlay, receive, advanceTo }) => {
          pressPlay();
          receive(4);
          advanceTo(1.5);
        },
      },
    ])("読み込みを待つ間に、$state音声の波形を押すと、読み込んでから、押した位置で鳴らす", async ({
      operate,
    }) => {
      const [audio] = renderAudio("voice");
      const playback = simulatePlayback(audio);
      const { finishLoading } = holdLoading();
      enhanceArticleAudio(document);
      approach(audio);
      operate(playback);

      tapWaveform(0.5);
      // 別の位置の音を聞かせずに待つ
      expect(audio.muted).toBe(true);
      await finishLoading();
      playback.receive(4);

      expect(audio.src).toBe("blob:loaded");
      expect(audio.currentTime).toBe(2);
      expect(audio.paused).toBe(false);
      expect(audio.muted).toBe(false);
    });

    it("元のURLで鳴り始めた音声は、読み込んだ音声へ差し替えてから、押した位置で鳴らす", async () => {
      const [audio] = renderAudio("voice");
      const { pressPlay, receive, advanceTo } = simulatePlayback(audio);
      const { finishLoading } = holdLoading();
      enhanceArticleAudio(document);
      approach(audio);
      pressPlay();
      receive(4);
      advanceTo(1.5);
      await finishLoading();

      tapWaveform(0.5);
      receive(4);

      expect(audio.src).toBe("blob:loaded");
      expect(audio.currentTime).toBe(2);
      expect(audio.paused).toBe(false);
    });

    it("読み込みを待つ間に元のURLの音声が終わっても、押した位置で鳴らす", async () => {
      const [audio] = renderAudio("voice");
      const { receive, playToEnd } = simulatePlayback(audio);
      const { finishLoading } = holdLoading();
      enhanceArticleAudio(document);
      approach(audio);
      tapWaveform(0.5);
      receive(4);

      playToEnd();
      await finishLoading();
      receive(4);

      expect(audio.currentTime).toBe(2);
      expect(audio.paused).toBe(false);
    });

    it("波形をなぞって行の外へ出たときに、周りの文字を選択させない", () => {
      renderAudio("voice");
      enhanceArticleAudio(document);
      const waveform = slider().parentElement as HTMLElement;

      // Safariは、押した場所に文字がなくても、そこから選択を始める
      const isSelectionAllowed = fireEvent.mouseDown(waveform);

      expect(isSelectionAllowed).toBe(false);
    });

    it("標準の操作部で先に再生を始めた音声も、一時停止できる", () => {
      const [audio] = renderAudio("voice");
      simulatePlayback(audio).pressPlay();
      enhanceArticleAudio(document);

      press("一時停止: voice");

      expect(audio.paused).toBe(true);
    });

    it("再生に失敗しても、読み込みを待つ間は、再生できないと示さない", async () => {
      const [audio] = renderAudio("voice");
      const { fail } = simulatePlayback(audio);
      const { finishLoading } = holdLoading();
      enhanceArticleAudio(document);
      approach(audio);
      press("再生: voice");

      fail();

      expect(screen.getByRole("status")).toBeEmptyDOMElement();
      expect(screen.getByRole("button", { name: "一時停止: voice" })).toBeVisible();
      await finishLoading();
    });

    it("読み込みにも再生にも失敗すると、再生できないと示し、もう一度押すと読み込み直して鳴らす", async () => {
      loadAudioUrl.mockRejectedValueOnce(new Error("offline"));
      const [audio] = renderAudio("voice");
      const { fail } = simulatePlayback(audio);
      enhanceArticleAudio(document);
      approach(audio);
      press("再生: voice");
      fail();
      await vi.waitFor(() =>
        expect(screen.getByRole("status")).toHaveTextContent("再生できません"),
      );

      press("再生: voice");

      await vi.waitFor(() => expect(audio.src).toBe("blob:loaded"));
      expect(audio.paused).toBe(false);
      expect(screen.getByRole("status")).toBeEmptyDOMElement();
    });

    it("再生前にブラウザがBlobの形式に対応していないと分かれば、元のURLから鳴らす", async () => {
      const [audio] = renderAudio("voice");
      const { fail, playedUrls } = simulatePlayback(audio);
      const original = audio.src;
      enhanceArticleAudio(document);
      approach(audio);
      await vi.waitFor(() => expect(audio.src).toBe("blob:loaded"));

      fail();
      expect(audio.src).toBe(original);
      press("再生: voice");

      expect(playedUrls).toEqual([original]);
      expect(loadAudioUrl).toHaveBeenCalledTimes(1);
    });

    it("読み込んだ音声を再生できないときは、もう一度押すと、元のURLから読み込み直す", async () => {
      const [audio] = renderAudio("voice");
      const { fail } = simulatePlayback(audio);
      enhanceArticleAudio(document);
      approach(audio);
      await vi.waitFor(() => expect(audio.src).toBe("blob:loaded"));
      press("再生: voice");
      fail();

      press("再生: voice");

      expect(loadAudioUrl).toHaveBeenCalledTimes(2);
      expect(loadAudioUrl).toHaveBeenLastCalledWith("http://localhost:3000/voice.flac");
    });
  });
});
