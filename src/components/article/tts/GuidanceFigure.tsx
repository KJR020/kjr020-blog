import { useState } from "react";
import {
  CURRENT_STATE,
  describeGuidance,
  guidedPoint,
  STANDARD_STRENGTH,
  WITH_REFERENCE,
  WITHOUT_REFERENCE,
} from "@/lib/ttsGuidance";
import { Slider } from "./Slider";

export function GuidanceFigure() {
  const [strength, setStrength] = useState(STANDARD_STRENGTH);
  const tip = guidedPoint(strength);
  /** 効き1つ分ごとの区切り。矢印の先とは重ねない */
  const marks = Array.from({ length: strength }, (_, index) => guidedPoint(index)).slice(1);

  return (
    <div className="figure-panel">
      <svg className="tts-guidance" viewBox="0 0 640 324" aria-hidden="true">
        <Arrow to={WITHOUT_REFERENCE} kind="without" />
        <text x={WITHOUT_REFERENCE.x + 12} y={WITHOUT_REFERENCE.y + 20} data-kind="without">
          見本なしの予測
        </text>
        <Arrow to={WITH_REFERENCE} kind="with" />
        <text x={WITH_REFERENCE.x + 14} y={WITH_REFERENCE.y + 8} data-kind="with">
          見本ありの予測
        </text>
        <line
          className="tts-guidance-effect"
          x1={WITHOUT_REFERENCE.x}
          y1={WITHOUT_REFERENCE.y}
          x2={tip.x}
          y2={tip.y}
        />
        {marks.map(({ x, y }) => (
          <circle key={x} cx={x} cy={y} r="3.5" />
        ))}
        {strength > 0 && (
          <text x={tip.x + 14} y={tip.y + 8} data-kind="with">
            効き × {strength}
          </text>
        )}
        <Arrow to={tip} kind="guided" />
        <text x={tip.x - 12} y={tip.y - 12} textAnchor="end" data-kind="guided">
          進む向き
        </text>
        <circle cx={CURRENT_STATE.x} cy={CURRENT_STATE.y} r="5" data-kind="guided" />
        <text x={CURRENT_STATE.x - 8} y={CURRENT_STATE.y + 28}>
          いまの状態
        </text>
      </svg>
      <Slider
        label="効きの強さ"
        value={strength}
        max={STANDARD_STRENGTH}
        step={1}
        valueText={strength === STANDARD_STRENGTH ? `${strength}（標準）` : String(strength)}
        onChange={setStrength}
      />
      <p className="figure-status" aria-live="polite">
        {describeGuidance(strength)}
      </p>
    </div>
  );
}

type ArrowKind = "without" | "with" | "guided";

/** いまの状態から伸びる矢印 */
function Arrow({ to, kind }: { to: { x: number; y: number }; kind: ArrowKind }) {
  const angle = (Math.atan2(to.y - CURRENT_STATE.y, to.x - CURRENT_STATE.x) * 180) / Math.PI;

  return (
    <g data-kind={kind}>
      <line x1={CURRENT_STATE.x} y1={CURRENT_STATE.y} x2={to.x} y2={to.y} />
      <path d="M0 0L-14 -5.5V5.5z" transform={`translate(${to.x} ${to.y}) rotate(${angle})`} />
    </g>
  );
}
