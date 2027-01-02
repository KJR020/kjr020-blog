import { describe, expect, it } from "vitest";
import { speechAudioPath, toSpeechText } from "@/lib/speechText";

describe("toSpeechText", () => {
  it.each([
    ["半二重と全二重", "半二重と全二重。"],
    ["次の3つから選びます。", "次の3つから選びます。"],
    ["何をしているのか？", "何をしているのか？"],
    ["内容は次のとおり：", "内容は次のとおり。"],
  ])("「%s」を、言い切る文「%s」にする", (text, expected) => {
    expect(toSpeechText(text)).toBe(expected);
  });

  it("読み間違える語を、読みに置き換える", () => {
    expect(toSpeechText("VADで区切る。")).toBe("ブイエーディーで区切る。");
    expect(toSpeechText("TL;DR")).toBe("要約。");
  });

  it("小型音声合成モデルの名前を日本語で読む", () => {
    expect(toSpeechText("mame-tts、kome-tts、awa-ttsの順です。")).toBe(
      "マメティーティーエス、コメティーティーエス、アワティーティーエスの順です。",
    );
  });

  it("負の数の符号と引き算の記号を、読みに置き換える", () => {
    expect(toSpeechText("平均は−19.0dBです。")).toBe("平均はマイナス19.0dBです。");
    expect(toSpeechText("雑音 − 音声")).toBe("雑音 引く 音声。");
  });
});

describe("speechAudioPath", () => {
  it("同じ文には同じパス、違う文には違うパスを返す", async () => {
    const path = await speechAudioPath("本文。");

    expect(path).toMatch(/^\/read-aloud\/[0-9a-f]{24}\.mp3$/);
    expect(await speechAudioPath("本文。")).toBe(path);
    expect(await speechAudioPath("別の本文。")).not.toBe(path);
  });
});
