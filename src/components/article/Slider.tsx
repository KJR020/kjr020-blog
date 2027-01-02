import { useId } from "react";

type SliderProps = {
  label: string;
  value: number;
  min?: number;
  max: number;
  step: number;
  /** 画面と支援技術に示す、選んだ値の説明 */
  valueText: string;
  onChange: (value: number) => void;
};

/** 図の状態を、つまみを動かして選ぶ。 */
export function Slider({ label, value, min = 0, max, step, valueText, onChange }: SliderProps) {
  const id = useId();

  return (
    <div className="figure-slider">
      <label htmlFor={id}>{label}</label>
      <span aria-hidden="true">{valueText}</span>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={valueText}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
      />
    </div>
  );
}
