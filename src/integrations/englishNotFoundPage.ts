import { rename, rmdir } from "node:fs/promises";
import type { AstroIntegration } from "astro";

/** URLが英語の404ページを指すかを返す。 */
export function isEnglishNotFoundPage(url: string): boolean {
  return /^\/en\/404\/?$/.test(new URL(url).pathname);
}

/**
 * 英語の404ページを、Cloudflareが探す`en/404.html`へビルドの最後に移す。
 *
 * Cloudflareは、存在しないURLに近い階層から順に`404.html`を探す。Astroが`404.html`として
 * 出力するのは`src/pages/404.astro`だけで、`src/pages/en/404.astro`は`en/404/index.html`になる。
 */
export function englishNotFoundPage(): AstroIntegration {
  return {
    name: "kjr020:english-not-found-page",
    hooks: {
      "astro:build:done": async ({ dir }) => {
        await rename(new URL("en/404/index.html", dir), new URL("en/404.html", dir));
        await rmdir(new URL("en/404/", dir));
      },
    },
  };
}
