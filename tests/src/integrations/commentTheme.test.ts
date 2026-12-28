// @vitest-environment node
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { commentTheme } from "@/integrations/commentTheme";

/** 出力先に置いたファイルに対してビルドの後処理を行い、配色ごとのCSSを返す */
async function buildThemes(assets: string[]): Promise<{ light: string; dark: string }> {
  const outputDir = await mkdtemp(path.join(tmpdir(), "comment-theme-"));
  try {
    await mkdir(path.join(outputDir, "_astro"));
    for (const asset of assets) await writeFile(path.join(outputDir, "_astro", asset), "");

    const buildDone = commentTheme().hooks["astro:build:done"];
    await buildDone?.({ dir: pathToFileURL(`${outputDir}/`) } as Parameters<typeof buildDone>[0]);

    const read = (scheme: string) =>
      readFile(path.join(outputDir, "comments", `${scheme}.css`), "utf8");
    return { light: await read("light"), dark: await read("dark") };
  } finally {
    await rm(outputDir, { recursive: true });
  }
}

/** 同じ名前の指定が複数あるときに、ブラウザが使う最後の値を返す */
function lastValue(css: string, property: string): string | undefined {
  return Array.from(
    css.matchAll(new RegExp(`(?<![\\w-])${property}: ([^;]+);`, "g")),
    ([, value]) => value,
  ).at(-1);
}

/** サイトのCSSから、規則の中にあるトークンの値を返す */
async function siteToken(selector: string, property: string): Promise<string | undefined> {
  const globals = await readFile("src/styles/globals.css", "utf8");
  const rule = globals.slice(globals.indexOf(`\n${selector} {`));
  return lastValue(rule.slice(0, rule.indexOf("\n}")), property);
}

describe("commentTheme", () => {
  it("サイトの明暗それぞれの文字色と背景色を使う", async () => {
    const { light, dark } = await buildThemes(["fonts.abc.css"]);

    for (const token of ["--ink", "--paper", "color-scheme"]) {
      expect(lastValue(light, token)).toBe(await siteToken(":root", token));
      expect(lastValue(dark, token)).toBe(await siteToken(".dark", token));
    }
  });

  it("ページと同じ書体のCSSを、ほかの指定より先に読み込む", async () => {
    const { light, dark } = await buildThemes(["globals.css", "fonts.abc.css"]);

    // @importは先頭になければ無視される
    expect(light.startsWith('@import "/_astro/fonts.abc.css";')).toBe(true);
    expect(dark.startsWith('@import "/_astro/fonts.abc.css";')).toBe(true);
  });

  it("書体のCSSが見つからない場合、ビルドを止める", async () => {
    await expect(buildThemes(["globals.css"])).rejects.toThrow(
      "コメント欄に使う書体のCSSが見つかりません",
    );
  });
});
