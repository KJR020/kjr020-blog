#!/usr/bin/env tsx

import path from "node:path";

import { generateSiteOgImages, resolveOgImageAssetPaths } from "../src/lib/og-image";

// サイト共通のOGP画像を生成する。記事別のOGP画像はAstroのビルド時に生成する。
await generateSiteOgImages({
  ...resolveOgImageAssetPaths(),
  publicDirectory: path.join(process.cwd(), "public"),
});
