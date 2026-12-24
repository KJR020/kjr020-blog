export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const;

const PHI = 1.618;
const DISPLAY_FONT_SIZE = Math.round(16 * PHI ** 3);
const PHI_QUARTER_STEP = PHI ** 0.25;

/** 記事タイトルの文字サイズ。大きい順に試し、収まる最初の値を使う */
export const ARTICLE_TITLE_FONT_SIZES = [0, 1, 2, 3, 4].map((step) =>
  Math.round(DISPLAY_FONT_SIZE / PHI_QUARTER_STEP ** step),
);
const MAX_ARTICLE_TITLE_LINES = 3;

export const ARTICLE_TITLE_LINE_HEIGHT = 1.32;

/** Canvasの左上を原点とする配置。単位はpx */
export const OG_IMAGE_LAYOUT = {
  contentInset: 72,
  brandTop: 72,
  articleTitleTop: 128,
  siteTitleTop: 112,
  siteDescriptionTop: 272,
  /** くりが顔を出す罫線の位置 */
  groundTop: 512,
  metadataTop: 544,
  mascotRight: 112,
  mascotWidth: 288,
  /** 罫線より上に見せる、くりの高さ。目の下端までを必ず含める */
  mascotVisibleHeight: 184,
} as const;

/** 最後の行に必要な長さ。最も長い行に対する比率で表す */
const MIN_LAST_LINE_RATIO = 1 / 3;

/** くりの周りに空ける距離 */
const MASCOT_CLEARANCE = { block: 16, inline: 32 } as const;
/** 行の下端から文字の下端までの空き。行の高さと字面の差で、文字サイズに比例する */
const LINE_BOTTOM_SPACE_EM = 0.12;

export type ArticleTitleLayout = {
  fontSize: number;
  lines: string[];
};

const QUOTE_PATTERN = /『[^』]*』|「[^」]*」/g;
const segmenter = new Intl.Segmenter("ja", { granularity: "word" });

/** 全角を1、半角を0.56とした文字列の幅 */
export function measureTitleLength(title: string): number {
  return Array.from(title).reduce(
    (length, character) => length + (/^[\u0020-\u007e]$/.test(character) ? 0.56 : 1),
    0,
  );
}

/** 改行してよい位置で題名を区切る */
export function splitIntoPhrases(title: string): string[] {
  const quotes = [...title.matchAll(QUOTE_PATTERN)].map((match) => ({
    start: match.index,
    end: match.index + match[0].length,
  }));
  const phrases: string[] = [];
  let phraseStart = 0;

  for (const { index } of segmenter.segment(title)) {
    const previous = title.charAt(index - 1);
    const next = title.charAt(index);
    const isInsideQuote = quotes.some(({ start, end }) => start < index && index < end);
    // 助詞や送り仮名の後を文節の切れ目とみなす。単語の境目だけでは「ト|ポ|ロジカル」のように切れるため
    // 「し」の直後は「保存し直す」のような複合動詞が多いため除く
    const followsPhrase = /[\p{Script=Hiragana}、。」』\s]/u.test(previous) && previous !== "し";
    const startsPhrase = /[^\p{Script=Hiragana}ー、。」』）)\s]/u.test(next);

    if (index > phraseStart && !isInsideQuote && followsPhrase && startsPhrase) {
      phrases.push(title.slice(phraseStart, index));
      phraseStart = index;
    }
  }
  phrases.push(title.slice(phraseStart));

  return phrases;
}

function getLineWidthLimit(lineIndex: number, fontSize: number): number {
  const {
    articleTitleTop,
    contentInset,
    groundTop,
    mascotRight,
    mascotVisibleHeight,
    mascotWidth,
  } = OG_IMAGE_LAYOUT;
  const textBottom =
    articleTitleTop +
    (lineIndex + 1) * fontSize * ARTICLE_TITLE_LINE_HEIGHT -
    fontSize * LINE_BOTTOM_SPACE_EM;
  const isBesideMascot = textBottom + MASCOT_CLEARANCE.block > groundTop - mascotVisibleHeight;
  const right = isBesideMascot ? mascotRight + mascotWidth + MASCOT_CLEARANCE.inline : contentInset;

  return OG_IMAGE_SIZE.width - contentInset - right;
}

/** 文節の列を、指定した行数へ分ける全通り */
function partition(phrases: string[], lineCount: number): string[][] {
  if (lineCount === 1) return [[phrases.join("").trim()]];

  return Array.from({ length: phrases.length - lineCount + 1 }, (_, index) => index + 1).flatMap(
    (end) =>
      partition(phrases.slice(end), lineCount - 1).map((rest) => [
        phrases.slice(0, end).join("").trim(),
        ...rest,
      ]),
  );
}

type LineBreakCandidate = {
  lines: string[];
  lengths: number[];
  longest: number;
};

/** 改行の候補を、行数の少ない順、最も長い行が短い順に並べる */
function listLineBreakCandidates(phrases: string[]): LineBreakCandidate[] {
  const maxLineCount = Math.min(MAX_ARTICLE_TITLE_LINES, phrases.length);

  return Array.from({ length: maxLineCount }, (_, index) => partition(phrases, index + 1)).flatMap(
    (partitions) =>
      partitions
        .map((lines) => {
          const lengths = lines.map(measureTitleLength);
          return { lines, lengths, longest: Math.max(...lengths) };
        })
        .sort((left, right) => left.longest - right.longest),
  );
}

function findLines(
  candidates: LineBreakCandidate[],
  fontSize: number,
  { allowsShortLastLine }: { allowsShortLastLine: boolean },
): string[] | undefined {
  const widthLimits = Array.from({ length: MAX_ARTICLE_TITLE_LINES }, (_, index) =>
    getLineWidthLimit(index, fontSize),
  );

  return candidates.find(
    ({ lengths, longest }) =>
      (allowsShortLastLine || (lengths.at(-1) ?? 0) >= longest * MIN_LAST_LINE_RATIO) &&
      lengths.every((length, index) => length * fontSize <= widthLimits[index]),
  )?.lines;
}

/**
 * 記事タイトルの文字サイズと改行位置を決める。
 *
 * 文節で改行して3行以内に収まる、最も大きい文字サイズを選ぶ。最後の行が極端に短くなる分け方は、
 * ほかに収まる分け方がないときだけ使う。
 * 文節で収まらない題名は、文字の間でも改行し、それでも収まらなければ文字を縮める。
 */
export function createArticleTitleLayout(title: string): ArticleTitleLayout {
  const phraseCandidates = listLineBreakCandidates(splitIntoPhrases(title));

  for (const allowsShortLastLine of [false, true]) {
    for (const fontSize of ARTICLE_TITLE_FONT_SIZES) {
      const lines = findLines(phraseCandidates, fontSize, { allowsShortLastLine });
      if (lines) return { fontSize, lines };
    }
  }

  const characterCandidates = listLineBreakCandidates(Array.from(title));
  for (let fontSize = ARTICLE_TITLE_FONT_SIZES.at(-1) ?? 1; fontSize > 1; fontSize -= 1) {
    const lines = findLines(characterCandidates, fontSize, { allowsShortLastLine: true });
    if (lines) return { fontSize, lines };
  }

  return { fontSize: 1, lines: [title] };
}
