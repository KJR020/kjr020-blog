import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enhanceArticleAudio } from "@/lib/articleAudio";

const loadAudioUrl = vi.fn<(path: string) => Promise<string>>();
vi.mock("@/lib/audioPlayback", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/audioPlayback")>()),
  loadAudioUrl: (path: string) => loadAudioUrl(path),
}));

const revokeObjectURL = vi.fn();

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

describe(enhanceArticleAudio, () => {
  beforeEach(() => {
    observers = [];
    loadAudioUrl.mockReset().mockResolvedValue("blob:loaded");
    revokeObjectURL.mockReset();
    vi.stubGlobal("IntersectionObserver", TestIntersectionObserver);
    vi.stubGlobal("URL", Object.assign(URL, { revokeObjectURL }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("画面に近づいたときに読み込み、読み込んだ音声へ差し替える", async () => {
    const [audio] = renderAudio("voice");
    enhanceArticleAudio(document);
    expect(loadAudioUrl).not.toHaveBeenCalled();

    approach(audio);

    await vi.waitFor(() => expect(audio.src).toBe("blob:loaded"));
    expect(loadAudioUrl).toHaveBeenCalledExactlyOnceWith("http://localhost:3000/voice.flac");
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

  it.each([
    { state: "再生中", paused: false, currentTime: 0 },
    { state: "途中で一時停止中", paused: true, currentTime: 1.5 },
  ])("読み込みを終えたときに$stateの音声は、差し替えずに、読み込んだ音声を解放する", async ({
    paused,
    currentTime,
  }) => {
    const [audio] = renderAudio("voice");
    vi.spyOn(audio, "paused", "get").mockReturnValue(paused);
    vi.spyOn(audio, "currentTime", "get").mockReturnValue(currentTime);
    enhanceArticleAudio(document);

    approach(audio);

    await vi.waitFor(() => expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith("blob:loaded"));
    expect(audio.src).toBe("http://localhost:3000/voice.flac");
  });

  it("読み込みを終えたときに再生に失敗している音声は、差し替える", async () => {
    const [audio] = renderAudio("voice");
    vi.spyOn(audio, "paused", "get").mockReturnValue(false);
    Object.defineProperty(audio, "error", { value: { code: 4 } });
    enhanceArticleAudio(document);

    approach(audio);

    await vi.waitFor(() => expect(audio.src).toBe("blob:loaded"));
  });

  it("読み込みを終えた後で再生に失敗した音声も、差し替える", async () => {
    const [audio] = renderAudio("voice");
    vi.spyOn(audio, "paused", "get").mockReturnValue(false);
    enhanceArticleAudio(document);
    approach(audio);
    await vi.waitFor(() => expect(revokeObjectURL).toHaveBeenCalledOnce());

    Object.defineProperty(audio, "error", { value: { code: 4 } });
    audio.dispatchEvent(new Event("error"));

    await vi.waitFor(() => expect(audio.src).toBe("blob:loaded"));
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
    const pauseFirst = vi.spyOn(first, "pause").mockReturnValue();
    const pauseSecond = vi.spyOn(second, "pause").mockReturnValue();
    enhanceArticleAudio(document);

    first.dispatchEvent(new Event("play"));
    second.dispatchEvent(new Event("play"));

    expect(pauseFirst).toHaveBeenCalledOnce();
    expect(pauseSecond).not.toHaveBeenCalled();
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
