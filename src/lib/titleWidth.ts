import { splitIntoPhrases } from "@/lib/og-image/layout";

/** 1文字の幅(em)。Noto Sans JPを`palt`で詰めて実測した、文字の種類ごとの値 */
const CHARACTER_WIDTHS: [pattern: RegExp, width: number][] = [
  [/\s/, 0.24],
  [/[ijlI.,:;'|!()[\]/-]/, 0.4],
  [/[mwMW@%&]/, 0.94],
  [/[A-Z]/, 0.7],
  [/[\x20-\x7e]/, 0.61],
  [/[「」『』、。]/, 0.52],
  [/[\p{Script=Hiragana}\p{Script=Katakana}ー]/u, 0.95],
];
const FULL_WIDTH = 1.01;

/** 見積もりが実際より狭いと1行増えるため、広めに見積もる割合 */
const SAFETY_MARGIN = 1.02;

/** 「エラーに|ついて」のように、ブラウザがひらがなの間で改行する位置 */
const HIRAGANA_PHRASE_BOUNDARY = /(?<=[にをた])(?=ついて|しよう|とき)/;

function measureWidth(text: string): number {
  return Array.from(text.trimEnd()).reduce(
    (width, character) =>
      width + (CHARACTER_WIDTHS.find(([pattern]) => pattern.test(character))?.[1] ?? FULL_WIDTH),
    0,
  );
}

/**
 * 題名を文節で改行して`maxLines`行以内に収めるのに必要な、行の幅(em)を見積もる。
 * 使える幅をこの値で割ると、収まる最大の文字サイズになる。
 */
export function estimateTitleWidth(title: string, maxLines: number): number {
  const phrases = splitIntoPhrases(title).flatMap((phrase) =>
    phrase.split(HIRAGANA_PHRASE_BOUNDARY),
  );

  /** start番目以降の文節を、lineCount行以内に分けたときの最も長い行の幅 */
  const measureLongestLine = (start: number, lineCount: number): number => {
    const rest = measureWidth(phrases.slice(start).join(""));
    if (lineCount === 1) return rest;

    return phrases.slice(start + 1).reduce((shortest, _, index) => {
      const end = start + 1 + index;
      const line = measureWidth(phrases.slice(start, end).join(""));
      return line >= shortest
        ? shortest
        : Math.min(shortest, Math.max(line, measureLongestLine(end, lineCount - 1)));
    }, rest);
  };

  return measureLongestLine(0, maxLines) * SAFETY_MARGIN;
}
