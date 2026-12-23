import { describe, expect, it } from "vitest";
import {
  advanceDuplexConversation,
  createDuplexConversation,
  describeDuplexFrame,
} from "@/lib/duplexConversation";

/** ユーザーの発話の有無を並べて渡し、フレームを進める */
function run(userTalking: readonly boolean[]) {
  return userTalking.reduce(advanceDuplexConversation, createDuplexConversation());
}

const repeat = (isTalking: boolean, count: number) => Array<boolean>(count).fill(isTalking);

describe("advanceDuplexConversation", () => {
  it("誰も割り込まなければ、Moshiが話し終えてから無音とPADを生成し続ける", () => {
    const { frames } = run(repeat(false, 25));

    expect(frames).toHaveLength(25);
    expect(frames[0]).toMatchObject({ isMoshiTalking: true, text: "Hi" });
    expect(frames.at(-1)).toMatchObject({ isMoshiTalking: false, text: null });
  });

  it("割り込まれると、二人の発話が重なったあとでMoshiが譲る", () => {
    const { frames } = run([...repeat(false, 5), ...repeat(true, 5)]);

    expect(frames.slice(5).map((frame) => frame.isMoshiTalking)).toEqual([
      true,
      true,
      true,
      false,
      false,
    ]);
  });

  it("短い相づちでは、Moshiが話し続ける", () => {
    const { frames } = run([...repeat(false, 5), true, true, false, false]);

    expect(frames.every((frame) => frame.isMoshiTalking)).toBe(true);
  });

  it("ユーザーが話し終えると、少し待ってから次の文を話す", () => {
    const { frames } = run([...repeat(false, 5), ...repeat(true, 6), ...repeat(false, 5)]);

    expect(frames.at(-2)?.isMoshiTalking).toBe(true);
    expect(frames.at(-2)?.text).toBe("Sure");
    expect(frames.at(-3)?.isMoshiTalking).toBe(false);
  });

  it("長く進めても、残すフレーム数は増え続けない", () => {
    const { frames } = run(repeat(false, 200));

    expect(frames.length).toBeLessThan(50);
    expect(frames.at(-1)?.id).toBe(199);
  });
});

describe("describeDuplexFrame", () => {
  it.each([
    [true, true, "二人が同時に話しています"],
    [true, false, "ユーザーが話し、Moshiは無音を生成しています"],
    [false, true, "Moshiが話し、ユーザー側の無音も入力されています"],
    [false, false, "二人とも黙っていて、Moshiは無音を生成しています"],
  ])("ユーザーの発話が%s、Moshiの発話が%sのとき「%s」と示す", (isUserTalking, isMoshiTalking, expected) => {
    expect(describeDuplexFrame({ id: 0, isUserTalking, isMoshiTalking, text: null })).toBe(
      expected,
    );
  });

  it("始める前は停止中と示す", () => {
    expect(describeDuplexFrame(undefined)).toBe("停止しています");
  });
});
