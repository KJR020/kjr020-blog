import type { Page } from "playwright/test";
import sharp from "sharp";

type Color = [red: number, green: number, blue: number];

/** 画面の一部を撮り、1pxごとの色を行の並びで返す。CSSの値ではなく、実際に描かれた結果を確かめるときに使う */
export async function readPixels(
  page: Page,
  clip: { x: number; y: number; width: number; height: number },
): Promise<Color[][]> {
  const image = await page.screenshot({ clip, scale: "css" });
  const { data, info } = await sharp(image)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  return Array.from({ length: info.height }, (_, y) =>
    Array.from({ length: info.width }, (_, x) => {
      const start = (y * info.width + x) * info.channels;
      return [data[start], data[start + 1], data[start + 2]] as Color;
    }),
  );
}

/** 2つの色の、明るさの差(0〜255) */
export function measureDifference(a: Color, b: Color): number {
  return Math.max(...a.map((value, channel) => Math.abs(value - b[channel])));
}

/** WCAGのコントラスト比 */
export function measureContrast(a: Color, b: Color): number {
  const [darker, lighter] = [a, b].map(measureLuminance).sort((x, y) => x - y);
  return (lighter + 0.05) / (darker + 0.05);
}

function measureLuminance(color: Color): number {
  const [red, green, blue] = color.map((value) => {
    const ratio = value / 255;
    return ratio <= 0.04045 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}
