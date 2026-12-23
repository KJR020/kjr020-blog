import { useState } from "react";
import { SegmentedChoice } from "./SegmentedChoice";

type Level = "L0" | "L1" | "L2" | "L3";

const STAGES = ["音声入力", "前処理", "LLM", "トークン"] as const;

const LEVELS: Record<Level, { place: string; how: string; example: string }> = {
  L0: {
    place: "LLMの外",
    how: "VADや発話終了の判定器が、LLMに渡すタイミングを決める",
    example: "VADで区切るターン制の音声ボット",
  },
  L1: {
    place: "隠れ状態",
    how: "LLMの内部の状態を、小さな判定器が読み取る",
    example: "Freeze-Omni、MinMo",
  },
  L2: {
    place: "トークン",
    how: "次に生成するトークン自体に、話すか黙るかが含まれる",
    example: "Moshi、OmniFlatten、SyncLLM",
  },
  L3: {
    place: "連続的な潜在表現",
    how: "トークンにせず、連続的な潜在表現を共有したまま判断する",
    example: "公開されたシステムはまだない",
  },
};

export function DecisionFigure() {
  const [level, setLevel] = useState<Level>("L2");
  const { place, how, example } = LEVELS[level];

  return (
    <div className="duplex-panel">
      <SegmentedChoice
        legend="判断の位置"
        options={(Object.keys(LEVELS) as Level[]).map((value) => ({ value, label: value }))}
        value={level}
        onChange={setLevel}
      />

      <div className="duplex-pipeline" data-level={level}>
        <ol>
          {STAGES.map((stage) => (
            <li key={stage}>{stage}</li>
          ))}
        </ol>
        <p className="duplex-pipeline-marker">
          <span>ここで判断</span>
        </p>
      </div>

      <dl className="duplex-facts" aria-live="polite">
        <div>
          <dt>判断の場所</dt>
          <dd>{place}</dd>
        </div>
        <div>
          <dt>仕組み</dt>
          <dd>{how}</dd>
        </div>
        <div>
          <dt>例</dt>
          <dd>{example}</dd>
        </div>
      </dl>
    </div>
  );
}
