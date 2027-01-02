import { useState } from "react";
import {
  describeRounding,
  EXAMPLE_WEIGHT,
  formatWeight,
  HIGHEST_WEIGHT,
  LOWEST_WEIGHT,
  roundWeights,
} from "@/lib/weightRounding";
import { Slider } from "../Slider";

const WEIGHT_Y = 32;
const SCALE_Y = 112;

export function RoundingFigure() {
  const [bits, setBits] = useState(4);
  const { tickCount, weights } = roundWeights(bits);
  const ticks = Array.from({ length: tickCount }, (_, tick) => tick);
  /** 番号が重なって読めなくなる細かさでは、両端だけに書く */
  const numberedTicks = tickCount > 16 ? [0, tickCount - 1] : ticks;
  const tickX = (tick: number) => toPercent(tick / (tickCount - 1));

  return (
    <div className="figure-panel">
      <svg className="rounding-figure" aria-hidden="true">
        <text y="12">最小値 {formatWeight(LOWEST_WEIGHT)}</text>
        <text x={weightX(EXAMPLE_WEIGHT)} y="12" textAnchor="middle">
          重み {formatWeight(EXAMPLE_WEIGHT)}
        </text>
        <text x="100%" y="12" textAnchor="end">
          最大値 {formatWeight(HIGHEST_WEIGHT)}
        </text>
        <g className="rounding-scale">
          <line x1="0%" y1={SCALE_Y} x2="100%" y2={SCALE_Y} />
          {ticks.map((tick) => (
            <line key={tick} x1={tickX(tick)} y1={SCALE_Y - 7} x2={tickX(tick)} y2={SCALE_Y + 7} />
          ))}
          {numberedTicks.map((tick) => (
            <text key={tick} x={tickX(tick)} y={SCALE_Y + 26} textAnchor="middle">
              {tick}
            </text>
          ))}
        </g>
        <g className="rounding-weights">
          {weights.map(({ weight, tick }) => (
            <g key={weight}>
              <line x1={weightX(weight)} y1={WEIGHT_Y} x2={tickX(tick)} y2={SCALE_Y} />
              <circle cx={weightX(weight)} cy={WEIGHT_Y} r="6" />
              <circle cx={tickX(tick)} cy={SCALE_Y} r="4" />
            </g>
          ))}
        </g>
      </svg>
      <Slider
        label="ビット数"
        value={bits}
        min={2}
        max={8}
        step={1}
        valueText={`${bits}ビット`}
        onChange={setBits}
      />
      <p className="figure-status" aria-live="polite">
        {describeRounding(bits)}
      </p>
    </div>
  );
}

/** 最小値を左端、最大値を右端に置いたときの、重みの横の位置 */
function weightX(weight: number): string {
  return toPercent((weight - LOWEST_WEIGHT) / (HIGHEST_WEIGHT - LOWEST_WEIGHT));
}

function toPercent(ratio: number): string {
  return `${ratio * 100}%`;
}
