import { describe, expect, it } from "vitest";
import {
  advanceFlow,
  describeFlowStep,
  FLOW_STEPS,
  formatFlowStep,
  toggleFlow,
} from "@/lib/ttsFlow";

describe(advanceFlow, () => {
  it("2回分だけ進み、流れ続ける", () => {
    expect(advanceFlow({ step: 6, isRunning: true })).toEqual({ step: 8, isRunning: true });
  });

  it("声が完成すると止まる", () => {
    expect(advanceFlow({ step: 38, isRunning: true })).toEqual({
      step: FLOW_STEPS,
      isRunning: false,
    });
  });
});

describe(toggleFlow, () => {
  it("止まっている場合は、表示している回から流す", () => {
    expect(toggleFlow({ step: 10, isRunning: false })).toEqual({ step: 10, isRunning: true });
  });

  it("流れている場合は、表示している回で止める", () => {
    expect(toggleFlow({ step: 10, isRunning: true })).toEqual({ step: 10, isRunning: false });
  });

  it("声が完成している場合は、雑音から流し直す", () => {
    expect(toggleFlow({ step: FLOW_STEPS, isRunning: false })).toEqual({
      step: 0,
      isRunning: true,
    });
  });
});

describe(formatFlowStep, () => {
  it.each([
    [0, "0 / 40回（雑音の割合 100%）"],
    [10, "10 / 40回（雑音の割合 75%）"],
    [FLOW_STEPS, "40 / 40回（雑音の割合 0%）"],
  ])("%i回進んだ場合は「%s」と示す", (step, expected) => {
    expect(formatFlowStep(step)).toBe(expected);
  });
});

describe(describeFlowStep, () => {
  it.each([
    [0, "雑音だけの状態です。"],
    [2, "まだほとんど雑音です。"],
    [8, "言葉の区切りが見えてきました。"],
    [16, "横縞が現れ始めました。"],
    [24, "横縞がはっきりし、"],
    [38, "横縞がはっきりし、"],
    [FLOW_STEPS, "声が完成しました。"],
  ])("%i回進んだ場合の説明に「%s」を含む", (step, expected) => {
    expect(describeFlowStep(step)).toContain(expected);
  });
});
