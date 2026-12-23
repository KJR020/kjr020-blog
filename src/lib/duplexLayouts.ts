export type DuplexCell = {
  /** user: ユーザーの音声、agent: モデルの音声、text: モデルのテキスト、sum: 二人の埋め込みの和 */
  kind: "user" | "agent" | "text" | "sum";
  /** 元の会話での時刻。テキストは特定の時刻に対応しないためnull */
  time: number | null;
};

/** LLMに1ステップで入るまとまり。並列の方式では複数のセルを同時に入れる */
export type DuplexStep = readonly DuplexCell[];

export type DuplexLayout = {
  id: "parallel" | "flat" | "interleaved" | "sum";
  model: string;
  label: string;
  description: string;
  /** チャンクごとにまとめたステップ。チャンクを使わない方式では1つにまとめる */
  chunks: readonly (readonly DuplexStep[])[];
};

export const CONVERSATION_TIMES = [1, 2, 3, 4, 5, 6, 7, 8] as const;
const CHUNKS = [CONVERSATION_TIMES.slice(0, 4), CONVERSATION_TIMES.slice(4)];

const cells = (kind: DuplexCell["kind"], times: readonly number[]): DuplexStep[] =>
  times.map((time) => [{ kind, time }]);

export const DUPLEX_LAYOUTS: readonly DuplexLayout[] = [
  {
    id: "parallel",
    model: "Moshi",
    label: "並列",
    description: "同じ時刻の音声とテキストを縦に重ね、1ステップでまとめて入れる。",
    chunks: [
      CONVERSATION_TIMES.map((time) => [
        { kind: "user", time },
        { kind: "text", time: null },
        { kind: "agent", time },
      ]),
    ],
  },
  {
    id: "flat",
    model: "OmniFlatten",
    label: "1本の列",
    description: "チャンクごとに、入力音声、出力テキスト、出力音声の順で並べる。",
    chunks: CHUNKS.map((times) => [
      ...cells("user", times),
      [{ kind: "text", time: null }],
      ...cells("agent", times),
    ]),
  },
  {
    id: "interleaved",
    model: "SyncLLM",
    label: "交互",
    description: "二人の音声をチャンクごとに交互に並べる。届いていない相手の分は予測で埋める。",
    chunks: CHUNKS.map((times) => [...cells("user", times), ...cells("agent", times)]),
  },
  {
    id: "sum",
    model: "SALM-Duplex",
    label: "足し算",
    description: "同じ時刻の埋め込みを足して1つにする。二人分でも列は長くならない。",
    chunks: [cells("sum", CONVERSATION_TIMES)],
  },
];

/** 同じ長さの会話を入れるのに、LLMが何ステップかかるかを返す。 */
export function countSteps(layout: DuplexLayout): number {
  return layout.chunks.reduce((total, chunk) => total + chunk.length, 0);
}
