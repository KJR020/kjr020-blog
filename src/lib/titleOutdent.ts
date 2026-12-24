/** 字の左端が、字の枠から内側に入っている幅(em)。Noto Sans JPの太さ900を`palt`で詰めて実測した値 */
const SIDE_BEARINGS: [pattern: RegExp, bearing: number][] = [
  // globals.cssの--cap-side-bearingと同じ値
  [/[BDEFHIKLMNPRU1]/, 0.089],
  [/[bhiklmnpru]/, 0.07],
  [/[CGOQa678]/, 0.05],
  [/[SZcdegoqz029#]/, 0.04],
  [/[JTWXfstvwxy345]/, 0.02],
  [/（/, 0.19],
  [/[トド【]/, 0.18],
  [/「/, 0.15],
  [/レ/, 0.14],
  [/[しじ]/, 0.13],
  [/[ヒビピリロ『]/, 0.12],
  [/[ぃぉとコゴヨ]/, 0.11],
  [
    /[ぁあいぅぇきぎくぐけげこごさざどにはばぱほぼぽまもゅゆよらりァアゥウェキギゾニミュョヮワヱヲヴ]/,
    0.08,
  ],
  [
    /[うおかがそぞただちぢなぬねのひびぴみむめゃるれろゎわゐゑをィエォオサザシジセゼソダチヂッテナネノフブプボポメモャユラヰン]/,
    0.05,
  ],
  [/[カガ]/, 0.03],
  [/[えすずせぜっつづてでへべぺょんイクグケゲスズタツヅデヌハバパヘベペホマムルヵヶヤ]/, 0.02],
  [/\p{Script=Han}/u, 0.02],
];

/** 2行以上になりうる題名を左へ出す上限(em)。空きがこれより広い字に合わせると、2行目が左へ大きく出る */
const MAX_MULTILINE_OUTDENT = 0.1;

/**
 * 題名の先頭の字の左端を罫線の左端に揃えるために、題名を左へ出す量(em)。
 * 必ず1行に収まる題名は`singleLine`を指定し、左の空きが広い字で始まるときも揃える。
 */
export function getTitleOutdent(title: string, { singleLine = false } = {}): number {
  const [firstCharacter = ""] = title;
  const bearing = SIDE_BEARINGS.find(([pattern]) => pattern.test(firstCharacter))?.[1] ?? 0;
  return singleLine || bearing <= MAX_MULTILINE_OUTDENT ? bearing : 0;
}
