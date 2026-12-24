import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { localizePath } from "../../i18n/locale";
import type { OgImageAssetPaths } from "./assets";
import { createOgImagePng, type OgImageSourceOptions } from "./template";

export type GenerateOgImageOptions = OgImageSourceOptions & {
  outputPath: string;
};

export async function generateOgImage({
  outputPath,
  ...sourceOptions
}: GenerateOgImageOptions): Promise<void> {
  const png = await createOgImagePng(sourceOptions);

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, png);
}

/** 記事以外のページで使うサイト共通のOGP画像を、言語ごとに`publicDirectory`へ書き出す。 */
export async function generateSiteOgImages({
  publicDirectory,
  ...assetPaths
}: OgImageAssetPaths & { publicDirectory: string }): Promise<void> {
  for (const locale of ["ja", "en"] as const) {
    await generateOgImage({
      ...assetPaths,
      locale,
      outputPath: join(publicDirectory, localizePath("/og-image.png", locale)),
    });
  }
}
