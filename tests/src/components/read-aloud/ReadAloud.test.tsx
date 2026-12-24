import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReadAloud } from "@/components/read-aloud";
import { takeOverPlayback } from "@/lib/audioPlayback";

const loadSpeech = vi.fn<(text: string) => Promise<string>>();
const revokeObjectURL = vi.fn();
vi.mock("@/components/read-aloud/loadSpeech", () => ({
  loadSpeech: (text: string) => loadSpeech(text),
}));

let audio: HTMLAudioElement;

const activeText = () => document.querySelector(".read-aloud-active")?.textContent;
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
/** 記事を読み上げ始め、最初の段落が鳴るまで待つ */
const startReading = async () => {
  press("記事を読み上げる");
  await screen.findByRole("button", { name: "一時停止" });
};
/** 次の再生を、結果を決めるまで待たせる */
const holdNextPlay = () => {
  const playing = Promise.withResolvers<void>();
  vi.mocked(HTMLMediaElement.prototype.play).mockReturnValueOnce(playing.promise);
  return playing;
};

describe("ReadAloud", () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div class="article-reading-content"><h2>見出し</h2><p>段落1。</p><p>段落2。</p></div>`;
    loadSpeech.mockImplementation(async (text) => `blob:${text}`);
    vi.stubGlobal("URL", Object.assign(URL, { revokeObjectURL }));
    vi.stubGlobal(
      "Audio",
      class {
        constructor() {
          audio = document.createElement("audio");
          // biome-ignore lint/correctness/noConstructorReturn: hookが作るaudioをテストから参照するため
          return audio;
        }
      },
    );
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it("押すまで音声を読み込まない", () => {
    render(<ReadAloud />);

    expect(loadSpeech).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "記事を読み上げる" })).toBeVisible();
  });

  it("先頭から再生し、読み終えると次の段落へ進み、最後で終わる", async () => {
    render(<ReadAloud />);
    press("記事を読み上げる");

    await screen.findByRole("button", { name: "一時停止" });
    expect(activeText()).toBe("見出し");

    for (const text of ["段落1。", "段落2。"]) {
      fireEvent.ended(audio);
      await screen.findByRole("button", { name: "一時停止" });
      expect(activeText()).toBe(text);
    }

    fireEvent.ended(audio);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "記事を読み上げる" })).toBeEnabled(),
    );
    expect(activeText()).toBeUndefined();
    expect(revokeObjectURL.mock.calls.map(([url]) => url)).toEqual([
      "blob:見出し",
      "blob:段落1。",
      "blob:段落2。",
    ]);
  });

  it("音声の読み込み中に、再生の許可を得るための無音が終わっても、次の段落へ進まない", async () => {
    loadSpeech.mockReturnValue(new Promise(() => {}));
    render(<ReadAloud />);
    press("記事を読み上げる");

    fireEvent.ended(audio);

    expect(activeText()).toBe("見出し");
    expect(screen.getByText("音声を読み込み中")).toBeVisible();
  });

  it("読み込みを待つ間に次の段落へ移ると、前の段落を再生しない", async () => {
    let finishFirst: (url: string) => void = () => {};
    loadSpeech.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finishFirst = resolve;
        }),
    );
    render(<ReadAloud />);
    press("記事を読み上げる");
    press("次の段落");
    await screen.findByRole("button", { name: "一時停止" });

    finishFirst("blob:見出し");

    await waitFor(() => expect(decodeURI(audio.src)).toBe("blob:段落1。"));
    expect(activeText()).toBe("段落1。");
  });

  it("一時停止と再開、速さの変更ができる", async () => {
    render(<ReadAloud />);
    await startReading();
    const pause = vi.mocked(HTMLMediaElement.prototype.pause).mockClear();

    press("一時停止");
    expect(pause).toHaveBeenCalledOnce();
    press("再生");
    await screen.findByRole("button", { name: "一時停止" });

    press("読み上げの速さ 1倍");
    expect(audio.playbackRate).toBe(1.25);
  });

  describe("ページ内の別の音声が始まった場合", () => {
    it("読んでいる途中なら一時停止し、止めた位置から再開できる", async () => {
      render(<ReadAloud />);
      await startReading();
      const pause = vi.mocked(HTMLMediaElement.prototype.pause).mockClear();
      const changeSource = vi.spyOn(audio, "src", "set");

      act(() => takeOverPlayback(() => {}));
      expect(pause).toHaveBeenCalledOnce();

      press("再生");
      await screen.findByRole("button", { name: "一時停止" });
      expect(activeText()).toBe("見出し");
      expect(changeSource).not.toHaveBeenCalled();
    });

    it("段落の音声を読み込む間なら一時停止し、その段落から再開できる", async () => {
      const loading = Promise.withResolvers<string>();
      loadSpeech.mockResolvedValueOnce("blob:見出し").mockReturnValueOnce(loading.promise);
      render(<ReadAloud />);
      await startReading();
      press("次の段落");

      act(() => takeOverPlayback(() => {}));
      await act(async () => loading.resolve("blob:段落1。"));
      expect(decodeURI(audio.src)).toBe("blob:見出し");

      press("再生");
      await screen.findByRole("button", { name: "一時停止" });
      expect(activeText()).toBe("段落1。");
      expect(decodeURI(audio.src)).toBe("blob:段落1。");
    });

    it("段落が鳴り始める前なら一時停止し、その段落から再開できる", async () => {
      render(<ReadAloud />);
      await startReading();
      const playing = holdNextPlay();
      await act(async () => press("次の段落"));

      await act(async () => {
        takeOverPlayback(() => {});
        // ブラウザは、鳴り始める前に止めた再生を失敗として扱う
        playing.reject(new DOMException("", "AbortError"));
      });

      press("再生");
      await screen.findByRole("button", { name: "一時停止" });
      expect(activeText()).toBe("段落1。");
    });

    it("再開した直後なら、一時停止のままにする", async () => {
      render(<ReadAloud />);
      await startReading();
      press("一時停止");
      const playing = holdNextPlay();
      press("再生");

      await act(async () => {
        takeOverPlayback(() => {});
        // ブラウザは、読み込み済みの音声の再生を、直後に止めても成功として扱う
        playing.resolve();
      });

      expect(screen.getByRole("button", { name: "再生" })).toBeEnabled();
    });

    it("読み込めない段落から前の段落へ戻った直後なら、戻った段落から再開できる", async () => {
      loadSpeech.mockImplementation(async (text) => {
        if (text === "段落2。") throw new Error("offline");
        return `blob:${text}`;
      });
      render(<ReadAloud />);
      await startReading();
      await act(async () => press("次の段落"));
      press("次の段落");
      await screen.findByText("読み上げできません");
      const playing = holdNextPlay();
      await act(async () => press("前の段落"));

      await act(async () => {
        takeOverPlayback(() => {});
        playing.reject(new DOMException("", "AbortError"));
      });

      press("再生");
      await screen.findByRole("button", { name: "一時停止" });
      expect(activeText()).toBe("段落1。");
    });

    it("読み上げできない状態なら、そのことを示し続ける", async () => {
      loadSpeech.mockRejectedValue(new Error("offline"));
      render(<ReadAloud />);
      press("記事を読み上げる");
      await screen.findByText("読み上げできません");

      act(() => takeOverPlayback(() => {}));

      expect(screen.getByText("読み上げできません")).toBeVisible();
    });
  });

  it("音声を用意できないときは、読み上げできないことを示す", async () => {
    loadSpeech.mockRejectedValue(new Error("offline"));
    render(<ReadAloud />);
    press("記事を読み上げる");

    expect(await screen.findByText("読み上げできません")).toBeVisible();
  });

  it("再開できないときは、読み上げできないことを示す", async () => {
    render(<ReadAloud />);
    await startReading();
    press("一時停止");
    holdNextPlay().reject(new DOMException("", "NotSupportedError"));

    press("再生");

    expect(await screen.findByText("読み上げできません")).toBeVisible();
  });
});
