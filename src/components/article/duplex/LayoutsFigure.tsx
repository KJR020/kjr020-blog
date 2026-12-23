import { useState } from "react";
import {
  CONVERSATION_TIMES,
  countSteps,
  DUPLEX_LAYOUTS,
  type DuplexCell,
  type DuplexLayout,
} from "@/lib/duplexLayouts";
import { SegmentedChoice } from "./SegmentedChoice";

const CELL_NAMES: Record<DuplexCell["kind"], string> = {
  user: "ユーザー",
  agent: "モデル",
  text: "テキスト",
  sum: "二人の和",
};

export function LayoutsFigure() {
  const [layoutId, setLayoutId] = useState<DuplexLayout["id"]>("parallel");
  const layout = DUPLEX_LAYOUTS.find(({ id }) => id === layoutId) ?? DUPLEX_LAYOUTS[0];

  return (
    <div className="duplex-panel">
      <SegmentedChoice
        legend="音声の並べ方"
        options={DUPLEX_LAYOUTS.map(({ id, label, model }) => ({ value: id, label, note: model }))}
        value={layoutId}
        onChange={setLayoutId}
      />

      <div className="duplex-layout" aria-hidden="true">
        <p>もとの会話</p>
        <div className="duplex-source">
          {(["user", "agent"] as const).map((kind) => (
            <div key={kind}>
              <span data-kind={kind}>{CELL_NAMES[kind]}</span>
              {CONVERSATION_TIMES.map((time) => (
                <Cell key={time} cell={{ kind, time }} />
              ))}
            </div>
          ))}
        </div>

        <p>LLMに入る列</p>
        <div className="duplex-sequence">
          {layout.chunks.map((chunk, chunkIndex) => (
            <div key={`${layout.id}-${chunkIndex}`} className="duplex-chunk">
              {chunk.map((step) => (
                <div key={step.map(({ kind, time }) => `${kind}${time}`).join()}>
                  {step.map((cell) => (
                    <Cell key={cell.kind} cell={cell} />
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <p className="duplex-status" aria-live="polite">
        {layout.description}この図の会話では、{countSteps(layout)}ステップになる。
      </p>
      <p className="duplex-note">数字は時刻。T はテキスト。各方式の1マスの長さや個数は簡略にした</p>
    </div>
  );
}

function Cell({ cell }: { cell: DuplexCell }) {
  return (
    <i className="duplex-cell" data-kind={cell.kind}>
      {cell.time ?? "T"}
    </i>
  );
}
