import { readdir, readFile, writeFile } from "node:fs/promises";
import type { AstroIntegration } from "astro";

/**
 * 指定は404の応答にも付く。デプロイの切り替わりで起きた404がブラウザに残り続けないよう、
 * ファイル名にハッシュが入っていても、期限を1時間にする。
 */
const CACHE_CONTROL = "public, max-age=3600, stale-while-revalidate=86400";

/** 内容のハッシュがファイル名に入るもの。入らない`pagefind.js`などは、古い版が残るため含めない */
const CACHED_PATHS = [
  "/_astro/*.css",
  "/_astro/*.js",
  "/_astro/*.webp",
  "/pagefind/*.pf_meta",
  "/pagefind/*.pf_index",
  "/pagefind/*.pf_fragment",
];

/** コメント欄(Giscus)のiframeが読み込むもの。別のサイトから読み込むため、許可がないとブラウザが使わない */
const COMMENT_PATHS = ["/comments/*", "/_astro/fonts.*.css", "/_astro/fonts/*"];
const COMMENT_ORIGIN = "https://giscus.app";

/**
 * どれかを含む書体に、期限を付ける。どのページにも出る英数字、空白、タグの`#`、Footerの`©`と、
 * 記事の題名に出る記号。題名は字が大きく、記号の字幅が変わると折り返す位置まで変わる。
 */
const CACHED_CHARACTERS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz #©&_`";
const CACHED_CODE_POINTS = Array.from(CACHED_CHARACTERS, (character) => character.charCodeAt(0));

const FONT_FACE = /@font-face\s*\{[^}]*\}/g;

function coversCachedCharacter(unicodeRange: string): boolean {
  return unicodeRange.split(",").some((range) => {
    const [start = "", end = start] = range.trim().replace(/^U\+/i, "").split("-");
    const first = Number.parseInt(start, 16);
    const last = Number.parseInt(end, 16);
    return CACHED_CODE_POINTS.some((codePoint) => first <= codePoint && codePoint <= last);
  });
}

async function readStylesheets(assetsDir: URL): Promise<string> {
  const files = (await readdir(assetsDir)).filter((file) => file.endsWith(".css"));
  const stylesheets = files.map((file) => readFile(new URL(file, assetsDir), "utf8"));
  return (await Promise.all(stylesheets)).join("");
}

function findCachedFontUrls(css: string): string[] {
  const urls = (css.match(FONT_FACE) ?? []).flatMap((fontFace) => {
    const url = /url\("([^"]+)"\)/.exec(fontFace)?.[1];
    const unicodeRange = /unicode-range:([^;}]+)/.exec(fontFace)?.[1];
    return url && unicodeRange && coversCachedCharacter(unicodeRange) ? [url] : [];
  });
  return [...new Set(urls)];
}

/**
 * CSS、JavaScript、ビルド時に縮小した画像、検索の索引、英数字を含むWebフォントを、
 * ページを移るたびに再検証せずに使わせる。
 * Cloudflare Workersの`_headers`として、ビルドの最後に書き出す。
 *
 * 書体は、再検証を待つ間は代わりの書体で描かれ、Webフォントが届いたときに文字の位置が動く。
 * 漢字は代わりの書体と字幅が同じで動かないため、対象にしない。対象を増やすと、ブラウザが
 * 前のページで使った書体まで展開し直し、見たページが増えるほど最初の描画が遅れる。
 *
 * 同じファイルに、コメント欄のiframeからの読み込みを許可する指定も書き出す。
 */
export function assetCacheHeaders(): AstroIntegration {
  return {
    name: "kjr020:asset-cache-headers",
    hooks: {
      "astro:build:done": async ({ dir }) => {
        const fontUrls = findCachedFontUrls(await readStylesheets(new URL("_astro/", dir)));
        if (fontUrls.length === 0) throw new Error("英数字を含むWebフォントが見つかりません");

        const rules = [
          ...[...CACHED_PATHS, ...fontUrls].map(
            (path) => `${path}\n  Cache-Control: ${CACHE_CONTROL}\n`,
          ),
          ...COMMENT_PATHS.map(
            (path) => `${path}\n  Access-Control-Allow-Origin: ${COMMENT_ORIGIN}\n`,
          ),
        ];
        await writeFile(new URL("_headers", dir), rules.join(""));
      },
    },
  };
}
