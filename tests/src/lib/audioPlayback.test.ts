import { afterEach, describe, expect, it, vi } from "vitest";
import { loadAudioUrl, takeOverPlayback } from "@/lib/audioPlayback";

describe(loadAudioUrl, () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("音声の全体を読み込み、BlobのURLを返す", async () => {
    const audio = new Blob(["audio"]);
    const createObjectURL = vi.fn(() => "blob:audio");
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL }));
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: true, blob: async () => audio })),
    );

    await expect(loadAudioUrl("/voice.mp3")).resolves.toBe("blob:audio");
    expect(fetch).toHaveBeenCalledWith("/voice.mp3");
    expect(createObjectURL).toHaveBeenCalledWith(audio);
  });

  it("音声がない場合は失敗する", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: false, status: 404 })),
    );

    await expect(loadAudioUrl("/missing.mp3")).rejects.toThrow("404");
  });
});

describe(takeOverPlayback, () => {
  it("別の音声が始まると、先に鳴っていた音声だけを止める", () => {
    const [first, second, third] = [vi.fn(), vi.fn(), vi.fn()];

    takeOverPlayback(first);
    takeOverPlayback(second);
    expect(first).toHaveBeenCalledOnce();

    takeOverPlayback(third);
    expect(first).toHaveBeenCalledOnce();
    expect(second).toHaveBeenCalledOnce();
    expect(third).not.toHaveBeenCalled();
  });

  it("同じ音声が続けて再生を始めても、自分を止めない", () => {
    const interrupt = vi.fn();

    takeOverPlayback(interrupt);
    takeOverPlayback(interrupt);

    expect(interrupt).not.toHaveBeenCalled();
  });
});
