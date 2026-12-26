/**
 * ページの型を示す見取り図のデータ。
 * 1つの要素を`[始まりの列, 占める列数, 種類]`で書き、上から順に並べる。
 * 前の要素より左か同じ列から始まる要素は、次の行に置かれる。
 */
export type SheetBlock = readonly [column: number, span: number, kind: BlockKind];

type BlockKind =
  /** 文章の1行 */
  | "text"
  /** 文字色の太い1行。項目の題名 */
  | "title"
  /** 節の見出し */
  | "section"
  /** ページの見出し */
  | "heading"
  /** 404の大きな数字 */
  | "numeral"
  /** セクションの始まりの罫線 */
  | "rule"
  /** 項目間の罫線 */
  | "hairline"
  /** 塗りのボタン */
  | "button"
  /** 現在地とリンク */
  | "link"
  /** コードや入力欄の面 */
  | "surface"
  /** 罫線の上に立つくり */
  | "kuri"
  /** 404の「0」の位置に立つくり */
  | "kuri-numeral"
  /** 余白 */
  | "space";

const header: readonly SheetBlock[] = [
  [1, 3, "title"],
  [5, 5, "text"],
  [13, 4, "text"],
  [1, 16, "space"],
];

/** 罫線で区切った索引の行。題名と補足を、長さを変えながら並べる */
function indexRows(column: number, span: number, count: number): SheetBlock[] {
  const titleGaps = [2, 5, 3, 6, 1, 4];
  const noteRatios = [0.5, 0.35, 0.6];
  return Array.from({ length: count }, (_, index): SheetBlock[] => [
    [column, span, "hairline"],
    [column, Math.max(3, span - titleGaps[index % titleGaps.length]), "title"],
    [column, Math.max(2, Math.round(span * noteRatios[index % noteRatios.length])), "text"],
  ]).flat();
}

export const pageSheets = {
  home: [
    ...header,
    [1, 12, "heading"],
    [15, 2, "kuri"],
    [1, 16, "rule"],
    [1, 6, "text"],
    [1, 16, "space"],
    [1, 4, "section"],
    [13, 3, "section"],
    [1, 11, "rule"],
    [13, 4, "rule"],
    [1, 9, "section"],
    [13, 4, "text"],
    [1, 11, "text"],
    [13, 3, "text"],
    [1, 8, "text"],
    [13, 4, "hairline"],
    ...indexRows(1, 11, 8),
  ],
  archive: [
    ...header,
    [1, 5, "heading"],
    [15, 2, "kuri"],
    [1, 16, "rule"],
    [1, 2, "text"],
    [3, 2, "text"],
    [5, 3, "text"],
    [8, 2, "text"],
    [10, 3, "text"],
    [1, 16, "space"],
    [1, 3, "rule"],
    [5, 12, "hairline"],
    [1, 3, "section"],
    [5, 9, "title"],
    [5, 5, "text"],
    ...indexRows(5, 12, 10),
  ],
  article: [
    ...header,
    [1, 3, "text"],
    [1, 15, "section"],
    [1, 9, "text"],
    [1, 4, "text"],
    [1, 16, "rule"],
    [1, 16, "space"],
    [1, 11, "text"],
    [13, 3, "link"],
    [1, 11, "text"],
    [13, 4, "text"],
    [1, 10, "text"],
    [13, 2, "text"],
    [1, 11, "text"],
    [13, 4, "text"],
    [1, 6, "text"],
    [13, 3, "text"],
    [1, 12, "surface"],
    [1, 11, "text"],
    [1, 9, "text"],
    [1, 11, "hairline"],
    [1, 5, "section"],
    [1, 11, "text"],
    [1, 10, "text"],
    [1, 11, "text"],
    [1, 4, "text"],
    [1, 11, "text"],
    [1, 8, "text"],
    [1, 11, "text"],
    [1, 11, "text"],
    [1, 6, "text"],
  ],
  articleStacked: [
    [1, 6, "title"],
    [13, 4, "text"],
    [1, 16, "space"],
    [1, 5, "text"],
    [1, 14, "section"],
    [1, 13, "section"],
    [1, 15, "text"],
    [1, 16, "rule"],
    [1, 16, "space"],
    [1, 16, "surface"],
    [1, 16, "text"],
    [1, 15, "text"],
    [1, 16, "text"],
    [1, 8, "text"],
    [1, 16, "hairline"],
    [1, 9, "section"],
    [1, 16, "text"],
    [1, 14, "text"],
    [1, 16, "text"],
    [1, 6, "text"],
    [1, 16, "surface"],
    [1, 16, "text"],
    [1, 12, "text"],
    [1, 16, "text"],
  ],
  search: [
    [1, 16, "space"],
    [1, 16, "space"],
    [3, 12, "surface"],
    [3, 12, "rule"],
    [4, 8, "title"],
    [4, 5, "text"],
    [3, 12, "hairline"],
    [4, 9, "title"],
    [4, 6, "text"],
    [3, 12, "hairline"],
    [4, 6, "title"],
    [4, 7, "text"],
    [3, 12, "hairline"],
    [4, 10, "title"],
    [4, 4, "text"],
    [3, 12, "rule"],
  ],
  notFound: [
    ...header,
    [1, 16, "space"],
    [4, 3, "numeral"],
    [7, 4, "kuri-numeral"],
    [11, 3, "numeral"],
    [1, 16, "space"],
    [5, 8, "section"],
    [6, 3, "button"],
    [10, 2, "title"],
  ],
} as const satisfies Record<string, readonly SheetBlock[]>;

export type PageSheetName = keyof typeof pageSheets;
