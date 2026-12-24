// @vitest-environment node
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { expect, it } from "vitest";
import { fontFaceStylesheet } from "@/integrations/fontFaceStylesheet";

const sansFontFaces =
  '@font-face{font-family:"Sans";src:url("/_astro/fonts/sans.woff2");}:root{--font-sans:"Sans";}';
const monoFontFaces =
  '@font-face{font-family:"Mono";src:url("/_astro/fonts/mono.woff2");}:root{--font-mono:"Mono";}';
const sansPage = `<html><head><style>${sansFontFaces}</style></head></html>`;

/** ページを出力先に置いてビルドの後処理を実行し、出力の全ファイルを`/`から始まるパスで引けるようにする */
async function buildAndReadOutput(pages: Record<string, string>): Promise<Map<string, string>> {
  const outputDir = await mkdtemp(path.join(tmpdir(), "font-face-stylesheet-"));
  try {
    await mkdir(path.join(outputDir, "_astro"));
    for (const [page, html] of Object.entries(pages)) {
      await mkdir(path.dirname(path.join(outputDir, page)), { recursive: true });
      await writeFile(path.join(outputDir, page), html);
    }

    const buildDone = fontFaceStylesheet().hooks["astro:build:done"];
    await buildDone?.({ dir: pathToFileURL(`${outputDir}/`) } as Parameters<typeof buildDone>[0]);

    const output = new Map<string, string>();
    for (const file of await readdir(outputDir, { recursive: true })) {
      if (!path.extname(file)) continue;
      output.set(`/${file}`, await readFile(path.join(outputDir, file), "utf8"));
    }
    return output;
  } finally {
    await rm(outputDir, { recursive: true });
  }
}

/** ページが読み込む、`@font-face`をまとめたCSSのパス */
function fontStylesheetPath(html = ""): string {
  return /<link rel="stylesheet" href="(\/_astro\/fonts\.[^"]+\.css)">/.exec(html)?.[1] ?? "";
}

it("ページに埋め込まれた@font-faceを1つのCSSにまとめ、元の位置で読み込む", async () => {
  const output = await buildAndReadOutput({
    "index.html": `<html><head><meta charset="utf-8"><style>${sansFontFaces}</style> <style>${monoFontFaces}</style><link rel="stylesheet" href="/_astro/globals.css"></head></html>`,
  });

  const html = output.get("/index.html");
  const stylesheetPath = fontStylesheetPath(html);
  expect(html).toBe(
    `<html><head><meta charset="utf-8"><link rel="stylesheet" href="${stylesheetPath}"> <link rel="stylesheet" href="/_astro/globals.css"></head></html>`,
  );
  expect(output.get(stylesheetPath)).toBe(sansFontFaces + monoFontFaces);
});

it("@font-faceが同じページは、階層や名前によらず同じCSSを読み込む", async () => {
  const output = await buildAndReadOutput({
    "index.html": sansPage,
    "tags/C#/index.html": sansPage,
  });

  const stylesheetPath = fontStylesheetPath(output.get("/index.html"));
  expect(output.get(stylesheetPath)).toBe(sansFontFaces);
  expect(output.get("/tags/C#/index.html")).toBe(output.get("/index.html"));
});

it("@font-faceが異なるページは、別の名前のCSSを読み込む", async () => {
  const output = await buildAndReadOutput({
    "index.html": sansPage,
    "code/index.html": `<html><head><style>${monoFontFaces}</style></head></html>`,
  });

  expect(output.get(fontStylesheetPath(output.get("/index.html")))).toBe(sansFontFaces);
  expect(output.get(fontStylesheetPath(output.get("/code/index.html")))).toBe(monoFontFaces);
});

it("@font-faceがないページは変えない", async () => {
  const redirect = "<html><head><style>body{color:red}</style></head></html>";
  const output = await buildAndReadOutput({ "index.html": sansPage, "old/index.html": redirect });

  expect(output.get("/old/index.html")).toBe(redirect);
});
