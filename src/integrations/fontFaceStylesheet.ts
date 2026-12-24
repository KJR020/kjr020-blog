import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";

/** Astroの`<Font>`が、書体ごとに1つずつページへ埋め込む`<style>` */
const EMBEDDED_FONT_FACES = /<style>(@font-face[^<]*)<\/style>/g;

/**
 * ページに埋め込まれた`@font-face`を1つのCSSにまとめ、`<link>`で読み込ませる。
 * HTMLはページを移るたびに受け取り直すため、埋め込んだままでは、どのページにも同じ定義が毎回届く。
 *
 * `<Font>`には`@font-face`を別のファイルへ出す設定がない。ビルドの最後に、できあがったHTMLを書き換える。
 */
export function fontFaceStylesheet(): AstroIntegration {
  return {
    name: "kjr020:font-face-stylesheet",
    hooks: {
      "astro:build:done": async ({ dir }) => {
        const outputDir = fileURLToPath(dir);
        const files = await readdir(outputDir, { recursive: true });

        const stylesheets = new Map<string, string>();
        for (const file of files.filter((name) => name.endsWith(".html"))) {
          const page = linkFontFaces(await readFile(path.join(outputDir, file), "utf8"));
          if (!page) continue;
          await writeFile(path.join(outputDir, file), page.html);
          stylesheets.set(page.stylesheetPath, page.fontFaces);
        }

        for (const [stylesheetPath, fontFaces] of stylesheets) {
          await writeFile(path.join(outputDir, stylesheetPath), fontFaces);
        }
      },
    },
  };
}

type LinkedPage = { html: string; stylesheetPath: string; fontFaces: string };

/** ほかのCSSとの順序を保つため、最初の`<style>`があった位置に`<link>`を置く */
function linkFontFaces(html: string): LinkedPage | undefined {
  const position = html.search(EMBEDDED_FONT_FACES);
  if (position === -1) return undefined;

  const fontFaces = Array.from(html.matchAll(EMBEDDED_FONT_FACES), ([, css]) => css).join("");
  const hash = createHash("sha256").update(fontFaces).digest("hex").slice(0, 8);
  const stylesheetPath = `/_astro/fonts.${hash}.css`;

  const rest = html.replace(EMBEDDED_FONT_FACES, "");
  const link = `<link rel="stylesheet" href="${stylesheetPath}">`;
  return {
    html: rest.slice(0, position) + link + rest.slice(position),
    stylesheetPath,
    fontFaces,
  };
}
