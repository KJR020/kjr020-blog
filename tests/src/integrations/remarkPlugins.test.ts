import { once } from "node:events";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
// @ts-expect-error remark-link-card does not publish type declarations.
import remarkLinkCard from "remark-link-card";
import { describe, expect, it, onTestFinished } from "vitest";

import * as astroConfigModule from "../../../astro.config.mjs";

type CreateRemarkPlugins = (options: { linkCardFetchMode: "live" | "offline" }) => unknown[];

const createRemarkPlugins = (astroConfigModule as { createRemarkPlugins?: CreateRemarkPlugins })
  .createRemarkPlugins;

function getPlugin(pluginEntry: unknown): unknown {
  return Array.isArray(pluginEntry) ? pluginEntry[0] : pluginEntry;
}

/** リンクカードの取得先のページを手元で配信し、そのURLを返す。外部へは接続しない */
async function servePage(title: string): Promise<string> {
  const server = createServer((_request, response) => {
    response.setHeader("Content-Type", "text/html; charset=utf-8");
    response.end(`<title>${title}</title>`);
  });
  server.listen(0, "127.0.0.1");
  onTestFinished(() => {
    server.close();
  });
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  return `http://127.0.0.1:${port}/`;
}

async function renderWithLinkCards(markdown: string): Promise<HTMLElement> {
  const processor = await createMarkdownProcessor({
    remarkPlugins: astroConfigModule.createRemarkPlugins({ linkCardFetchMode: "live" }),
    // コードを扱わないため、読み込みに時間のかかる色分けを省く
    syntaxHighlight: false,
  });
  const article = document.createElement("article");
  article.innerHTML = (await processor.render(markdown)).code;
  return article;
}

describe("createRemarkPlugins", () => {
  it("omits the network-bound link card plugin in offline mode", () => {
    expect(createRemarkPlugins).toBeTypeOf("function");

    const plugins = createRemarkPlugins?.({ linkCardFetchMode: "offline" }) ?? [];

    expect(plugins.map(getPlugin)).not.toContain(remarkLinkCard);
  });

  it("includes the link card plugin in live mode", () => {
    expect(createRemarkPlugins).toBeTypeOf("function");

    const plugins = createRemarkPlugins?.({ linkCardFetchMode: "live" }) ?? [];

    expect(plugins.map(getPlugin)).toContain(remarkLinkCard);
  });

  describe("URLだけの段落", () => {
    it("本文に直接置いた場合、その位置でリンクカードになる", async () => {
      const url = await servePage("紹介するページ");

      const article = await renderWithLinkCards(`冒頭の段落\n\n<${url}>\n\n続きの段落`);

      const [lead, card, next] = article.children;
      expect(lead).toHaveTextContent("冒頭の段落");
      expect(card).toHaveAttribute("href", url);
      expect(card?.querySelector(".rlc-title")).toHaveTextContent("紹介するページ");
      expect(next).toHaveTextContent("続きの段落");
    });

    it.each([
      ["箇条書き", (url: string) => `- <${url}>`],
      ["箇条書きの太字", (url: string) => `- **<${url}>**`],
      ["引用", (url: string) => `> <${url}>`],
      ["コールアウト", (url: string) => `> [!note]\n>\n> <${url}>`],
      ["脚注", (url: string) => `参照[^1]\n\n[^1]: <${url}>`],
    ])("%sの中に置いた場合、リンクのまま残り、記事のほかの部分を上書きしない", async (_place, nest) => {
      const url = await servePage("紹介するページ");

      const article = await renderWithLinkCards(`冒頭の段落\n\n${nest(url)}`);

      expect(article.firstElementChild).toHaveTextContent("冒頭の段落");
      expect(article.querySelector(`a[href="${url}"]`)).toHaveTextContent(url);
      expect(article.querySelector(".rlc-container")).toBeNull();
    });
  });
});
