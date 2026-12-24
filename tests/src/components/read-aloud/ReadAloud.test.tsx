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
    press("記事を読み上げる");
    await screen.findByRole("button", { name: "一時停止" });

    press("一時停止");
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
    press("再生");
    await screen.findByRole("button", { name: "一時停止" });

    press("読み上げの速さ 1倍");
    expect(audio.playbackRate).toBe(1.25);
  });

  it("ページ内の別の音声が始まると一時停止し、同じ段落から再開できる", async () => {
    render(<ReadAloud />);
    press("記事を読み上げる");
    await screen.findByRole("button", { name: "一時停止" });

    act(() => takeOverPlayback(() => {}));
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
    expect(activeText()).toBe("見出し");

    press("再生");
    await screen.findByRole("button", { name: "一時停止" });
    expect(activeText()).toBe("見出し");
  });

  it("読み込み中にページ内の別の音声が始まると、読み上げを終える", () => {
    loadSpeech.mockReturnValue(new Promise(() => {}));
    render(<ReadAloud />);
    press("記事を読み上げる");

    act(() => takeOverPlayback(() => {}));

    expect(screen.getByRole("button", { name: "記事を読み上げる" })).toBeEnabled();
    expect(activeText()).toBeUndefined();
  });

  it("音声を用意できないときは、読み上げできないことを示す", async () => {
    loadSpeech.mockRejectedValue(new Error("offline"));
    render(<ReadAloud />);
    press("記事を読み上げる");

    expect(await screen.findByText("読み上げできません")).toBeVisible();
  });
});
