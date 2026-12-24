/** 1フレーム(80ミリ秒)に流れる内容 */
export type DuplexFrame = {
  id: number;
  isUserTalking: boolean;
  isMoshiTalking: boolean;
  /** Moshiのテキスト。nullはパディング(PAD) */
  text: string | null;
};

export type DuplexConversation = {
  frames: readonly DuplexFrame[];
  mode: "listening" | "speaking";
  /** 話している文と、その文で次に出すトークンの位置 */
  sentenceIndex: number;
  tokenIndex: number;
  hasHeardUser: boolean;
  /** ユーザーが黙っているフレーム数と、発話が重なっているフレーム数 */
  silentFrames: number;
  overlappedFrames: number;
};

/** 図に残すフレーム数。画面幅に収まらない分はCSSで隠す */
const MAX_FRAMES = 32;
/** 返事を始める、または相手に譲るまでのフレーム数。説明用の値で、モデルの仕様ではない */
const REACTION_FRAMES = 3;

const PAD = null;
const SENTENCES: readonly (readonly (string | null)[])[] = [
  [
    "Hi",
    PAD,
    "how",
    "are",
    PAD,
    "you",
    PAD,
    "today",
    PAD,
    PAD,
    "I",
    "am",
    PAD,
    "here",
    PAD,
    "to",
    "talk",
    PAD,
  ],
  [
    "Sure",
    PAD,
    PAD,
    "go",
    "on",
    PAD,
    "I",
    "can",
    PAD,
    "hear",
    "you",
    PAD,
    "while",
    PAD,
    "I",
    "talk",
    PAD,
    PAD,
  ],
  ["Oh", PAD, "I", "see", PAD, PAD, "tell", "me", PAD, "more", PAD, "about", PAD, "it", PAD, PAD],
];

export function createDuplexConversation(): DuplexConversation {
  return {
    frames: [],
    mode: "speaking",
    sentenceIndex: 0,
    tokenIndex: 0,
    hasHeardUser: false,
    silentFrames: 0,
    overlappedFrames: 0,
  };
}

/** 止まっている図でもストリームの並びが分かるよう、少し進めた会話を作る。 */
export function createStartedDuplexConversation(): DuplexConversation {
  return Array.from({ length: 6 }).reduce<DuplexConversation>(
    (conversation) => advanceDuplexConversation(conversation, false),
    createDuplexConversation(),
  );
}

/** 会話を1フレーム進める。 */
export function advanceDuplexConversation(
  current: DuplexConversation,
  isUserTalking: boolean,
): DuplexConversation {
  const next = decideMode(current, isUserTalking);
  const isMoshiTalking = next.mode === "speaking";
  const frame: DuplexFrame = {
    id: (current.frames.at(-1)?.id ?? -1) + 1,
    isUserTalking,
    isMoshiTalking,
    text: isMoshiTalking ? SENTENCES[next.sentenceIndex][next.tokenIndex] : PAD,
  };

  return {
    ...next,
    tokenIndex: isMoshiTalking ? next.tokenIndex + 1 : next.tokenIndex,
    frames: [...current.frames, frame].slice(-MAX_FRAMES),
  };
}

function decideMode(current: DuplexConversation, isUserTalking: boolean): DuplexConversation {
  if (current.mode === "speaking") {
    const overlappedFrames = isUserTalking ? current.overlappedFrames + 1 : 0;
    const isFinished = current.tokenIndex >= SENTENCES[current.sentenceIndex].length;
    if (!isFinished && overlappedFrames <= REACTION_FRAMES) return { ...current, overlappedFrames };
    return {
      ...current,
      mode: "listening",
      hasHeardUser: isUserTalking,
      silentFrames: 0,
      overlappedFrames: 0,
    };
  }

  const hasHeardUser = current.hasHeardUser || isUserTalking;
  const silentFrames = isUserTalking ? 0 : current.silentFrames + 1;
  if (!hasHeardUser || silentFrames <= REACTION_FRAMES) {
    return { ...current, hasHeardUser, silentFrames };
  }
  return {
    ...current,
    mode: "speaking",
    sentenceIndex: (current.sentenceIndex + 1) % SENTENCES.length,
    tokenIndex: 0,
    hasHeardUser: false,
    silentFrames: 0,
    overlappedFrames: 0,
  };
}

/** 最後のフレームで、誰が話しているかを文で返す。 */
export function describeDuplexFrame(frame: DuplexFrame | undefined): string {
  if (!frame) return "停止しています";
  if (frame.isUserTalking && frame.isMoshiTalking) return "二人が同時に話しています";
  if (frame.isUserTalking) return "ユーザーが話し、Moshiは無音を生成しています";
  if (frame.isMoshiTalking) return "Moshiが話し、ユーザー側の無音も入力されています";
  return "二人とも黙っていて、Moshiは無音を生成しています";
}
