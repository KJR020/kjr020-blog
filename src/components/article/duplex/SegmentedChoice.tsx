import { useId } from "react";

type SegmentedChoiceProps<Value extends string> = {
  legend: string;
  options: readonly { value: Value; label: string; note?: string }[];
  value: Value;
  onChange: (value: Value) => void;
};

/** 図の表示を切り替える選択肢。矢印キーでも選べるよう、radioで組む。 */
export function SegmentedChoice<Value extends string>({
  legend,
  options,
  value,
  onChange,
}: SegmentedChoiceProps<Value>) {
  const name = useId();

  return (
    <fieldset className="duplex-choice">
      <legend className="sr-only">{legend}</legend>
      {options.map((option) => (
        <label key={option.value}>
          <input
            type="radio"
            className="sr-only"
            name={name}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          <span>{option.label}</span>
          {option.note && <small>{option.note}</small>}
        </label>
      ))}
    </fieldset>
  );
}
