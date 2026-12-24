import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FlowFigure } from "@/components/article/tts/FlowFigure";
import { takeOverPlayback } from "@/lib/audioPlayback";

const loadAudioUrl = vi.fn<(path: string) => Promise<string>>();
vi.mock("@/lib/audioPlayback", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/audioPlayback")>()),
  loadAudioUrl: (path: string) => loadAudioUrl(path),
}));

let audio: HTMLAudioElement;

const slider = () => screen.getByRole("slider", { name: "進んだ回数" });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
/** 音を聴き始め、読み込みが終わるまで待つ */
const listen = async () => {
  press("この時点の音を聴く");
  await act(async () => {});
};

describe("FlowFigure", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    loadAudioUrl.mockReset().mockImplementation(async (path) => `blob:${path}`);
    vi.stubGlobal(
      "Audio",
      class {
        constructor() {
          audio = document.createElement("audio");
          Object.defineProperty(audio, "currentTime", { value: 0, writable: true });
          // biome-ignore lint/correctness/noConstructorReturn: hookが作るaudioをテストから参照するため
          return audio;
        }
      },
    );
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("流すと、雑音から声が完成するまで進んで止まる", () => {
    render(<FlowFigure />);
    expect(screen.getByText(/雑音だけの状態です/)).toBeVisible();

    press("流す");
    act(() => vi.advanceTimersByTime(10_000));

    expect(slider()).toHaveValue("40");
    expect(screen.getByText("声が完成しました。")).toBeVisible();
    expect(screen.getByRole("button", { name: "流す" })).toBeVisible();
  });

  it("流れている途中でつまみを動かすと、選んだ回で止まる", () => {
    render(<FlowFigure />);
    press("流す");

    fireEvent.change(slider(), { target: { value: "20" } });
    act(() => vi.advanceTimersByTime(10_000));

    expect(slider()).toHaveValue("20");
    expect(slider()).toHaveAttribute("aria-valuetext", "20 / 40回（雑音の割合 50%）");
  });

  it("選んだ回の音を再生し、終わると聴く前に戻る", async () => {
    render(<FlowFigure />);
    fireEvent.change(slider(), { target: { value: "8" } });
    await listen();

    expect(audio.src).toMatch(/\/flow\/08\.mp3$/);
    expect(screen.getByRole("button", { name: "音を止める" })).toBeVisible();

    fireEvent.ended(audio);
    expect(screen.getByRole("button", { name: "この時点の音を聴く" })).toBeVisible();
  });

  it("再生の許可を得るための無音が終わっても、選んだ回の音を待つ", () => {
    loadAudioUrl.mockReturnValue(new Promise(() => {}));
    render(<FlowFigure />);
    press("この時点の音を聴く");

    fireEvent.ended(audio);

    expect(screen.getByRole("button", { name: "音を止める" })).toBeVisible();
  });

  it("聴いている途中でつまみを動かすと、同じ位置から選んだ回の音に変わる", async () => {
    render(<FlowFigure />);
    await listen();
    audio.currentTime = 1.5;

    fireEvent.change(slider(), { target: { value: "40" } });
    await act(async () => {});

    expect(audio.src).toMatch(/\/flow\/40\.mp3$/);
    expect(audio.currentTime).toBe(1.5);
  });

  it("聴いている途中でつまみを動かすと、選んだ回の音を読み込む間は、前の回の音を止める", async () => {
    render(<FlowFigure />);
    await listen();
    const pause = vi.mocked(HTMLMediaElement.prototype.pause).mockClear();
    loadAudioUrl.mockReturnValue(new Promise(() => {}));

    fireEvent.change(slider(), { target: { value: "40" } });

    expect(pause).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "音を止める" })).toBeVisible();
  });

  it("流し始めると音を止め、聴き始めると流れを止める", async () => {
    render(<FlowFigure />);
    await listen();
    press("流す");
    expect(screen.getByRole("button", { name: "この時点の音を聴く" })).toBeVisible();

    await listen();
    expect(screen.getByRole("button", { name: "流す" })).toBeVisible();
  });

  it("ページ内の別の音声が始まると、音を止める", async () => {
    render(<FlowFigure />);
    await listen();
    const pause = vi.mocked(HTMLMediaElement.prototype.pause).mockClear();

    act(() => takeOverPlayback(() => {}));

    expect(pause).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "この時点の音を聴く" })).toBeVisible();
  });

  it("止めるのと同時に読み込みが終わっても、音を鳴らさない", async () => {
    const loading = Promise.withResolvers<string>();
    loadAudioUrl.mockReturnValue(loading.promise);
    render(<FlowFigure />);
    press("この時点の音を聴く");

    await act(async () => {
      takeOverPlayback(() => {});
      loading.resolve("blob:/flow/00.mp3");
    });

    expect(audio.src).not.toMatch(/^blob:/);
    expect(screen.getByRole("button", { name: "この時点の音を聴く" })).toBeVisible();
  });

  it("鳴り始める前に止めても、再生できないとは示さない", async () => {
    const playing = Promise.withResolvers<void>();
    vi.mocked(HTMLMediaElement.prototype.play)
      .mockResolvedValueOnce()
      .mockReturnValueOnce(playing.promise);
    render(<FlowFigure />);
    await listen();

    await act(async () => {
      takeOverPlayback(() => {});
      // ブラウザは、鳴り始める前に止めた再生を失敗として扱う
      playing.reject(new DOMException("", "AbortError"));
    });

    expect(screen.queryByText(/音声を再生できません/)).not.toBeInTheDocument();
  });

  it("音声を読み込めない場合は再生できないことを示し、もう一度試せる", async () => {
    loadAudioUrl.mockRejectedValueOnce(new Error("offline"));
    render(<FlowFigure />);
    await listen();
    expect(screen.getByText(/音声を再生できません/)).toBeVisible();

    await listen();
    expect(screen.queryByText(/音声を再生できません/)).not.toBeInTheDocument();
    expect(audio.src).toMatch(/\/flow\/00\.mp3$/);
  });

  it("聴いている途中で選んだ回の音を読み込めない場合は、鳴っていた音も止める", async () => {
    render(<FlowFigure />);
    await listen();
    const pause = vi.mocked(HTMLMediaElement.prototype.pause).mockClear();
    loadAudioUrl.mockRejectedValueOnce(new Error("offline"));

    fireEvent.change(slider(), { target: { value: "40" } });
    await act(async () => {});

    expect(pause).toHaveBeenCalledOnce();
    expect(screen.getByText(/音声を再生できません/)).toBeVisible();
  });
});
