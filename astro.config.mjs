// @ts-check
import { defineConfig, fontProviders } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import pagefind from "astro-pagefind";
import { rehypeMermaid } from "@beoe/rehype-mermaid";
// @ts-ignore
import remarkLinkCard from "remark-link-card";
import remarkMath from "remark-math";
import remarkCallout from "@r4ai/remark-callout";
import { isDesignSystemPage } from "./src/design-system/navigation.ts";
import { messages } from "./src/i18n/messages.ts";
import { assetCacheHeaders } from "./src/integrations/assetCacheHeaders.ts";
import { codeHighlighting } from "./src/integrations/codeColors.ts";
import { commentTheme } from "./src/integrations/commentTheme.ts";
import { englishNotFoundPage, isEnglishNotFoundPage } from "./src/integrations/englishNotFoundPage.ts";
import { fontFaceStylesheet } from "./src/integrations/fontFaceStylesheet.ts";
import { injectedRoutes } from "./src/integrations/injectedRoutes.ts";
import { readAloudAudio } from "./src/integrations/readAloudAudio.ts";
import { rehypeArticleCode } from "./src/integrations/rehypeArticleCode.ts";
import { rehypeArticleFigures } from "./src/integrations/rehypeArticleFigures.ts";
import { rehypeFootnoteLabel } from "./src/integrations/rehypeFootnoteLabel.ts";
import { rehypeImageSizes } from "./src/integrations/rehypeImageSizes.ts";
import { rehypeKeepFootnoteReference } from "./src/integrations/rehypeKeepFootnoteReference.ts";
import { rehypeLazyImages } from "./src/integrations/rehypeLazyImages.ts";
import { rehypeLeadingCode } from "./src/integrations/rehypeLeadingCode.ts";
import { rehypeArticleTables } from "./src/integrations/rehypeArticleTables.ts";
import { rehypeLinkCardsWithoutImage } from "./src/integrations/rehypeLinkCardsWithoutImage.ts";
import { remarkArticleMath } from "./src/integrations/remarkArticleMath.ts";
import { remarkJoinJapaneseLines } from "./src/integrations/remarkJoinJapaneseLines.ts";
import { remarkSkipNestedLinkCards } from "./src/integrations/remarkSkipNestedLinkCards.ts";

/** @type {Record<string, string>} */
const calloutIcons = {
  note: '<svg class="icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
  tip: '<svg class="icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4"/><path d="m6.34 7.34 2.83 2.83"/><path d="M2 12h4"/><path d="m6.34 16.66 2.83-2.83"/><path d="M12 18v4"/><path d="m17.66 16.66-2.83-2.83"/><path d="M22 12h-4"/><path d="m17.66 7.34-2.83 2.83"/></svg>',
  warning: '<svg class="icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  danger: '<svg class="icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
};

/**
 * @param {{ linkCardFetchMode: "live" | "offline" }} options
 * @returns {import("@astrojs/markdown-remark").RemarkPlugins}
 */
export function createRemarkPlugins({ linkCardFetchMode }) {
  /** @type {import("@astrojs/markdown-remark").RemarkPlugins} */
  const remarkPlugins = [
    remarkMath,
    [
      remarkCallout,
      {
        icon: (/** @type {{ type: string }} */ callout) =>
          calloutIcons[callout.type] || calloutIcons.note,
      },
    ],
    // 補足の囲みは1行目の改行で題名と本文を分けるため、その後に実行する
    remarkJoinJapaneseLines,
    remarkArticleMath,
  ];

  if (linkCardFetchMode === "live") {
    remarkPlugins.push(remarkSkipNestedLinkCards);
    remarkPlugins.push([remarkLinkCard, { cache: false, shortenUrl: true }]);
  }

  return remarkPlugins;
}

const linkCardFetchMode = process.env.LINK_CARD_FETCH_MODE === "offline" ? "offline" : "live";

// https://astro.build/config
export default defineConfig({
  site: "https://kjr020.dev",
  compressHTML: true,
  fonts: [
    {
      provider: fontProviders.google(),
      name: "Noto Sans JP",
      cssVariable: "--font-noto-sans-jp",
      weights: ["400 900"],
      styles: ["normal"],
      subsets: ["japanese"],
      fallbacks: ["system-ui", "sans-serif"],
      // 全角グリフ基準のsize-adjust(約197%)で、読み込み中に英数字だけ拡大されるのを防ぐ
      optimizedFallbacks: false,
    },
    {
      provider: fontProviders.google(),
      name: "JetBrains Mono",
      cssVariable: "--font-jetbrains-mono",
      weights: [400, 500],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["ui-monospace", "monospace"],
    },
  ],
  build: {
    format: "directory",
  },
  integrations: [
    react(),
    // デザインシステムのカタログはnoindexで公開するため、検索エンジンへ案内しない。
    // 日本語の404ページはsitemapが自動で除くが、英語の404ページは除かない
    sitemap({ filter: (page) => !isDesignSystemPage(page) && !isEnglishNotFoundPage(page) }),
    pagefind(),
    injectedRoutes(),
    // 音声モデルを外部から取得するため、外部へ接続しないテストビルドでは作らない
    readAloudAudio({ enabled: linkCardFetchMode === "live" }),
    englishNotFoundPage(),
    fontFaceStylesheet(),
    // fontFaceStylesheetが出力したCSSを読み込ませるため、その後に実行する
    commentTheme(),
    // 期限を付ける書体を、fontFaceStylesheetが出力したCSSから選ぶため、その後に実行する
    assetCacheHeaders(),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  markdown: {
    processor: unified({
      remarkPlugins: createRemarkPlugins({ linkCardFetchMode }),
      rehypePlugins: [
        [rehypeImageSizes, { publicDir: new URL("./public/", import.meta.url) }],
        // rehypeImageSizesがカードの画像を属性の並びで探すため、その後に実行する
        rehypeLazyImages,
        rehypeLinkCardsWithoutImage,
        rehypeArticleFigures,
        rehypeArticleTables,
        rehypeArticleCode,
        rehypeFootnoteLabel,
        rehypeKeepFootnoteReference,
        rehypeLeadingCode,
        [rehypeMermaid, { strategy: "inline", darkScheme: "class" }],
      ],
      remarkRehype: {
        footnoteLabel: messages.ja.article.footnotes,
        footnoteLabelTagName: "h2",
      },
    }),
    // Shikiが先にハイライトすると、rehype-mermaidがmermaidのコードブロックを検出できない。
    syntaxHighlight: { type: "shiki", excludeLangs: ["mermaid"] },
    shikiConfig: codeHighlighting,
  },
});
