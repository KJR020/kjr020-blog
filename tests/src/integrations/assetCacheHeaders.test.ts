// @vitest-environment node
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { expect, it } from "vitest";
import { assetCacheHeaders } from "@/integrations/assetCacheHeaders";

const CACHE_CONTROL = "public, max-age=3600, stale-while-revalidate=86400";
const latinFont = fontFace("latin.woff2", "U+21-22,U+30-39,U+4E00");

function fontFace(file: string, unicodeRange: string, weight = 400): string {
  return `@font-face{font-family:"Test";src:url("/_astro/fonts/${file}") format("woff2");font-display:swap;unicode-range:${unicodeRange};font-weight:${weight};}`;
}

/** 書体の宣言を持つCSSを出力するビルドを行い、指定のヘッダーが付いたパスを返す */
async function buildAndReadPaths(fontFaces: string[], header: string): Promise<string[]> {
  const outputDir = await mkdtemp(path.join(tmpdir(), "asset-cache-headers-"));
  try {
    await mkdir(path.join(outputDir, "_astro"));
    await writeFile(path.join(outputDir, "_astro", "globals.css"), "body{margin:0}");
    await writeFile(path.join(outputDir, "_astro", "fonts.css"), fontFaces.join(""));

    const buildDone = assetCacheHeaders().hooks["astro:build:done"];
    await buildDone?.({ dir: pathToFileURL(`${outputDir}/`) } as Parameters<typeof buildDone>[0]);

    const headers = await readFile(path.join(outputDir, "_headers"), "utf8");
    return headers
      .split(/\n(?=\/)/)
      .filter((rule) => rule.includes(`\n  ${header}`))
      .map((rule) => rule.split("\n", 1).join());
  } finally {
    await rm(outputDir, { recursive: true });
  }
}

function buildAndReadCachedPaths(fontFaces: string[]): Promise<string[]> {
  return buildAndReadPaths(fontFaces, `Cache-Control: ${CACHE_CONTROL}`);
}

it("コメント欄のCSSと書体だけを、Giscusから読み込めるようにする", async () => {
  const paths = await buildAndReadPaths(
    [latinFont],
    "Access-Control-Allow-Origin: https://giscus.app",
  );

  expect(paths).toEqual(["/comments/*", "/_astro/fonts.*.css", "/_astro/fonts/*"]);
});

it("CSS、JavaScript、縮小した画像、検索の索引、英数字を含む書体だけに、期限を付ける", async () => {
  const paths = await buildAndReadCachedPaths([
    latinFont,
    fontFace("kanji.woff2", "U+4E03,U+4F38,U+50B7"),
  ]);

  expect(paths).toEqual([
    "/_astro/*.css",
    "/_astro/*.js",
    "/_astro/*.webp",
    "/pagefind/*.pf_meta",
    "/pagefind/*.pf_index",
    "/pagefind/*.pf_fragment",
    "/_astro/fonts/latin.woff2",
  ]);
});

it("同じファイルを複数の太さで使う場合、期限を1回だけ付ける", async () => {
  const paths = await buildAndReadCachedPaths([
    fontFace("mono.woff2", "U+0000-00FF", 400),
    fontFace("mono.woff2", "U+0000-00FF", 500),
  ]);

  expect(paths.filter((cachedPath) => cachedPath.endsWith("/mono.woff2"))).toHaveLength(1);
});

it.each([
  { character: "空白", unicodeRange: "U+20" },
  { character: "#", unicodeRange: "U+23" },
  { character: "&", unicodeRange: "U+26" },
  { character: "_", unicodeRange: "U+5F" },
  { character: "`", unicodeRange: "U+60" },
  { character: "©", unicodeRange: "U+A9" },
  { character: "z", unicodeRange: "U+7A-4E00" },
])("$characterを含む書体には、期限を付ける", async ({ unicodeRange }) => {
  const paths = await buildAndReadCachedPaths([latinFont, fontFace("target.woff2", unicodeRange)]);

  expect(paths).toContain("/_astro/fonts/target.woff2");
});

it.each([
  { characters: "=", unicodeRange: "U+3D" },
  { characters: "Zと_の間の記号", unicodeRange: "U+5B-5E" },
])("$charactersだけを含む書体には、期限を付けない", async ({ unicodeRange }) => {
  const paths = await buildAndReadCachedPaths([latinFont, fontFace("target.woff2", unicodeRange)]);

  expect(paths).not.toContain("/_astro/fonts/target.woff2");
});

it("英数字を含む書体が見つからない場合、ビルドを止める", async () => {
  const build = buildAndReadCachedPaths([fontFace("kanji.woff2", "U+4E03")]);

  await expect(build).rejects.toThrow("英数字を含むWebフォントが見つかりません");
});
