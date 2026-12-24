import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enhanceArticleAudio } from "@/lib/articleAudio";

const loadAudioUrl = vi.fn<(path: string) => Promise<string>>();
vi.mock("@/lib/audioPlayback", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/audioPlayback")>()),
  loadAudioUrl: (path: string) => loadAudioUrl(path),
}));

/** 監視を始めた要素と、近づいたことを知らせる関数 */
let approach: Map<Element, () => void>;

class TestIntersectionObserver {
  private readonly notify: (entries: { isIntersecting: boolean }[]) => void;

  constructor(notify: (entries: { isIntersecting: boolean }[]) => void) {
    this.notify = notify;
  }

  observe(element: Element) {
    this.notify([{ isIntersecting: false }]);
    approach.set(element, () => this.notify([{ isIntersecting: true }]));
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
    approach = new Map();
    loadAudioUrl.mockReset().mockResolvedValue("blob:loaded");
    vi.stubGlobal("IntersectionObserver", TestIntersectionObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("画面に近づいたときに読み込み、読み込んだ音声へ差し替える", async () => {
    const [audio] = renderAudio("voice");
    enhanceArticleAudio(document);
    expect(loadAudioUrl).not.toHaveBeenCalled();

    approach.get(audio)?.();

    await vi.waitFor(() => expect(audio.src).toBe("blob:loaded"));
    expect(loadAudioUrl).toHaveBeenCalledExactlyOnceWith("http://localhost:3000/voice.flac");
  });

  it("差し替える前の音声を、ブラウザに読み込ませない", async () => {
    const [audio] = renderAudio("voice");
    const loadedUrls: string[] = [];
    // ブラウザは、preloadをnoneから変えた時点のURLを読み込み始める
    vi.spyOn(audio, "preload", "set").mockImplementation(() => loadedUrls.push(audio.src));
    enhanceArticleAudio(document);

    approach.get(audio)?.();

    await vi.waitFor(() => expect(loadedUrls).toEqual(["blob:loaded"]));
  });

  it("読み込みを待つ間に再生が始まった場合は、差し替えない", async () => {
    let finishLoading: (url: string) => void = () => {};
    loadAudioUrl.mockReturnValue(
      new Promise((resolve) => {
        finishLoading = resolve;
      }),
    );
    const [audio] = renderAudio("voice");
    enhanceArticleAudio(document);
    approach.get(audio)?.();

    vi.spyOn(audio, "paused", "get").mockReturnValue(false);
    finishLoading("blob:loaded");
    await Promise.resolve();
    await Promise.resolve();

    expect(audio.src).toBe("http://localhost:3000/voice.flac");
  });

  it("読み込めない場合は、元の音声のまま残す", async () => {
    loadAudioUrl.mockRejectedValue(new Error("offline"));
    const [audio] = renderAudio("voice");
    enhanceArticleAudio(document);

    approach.get(audio)?.();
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

    approach.get(audio)?.();

    await vi.waitFor(() => expect(audio.src).toBe("blob:loaded"));
    expect(loadAudioUrl).toHaveBeenCalledOnce();
  });
});
