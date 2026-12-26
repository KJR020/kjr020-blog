export interface TitleSegment {
  text: string;
  /** 途中で改行しない語か */
  keepTogether: boolean;
}

// 次の語を対象にする。長い語は、狭い画面で余白へはみ出さないよう対象にしない
// - かぎ括弧で囲んだ短い語句と、続く助詞（「なんか違う」を）
// - 漢字と欧文の略語が続く語（生成AI）
// - ハイフンでつないだ欧文の語（Agent-First）
// - ハイフンでつないだ番号の範囲（11-12）
const COMPOUND_WORD =
  /「[^「」]{1,8}」[をがはにのでと]?|\p{Script=Han}{1,4}[A-Z]{2,}(?![A-Za-z])|(?<![A-Za-z-])[A-Za-z]{1,10}-[A-Za-z]{1,10}(?![A-Za-z-])|(?<![\d-])\d{1,3}-\d{1,3}(?![\d-])/gu;

/** 題名を、途中で改行しない語とそれ以外に分ける。`word-break: auto-phrase`は、和文と欧文の間やハイフンの後ろで折るため。 */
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
