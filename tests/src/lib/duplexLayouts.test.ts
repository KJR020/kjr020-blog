import { describe, expect, it } from "vitest";
import { CONVERSATION_TIMES, countSteps, DUPLEX_LAYOUTS } from "@/lib/duplexLayouts";

describe("DUPLEX_LAYOUTS", () => {
  it("並列と足し算では、二人分の音声でもステップ数が会話の長さと同じになる", () => {
    const steps = Object.fromEntries(
      DUPLEX_LAYOUTS.map((layout) => [layout.id, countSteps(layout)]),
    );

    expect(steps).toEqual({ parallel: 8, flat: 18, interleaved: 16, sum: 8 });
  });

  it.each(DUPLEX_LAYOUTS)("$modelの並べ方が、二人の全時刻の音声を1回ずつ含む", ({ chunks }) => {
    const cells = chunks.flat(2);
    const timesOf = (kind: string) =>
      cells.filter((cell) => cell.kind === kind || cell.kind === "sum").map((cell) => cell.time);

    expect(timesOf("user")).toEqual([...CONVERSATION_TIMES]);
    expect(timesOf("agent")).toEqual([...CONVERSATION_TIMES]);
  });
});
