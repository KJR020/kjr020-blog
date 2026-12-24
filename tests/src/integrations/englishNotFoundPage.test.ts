import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { englishNotFoundPage, isEnglishNotFoundPage } from "@/integrations/englishNotFoundPage";

type BuildDoneHook = (options: { dir: URL }) => Promise<void>;

describe(englishNotFoundPage, () => {
  let distDir = "";

  beforeEach(async () => {
    distDir = await mkdtemp(join(tmpdir(), "kjr020-english-404-"));
  });

  afterEach(async () => {
    await rm(distDir, { recursive: true, force: true });
  });

  it("ビルドの最後に、en/404/index.htmlをen/404.htmlへ移し、空のディレクトリを残さない", async () => {
    await mkdir(join(distDir, "en", "404"), { recursive: true });
    await writeFile(join(distDir, "en", "404", "index.html"), "Page not found");

    const finishBuild = englishNotFoundPage().hooks["astro:build:done"] as unknown as BuildDoneHook;
    await finishBuild({ dir: pathToFileURL(`${distDir}/`) });

    expect(await readFile(join(distDir, "en", "404.html"), "utf8")).toBe("Page not found");
    expect(existsSync(join(distDir, "en", "404"))).toBe(false);
  });
});

describe(isEnglishNotFoundPage, () => {
  it.each([
    { url: "https://kjr020.dev/en/404/", expected: true },
    { url: "https://kjr020.dev/en/404", expected: true },
    { url: "https://kjr020.dev/en/posts/404/", expected: false },
    { url: "https://kjr020.dev/en/", expected: false },
  ])("$url は、英語の404ページか: $expected", ({ url, expected }) => {
    expect(isEnglishNotFoundPage(url)).toBe(expected);
  });
});
