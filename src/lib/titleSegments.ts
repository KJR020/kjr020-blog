export interface TitleSegment {
  text: string;
  /** 途中で改行しない語か */
  keepTogether: boolean;
}

// 「生成AI」「音声UI」のように、漢字と欧文の略語が続く語
const COMPOUND_WORD = /\p{Script=Han}{1,4}[A-Z]{2,}(?![A-Za-z])/gu;

// `dependency_overrides`のような識別子の`_`の後と、「Full Duplex音声」のような欧文の名前と漢字の間
const BREAK_POINT = /(?<=[A-Za-z0-9]_)(?=[A-Za-z0-9])|(?<=[A-Za-z]+ [A-Za-z]+)(?=\p{Script=Han})/u;

/** 1行に入らない長い語を、意味の切れ目で折れるように分ける。 */
export function splitAtBreakPoints(text: string): string[] {
  return text.split(BREAK_POINT);
}

/** 題名を、途中で改行しない語とそれ以外に分ける。`word-break: auto-phrase`は和文と欧文の間で折るため。 */
export function splitTitle(title: string): TitleSegment[] {
  const segments: TitleSegment[] = [];
  let end = 0;
  for (const match of title.matchAll(COMPOUND_WORD)) {
    if (match.index > end) {
      segments.push({ text: title.slice(end, match.index), keepTogether: false });
    }
    segments.push({ text: match[0], keepTogether: true });
    end = match.index + match[0].length;
  }
  if (end < title.length) segments.push({ text: title.slice(end), keepTogether: false });
  return segments;
}
