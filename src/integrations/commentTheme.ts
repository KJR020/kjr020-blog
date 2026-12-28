import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import { commentThemePath } from "../lib/commentThemePath.ts";

const TOKENS = new URL("../styles/globals.css", import.meta.url);
const THEME = new URL("../styles/comments-theme.css", import.meta.url);

const FONT_STYLESHEET = /^fonts\..+\.css$/;
const CSS_COMMENT = /\/\*[\s\S]*?\*\//g;

/**
 * コメント欄(Giscus)のiframeに読み込ませるCSSを、配色ごとに出力する。
 * サイトのトークンと書体をそのまま使い、値を二重に持たない。
 */
export function commentTheme(): AstroIntegration {
  return {
    name: "kjr020:comment-theme",
    hooks: {
      "astro:build:done": async ({ dir }) => {
        const outputDir = fileURLToPath(dir);
        const fontStylesheet = (await readdir(path.join(outputDir, "_astro"))).find((file) =>
          FONT_STYLESHEET.test(file),
        );
        if (!fontStylesheet) throw new Error("コメント欄に使う書体のCSSが見つかりません");

        const globals = await readFile(TOKENS, "utf8");
        const light = readDeclarations(globals, ":root");
        const dark = readDeclarations(globals, ".dark");
        const theme = await readFile(THEME, "utf8");

        for (const [scheme, tokens] of [
          ["light", light],
          ["dark", light + dark],
        ] as const) {
          const css = `@import "/_astro/${fontStylesheet}";\nmain {${tokens}}\n${theme}`;
          const file = path.join(outputDir, commentThemePath(scheme));
          await mkdir(path.dirname(file), { recursive: true });
          await writeFile(file, css.replace(CSS_COMMENT, "").replace(/\n\s*\n/g, "\n"));
        }
      },
    },
  };
}

/** 行の先頭から始まる規則の、波括弧の中身を返す */
function readDeclarations(css: string, selector: string): string {
  const start = css.indexOf(`\n${selector} {`);
  const end = css.indexOf("\n}", start);
  if (start === -1 || end === -1) throw new Error(`globals.cssに${selector}の規則がありません`);
  return css.slice(css.indexOf("{", start) + 1, end + 1);
}
