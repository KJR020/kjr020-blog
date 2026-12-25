/** 雑音から声ができるまでの計算の回数 */
export const FLOW_STEPS = 40;
/** 1コマで進む回数。途中の画像と音声を、この間隔で用意している */
export const FLOW_STRIDE = 2;

export type FlowProgress = {
  /** 進んだ計算の回数。0は雑音だけの状態 */
  step: number;
  isRunning: boolean;
};

/** 1コマ進め、声が完成したら止める。 */
export function advanceFlow(current: FlowProgress): FlowProgress {
  const step = Math.min(current.step + FLOW_STRIDE, FLOW_STEPS);
  return { step, isRunning: step < FLOW_STEPS };
}

/** 流れているときは止め、止まっているときは流す。声が完成した後は、雑音から流し直す。 */
export function toggleFlow({ step, isRunning }: FlowProgress): FlowProgress {
  if (isRunning) return { step, isRunning: false };
  return { step: step === FLOW_STEPS ? 0 : step, isRunning: true };
}

export function formatFlowStep(step: number): string {
  const noisePercentage = Math.round((1 - step / FLOW_STEPS) * 100);
  return `${step} / ${FLOW_STEPS}回（雑音の割合 ${noisePercentage}%）`;
}

/** 途中の状態から読み取れることを文で返す。境目は、書き出した画像を見て決めた。 */
export function describeFlowStep(step: number): string {
  if (step === 0) return "雑音だけの状態です。ここから始めます。";
  if (step < 8) return "まだほとんど雑音です。音の途切れるところが少しずつ現れます。";
  if (step < 16) return "言葉の区切りが見えてきました。";
  if (step < 24) return "声の高さを表す横縞が現れ始めました。";
  if (step < FLOW_STEPS) return "横縞がはっきりし、細かい部分が整っていきます。";
  return "声が完成しました。";
}
