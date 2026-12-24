import type { HeadingItem } from "@/components/toc";

export type DesignSystemPageId =
  | "overview"
  | "foundations"
  | "components"
  | "patterns"
  | "content"
  | "governance";

type DesignSystemPage = {
  id: DesignSystemPageId;
  label: string;
  href: string;
  /** 概要の索引で、章の名前の下に置く要約 */
  description: string;
};

type Section = {
  /** 本文の見出しの要素のID。目次とURLのアンカーに使う */
  id: string;
  /** 本文の見出しと同じ文言 */
  label: string;
};

type SectionGroup = Section & {
  items: readonly Section[];
};

export const designSystemPages = [
  {
    id: "overview",
    label: "概要",
    href: "/design-system/",
    description: "このカタログの位置付けと、5つの章",
  },
  {
    id: "foundations",
    label: "基盤",
    href: "/design-system/foundations/",
    description: "色、文字、余白、配置。すべてのページが共有する値とルール",
  },
  {
    id: "components",
    label: "コンポーネント",
    href: "/design-system/components/",
    description: "ボタン、タグ、検索など、繰り返し使うUI部品",
  },
  {
    id: "patterns",
    label: "パターン",
    href: "/design-system/patterns/",
    description: "状態、記事、ページを、読者の目的に沿って組み立てる方法",
  },
  {
    id: "content",
    label: "コンテンツ",
    href: "/design-system/content/",
    description: "操作と状態を、自然で具体的な言葉で伝える書き方",
  },
  {
    id: "governance",
    label: "ガバナンス",
    href: "/design-system/governance/",
    description: "仕様、実装、カタログを揃えて保つための役割と更新ルール",
  },
] as const satisfies readonly DesignSystemPage[];

/** 章ごとの節と項目。本文の見出しと同じ順に並べる */
const pageSections: Record<DesignSystemPageId, readonly SectionGroup[]> = {
  overview: [],
  foundations: [
    {
      id: "tokens",
      label: "トークン",
      items: [
        { id: "color", label: "色の役割" },
        { id: "callout-colors", label: "記事のCallout色" },
        { id: "typography", label: "文字階層" },
        { id: "spacing", label: "黄金比スペーシング" },
        { id: "radius", label: "角丸・影" },
        { id: "motion", label: "モーション" },
      ],
    },
    {
      id: "layout",
      label: "レイアウト原則",
      items: [
        { id: "page-shell", label: "ページシェル" },
        { id: "grid", label: "16列グリッド" },
        { id: "grid-breakpoints", label: "Breakpoints" },
        { id: "grid-types", label: "共通のページシェル" },
        { id: "grid-composition", label: "配置パターン" },
        { id: "width-tokens", label: "幅トークン" },
        { id: "spacing-hierarchy", label: "余白の階層" },
        { id: "emphasis-hierarchy", label: "見出しと強調の階層" },
      ],
    },
    {
      id: "responsive",
      label: "レスポンシブ・アクセシビリティ",
      items: [
        { id: "responsive-rules", label: "レスポンシブ規則" },
        { id: "keyboard-aria", label: "キーボード・ARIA" },
        { id: "motion-loading", label: "Motion" },
      ],
    },
  ],
  components: [
    {
      id: "primitives",
      label: "基本部品",
      items: [
        { id: "button", label: "Button" },
        { id: "badge", label: "Badge / Tag" },
        { id: "card", label: "Card" },
        { id: "input", label: "Input / TextLink / Kbd" },
      ],
    },
    {
      id: "navigation",
      label: "ナビゲーション・検索部品",
      items: [
        { id: "global-navigation", label: "Header / Global Navigation" },
        { id: "command-palette", label: "Command Palette" },
        { id: "theme-mobile", label: "Theme Toggle / Mobile Menu" },
      ],
    },
    {
      id: "blog-components",
      label: "ブログ固有部品",
      items: [
        { id: "page-hero", label: "PageHero" },
        { id: "post-card", label: "PostListItem" },
        { id: "kuri", label: "Kuri" },
        { id: "table-of-contents", label: "Table of Contents" },
        { id: "scrapbox-card-list", label: "Scrapbox Card List" },
      ],
    },
  ],
  patterns: [
    {
      id: "states",
      label: "状態の体系",
      items: [
        { id: "interaction-states", label: "操作状態" },
        { id: "async-states", label: "非同期データの4状態" },
        { id: "selection-states", label: "現在地と選択" },
      ],
    },
    {
      id: "article",
      label: "記事コンテンツ",
      items: [
        { id: "markdown-content", label: "Markdown本文" },
        { id: "callout", label: "Callout" },
        { id: "link-card", label: "Link Card" },
        { id: "code-image", label: "Code Copy / Image" },
      ],
    },
    {
      id: "pages",
      label: "ページの型",
      items: [
        { id: "home-page", label: "ホーム" },
        { id: "post-archive-page", label: "記事一覧" },
        { id: "article-reading", label: "記事ページ" },
        { id: "search-page", label: "検索ユーティリティ" },
        { id: "policy-state-page", label: "ポリシー・状態" },
      ],
    },
  ],
  content: [
    {
      id: "writing",
      label: "UIライティング",
      items: [
        { id: "voice", label: "声の性格" },
        { id: "writing-principles", label: "文言設計の6原則" },
        { id: "component-grammar", label: "コンポーネント別の文法" },
        { id: "notation", label: "表記" },
        { id: "state-messages", label: "状態メッセージ" },
      ],
    },
  ],
  governance: [
    {
      id: "governance",
      label: "運用",
      items: [
        { id: "roles", label: "役割と承認" },
        { id: "source-of-truth", label: "Source of Truth" },
        { id: "conformance-rules", label: "適合ルール" },
        { id: "update-method", label: "更新方法" },
      ],
    },
  ],
};

/** 章のページの目次に並べる見出し */
export function getPageHeadings(pageId: DesignSystemPageId): HeadingItem[] {
  return pageSections[pageId].flatMap(({ id, label, items }) => [
    { id, text: label, level: 2 },
    ...items.map((item) => ({ id: item.id, text: item.label, level: 3 as const })),
  ]);
}

/** 章の並び順での、前後の章。概要は索引なので含めない */
export function getAdjacentChapters(pageId: DesignSystemPageId) {
  const chapters = designSystemPages.filter((page) => page.id !== "overview");
  const index = chapters.findIndex((page) => page.id === pageId);
  return { previous: chapters[index - 1], next: chapters[index + 1] };
}

const legacySectionGroups = {
  "/design-system/foundations/": [
    "tokens",
    "color",
    "callout-colors",
    "typography",
    "spacing",
    "radius",
    "motion",
    "layout",
    "page-shell",
    "grid",
    "grid-breakpoints",
    "grid-types",
    "grid-composition",
    "width-tokens",
    "spacing-hierarchy",
    "emphasis-hierarchy",
    "responsive",
    "responsive-rules",
    "keyboard-aria",
    "motion-loading",
  ],
  "/design-system/components/": [
    "primitives",
    "button",
    "badge",
    "card",
    "input",
    "navigation",
    "global-navigation",
    "search-box",
    "command-palette",
    "theme-mobile",
    "blog-components",
    "page-hero",
    "post-card",
    "table-of-contents",
    "scrapbox-card-list",
  ],
  "/design-system/patterns/": [
    "states",
    "interaction-states",
    "async-states",
    "selection-states",
    "article",
    "markdown-content",
    "callout",
    "link-card",
    "code-image",
    "article-reading",
    "pages",
  ],
  "/design-system/content/": [
    "writing",
    "voice",
    "writing-principles",
    "component-grammar",
    "notation",
    "state-messages",
  ],
  "/design-system/governance/": [
    "governance",
    "roles",
    "source-of-truth",
    "conformance-rules",
    "update-method",
  ],
} as const;

export const legacySectionRoutes = Object.fromEntries(
  Object.entries(legacySectionGroups).flatMap(([path, sections]) =>
    sections.map((section) => [section, path]),
  ),
) as Record<string, string>;

/**
 * URLまたはパスが、デザインシステムのカタログ配下のページを指すかを返す。
 *
 * カタログは`noindex`で公開するため、sitemapや公開成果物の検査で除外対象を判定する。
 */
export function isDesignSystemPage(url: string): boolean {
  const { pathname } = new URL(url, "https://example.com");
  return pathname === "/design-system" || pathname.startsWith("/design-system/");
}
