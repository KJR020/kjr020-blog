import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import { load } from "chibi-runtime/tts";
import { JSDOM } from "jsdom";
import { createMp3Encoder } from "wasm-media-encoders";
import { collectReadableBlocks } from "../lib/readableBlocks.ts";
import { speechAudioPath, toSpeechText } from "../lib/speechText.ts";

const VOICE = "mio";
const BITRATE_KBPS = 48;

/**
 * `readAloud: true`の記事を段落ごとに読み上げた音声を、ビルドの最後に作る。
 *
 * 音声は文の内容から決まる名前でキャッシュし、変わっていない段落は作り直さない。
 */
export function readAloudAudio({ enabled }: { enabled: boolean }): AstroIntegration {
  let cacheDir: string;

  return {
    name: "kjr020:read-aloud-audio",
    hooks: {
      "astro:config:done": ({ config }) => {
        cacheDir = fileURLToPath(config.cacheDir);
      },
      "astro:build:done": async ({ dir, pages, logger }) => {
        if (!enabled) return;
        const outputDir = fileURLToPath(dir);

        const speeches = new Map<string, string>();
        for (const { pathname } of pages) {
          if (!pathname.startsWith("posts/")) continue;
          const html = await readFile(path.join(outputDir, pathname, "index.html"), "utf8");
          for (const text of findReadAloudTexts(html)) {
            speeches.set(await speechAudioPath(text), toSpeechText(text));
          }
        }

        let synthesize: Synthesize | undefined;
        let created = 0;
        for (const [audioPath, text] of speeches) {
          const cached = path.join(cacheDir, audioPath);
          const output = path.join(outputDir, audioPath);
          await mkdir(path.dirname(output), { recursive: true });
          if (await copyIfExists(cached, output)) continue;

          synthesize ??= await createSynthesizer();
          await mkdir(path.dirname(cached), { recursive: true });
          await writeFile(cached, synthesize(text));
          await copyFile(cached, output);
          created++;
        }
        logger.info(`読み上げの音声: ${speeches.size}件（新しく作った音声: ${created}件）`);
      },
    },
  };
}

/** 読み上げを有効にした記事のHTMLから、読み上げる文を表示順に取り出す。 */
export function findReadAloudTexts(html: string): string[] {
  if (!html.includes("data-read-aloud")) return [];
  const { document } = new JSDOM(html).window;
  const article = document.querySelector(".article-reading-content");
  return article ? collectReadableBlocks(article).map(({ text }) => text) : [];
}

type Synthesize = (text: string) => Uint8Array;

async function createSynthesizer(): Promise<Synthesize> {
  const [speaker, encoder] = await Promise.all([load("chibi-tts"), createMp3Encoder()]);

  return (text) => {
    const { audio, sampleRate } = speaker.speak(text, { voice: VOICE });
    encoder.configure({ channels: 1, sampleRate: sampleRate as 24000, bitrate: BITRATE_KBPS });
    // エンコーダーは同じメモリを使い回すため、次に呼ぶ前に写し取る
    const body = encoder.encode([audio]).slice();
    return Buffer.concat([body, encoder.finalize()]);
  };
}

async function copyIfExists(source: string, destination: string): Promise<boolean> {
  try {
    await copyFile(source, destination);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
}
