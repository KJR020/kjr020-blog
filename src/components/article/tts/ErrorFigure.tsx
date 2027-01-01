import { useState } from "react";
import { Button } from "@/components/ui/button";
import { withStrictMode } from "@/components/withStrictMode";
import { mountFigure } from "../mountFigure";
import { Slider } from "./Slider";

const pairs = [
  ["old-qr", "qr"],
  ["nano", "micro"],
  ["qr", "nano"],
  ["qr", "160kb"],
  ["qr", "teacher"],
] as const;

type Model = (typeof pairs)[number][number];
type Measurements = {
  models: Record<Model, { label: string }>;
  pronunciation: {
    utterances: { sentence: string; phones: number; errors: Record<Model, number> }[];
  };
};

function ErrorFigure({ data, example }: { data: Measurements; example: string }) {
  const [pair, setPair] = useState(0);
  const [from, to] = pairs[pair];
  const {
    models,
    pronunciation: { utterances },
  } = data;
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      utterances.findIndex(({ sentence }) => sentence.startsWith(example)),
    ),
  );
  const row = utterances[index];
  // 文やモデルを替えても、同じ誤り数の棒は同じ長さにする。
  const maxErrors = Math.max(1, ...utterances.flatMap(({ errors }) => Object.values(errors)));
  const fewer = utterances.filter(({ errors }) => errors[to] < errors[from]).length;
  const more = utterances.filter(({ errors }) => errors[to] > errors[from]).length;
  const tied = utterances.length - fewer - more;

  return (
    <div className="figure-panel">
      <div className="figure-actions">
        {pairs.map(([a, b], i) => (
          <Button
            variant={i === pair ? "default" : "outline"}
            key={a + b}
            aria-pressed={i === pair}
            onClick={() => setPair(i)}
          >
            {models[a].label} → {models[b].label}
          </Button>
        ))}
      </div>
      <p className="figure-status" aria-live="polite">
        誤りが減った文は{fewer}文、同じだった文は{tied}文、増えた文は{more}文です。
      </p>
      <Slider
        label="テスト文を選ぶ"
        value={index}
        max={utterances.length - 1}
        step={1}
        valueText={`${index + 1} / ${utterances.length}文`}
        onChange={setIndex}
      />
      <div aria-live="polite" aria-atomic="true">
        <p>{row.sentence}</p>
        <p className="figure-note">
          正解の読みは{row.phones}音素。棒の右端は全テスト中の最大値（{maxErrors}件）です。
        </p>
        <svg
          viewBox="0 0 480 84"
          width="100%"
          role="img"
          aria-label={`誤り数は${models[from].label}で${row.errors[from]}件、${models[to].label}で${row.errors[to]}件`}
        >
          {[from, to].map((model, i) => (
            <g
              key={model}
              transform={`translate(0 ${i * 40 + 5})`}
              fill="currentColor"
              fontSize="18"
            >
              <text y="22">{models[model].label}</text>
              <rect x="104" y="7" width="310" height="14" fill="var(--secondary)" />
              <rect
                x="104"
                y="7"
                width={(310 * row.errors[model]) / maxErrors}
                height="14"
                fill={i === 0 ? "var(--muted-foreground)" : "var(--callout-note)"}
              />
              <text x="478" y="22" textAnchor="end">
                {row.errors[model]}件
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

/** 読者が取得できる測定データから描く。取得できなければ原稿の静止画で比較できる。 */
export async function mountErrorFigure(chart: HTMLElement) {
  const url = chart.dataset.ttsErrors;
  if (!url) return;
  try {
    const response = await fetch(url);
    if (!response.ok) return;
    const data: Measurements = await response.json();
    if (!data.pronunciation.utterances.length) return;
    mountFigure(
      chart,
      withStrictMode(() => <ErrorFigure data={data} example={chart.dataset.example ?? ""} />),
    );
  } catch {
    // オフライン時も静止画と本文の集計値を残す。
  }
}
