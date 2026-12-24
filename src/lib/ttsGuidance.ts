type Point = { x: number; y: number };

/** 図の中の位置。説明用の値で、モデルの予測ではない */
export const CURRENT_STATE: Point = { x: 40, y: 286 };
export const WITHOUT_REFERENCE: Point = { x: 230, y: 268 };
export const WITH_REFERENCE: Point = { x: 274, y: 234 };

/** Irodori-TTSの標準の強さ。図で選べる強さの上限も兼ねる */
export const STANDARD_STRENGTH = 5;

/** 見本ありの予測から、効き（見本の有無による差）を強さの分だけ足した位置を返す。 */
export function guidedPoint(strength: number): Point {
  return {
    x: WITH_REFERENCE.x + strength * (WITH_REFERENCE.x - WITHOUT_REFERENCE.x),
    y: WITH_REFERENCE.y + strength * (WITH_REFERENCE.y - WITHOUT_REFERENCE.y),
  };
}

export function describeGuidance(strength: number): string {
  if (strength === 0) return "見本ありの予測のまま進みます。見本は渡しているので、声は似ます。";
  const description = `見本ありの予測から、効きの${strength}倍だけ先へ進みます。`;
  return strength === STANDARD_STRENGTH ? `${description}標準の設定です。` : description;
}
