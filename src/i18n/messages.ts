import type { Locale } from "./locale";

const jaIntroduction = {
  lead: "とあるWebエンジニアのブログ。",
  detail: "調べたこと、やってみたことを書いています。",
};

const enIntroduction = {
  lead: "A web engineer's blog.",
  detail: "Notes on things I've looked into and tried.",
};

const ja = {
  site: {
    /** meta description、RSS、構造化データで使うサイトの説明 */
    description: "KJR020の技術ブログ",
    /** ホームの紹介文。leadはサイトのOGP画像にも書く */
    introduction: jaIntroduction,
    /** 記事の末尾に置く著者の紹介 */
    authorBio: `${jaIntroduction.lead}${jaIntroduction.detail}`,
  },
  layout: {
    skipLink: "本文へ移動",
    siteNavigation: "サイト",
    footerNavigation: "フッター",
    openMenu: "メニューを開く",
    closeMenu: "メニューを閉じる",
    switchTheme: "テーマを切り替える",
    analyticsNotice: {
      beforeLink: "当サイトではGoogle Analyticsを使用しています。詳しくは",
      link: "プライバシーポリシー",
      afterLink: "をご覧ください。",
    },
  },
  search: {
    label: "記事を検索",
    placeholder: "キーワードを入力",
    close: "検索を閉じる",
    hint: "キーワードを入力して検索",
    searching: "検索しています…",
    noResults: "検索結果が見つかりませんでした",
    unavailable: "検索できません",
  },
  posts: {
    recent: "新しい記事",
    all: "すべての記事",
    listIntroduction: "ブログ記事一覧です。",
    listDescription: "すべての記事一覧",
    tags: "タグ",
    moreTags: "ほかのタグ",
    taggedDescription: (tag: string) => `${tag}タグの記事一覧`,
  },
  article: {
    adjacentPosts: "前後の記事",
    olderPost: "前の記事",
    newerPost: "次の記事",
    comments: "コメント",
    contents: "目次",
    openContents: "目次を開く",
    closeContents: "目次を閉じる",
    enlargeImage: (alt: string) => `画像を拡大: ${alt || "記事内の画像"}`,
    enlargedImage: "画像を拡大表示",
    enlargedImageArea: "拡大した画像",
    closeEnlargedImage: "拡大表示を閉じる",
    scrollBackward: "左へ動かす",
    scrollForward: "右へ動かす",
    playAudio: (name: string) => `再生: ${name}`,
    pauseAudio: (name: string) => `一時停止: ${name}`,
    audioPosition: (name: string) => `再生位置: ${name}`,
    audioProgress: (current: number, total: number) => `${total}秒のうち${current}秒`,
    audioUnavailable: "再生できません",
    codeLanguage: "コードの言語",
    copyCode: "コードをコピー",
    copied: "コピーしました",
    codeCopied: "コードをコピーしました",
    copyFailed: "コピーできませんでした",
    codeCopyFailed: "コードをコピーできませんでした",
    footnotes: "脚注",
    backToReference: "本文の参照位置へ戻る",
  },
  notFound: {
    title: "404 - ページが見つかりません",
    heading: "お探しのページが見つかりませんでした。",
    home: "トップへ戻る",
    posts: "記事一覧",
  },
};

type Messages = typeof ja;

const en: Messages = {
  site: {
    description: "KJR020's tech blog",
    introduction: enIntroduction,
    authorBio: `${enIntroduction.lead} ${enIntroduction.detail}`,
  },
  layout: {
    skipLink: "Skip to content",
    siteNavigation: "Site",
    footerNavigation: "Footer",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    switchTheme: "Switch theme",
    analyticsNotice: {
      beforeLink: "This site uses Google Analytics. See the ",
      link: "privacy policy",
      afterLink: " for details.",
    },
  },
  search: {
    label: "Search posts",
    placeholder: "Type a keyword",
    close: "Close search",
    hint: "Type a keyword to search",
    searching: "Searching…",
    noResults: "No results found",
    unavailable: "Search isn't available",
  },
  posts: {
    recent: "Recently published",
    all: "All posts",
    listIntroduction: "All posts on this blog.",
    listDescription: "All posts on this blog",
    tags: "Tags",
    moreTags: "More tags",
    taggedDescription: (tag) => `Posts tagged ${tag}`,
  },
  article: {
    adjacentPosts: "Previous and next posts",
    olderPost: "Previous post",
    newerPost: "Next post",
    comments: "Comments",
    contents: "Table of contents",
    openContents: "Open table of contents",
    closeContents: "Close table of contents",
    enlargeImage: (alt) => (alt ? `Enlarge image: ${alt}` : "Enlarge image"),
    enlargedImage: "Enlarged image",
    enlargedImageArea: "Enlarged image area",
    closeEnlargedImage: "Close enlarged image",
    scrollBackward: "Scroll left",
    scrollForward: "Scroll right",
    playAudio: (name) => `Play: ${name}`,
    pauseAudio: (name) => `Pause: ${name}`,
    audioPosition: (name) => `Playback position: ${name}`,
    audioProgress: (current, total) => `${current} of ${total} seconds`,
    audioUnavailable: "Can't play",
    codeLanguage: "Code language",
    copyCode: "Copy code",
    copied: "Copied",
    codeCopied: "Code copied",
    copyFailed: "Couldn't copy",
    codeCopyFailed: "Couldn't copy the code",
    footnotes: "Footnotes",
    backToReference: "Back to the reference in the text",
  },
  notFound: {
    title: "404 - Page not found",
    heading: "The page you're looking for couldn't be found.",
    home: "Back to home",
    posts: "All posts",
  },
};

interface LanguageName {
  label: string;
  /** `label`が略称の場合に、支援技術へ伝える名前 */
  accessibleName?: string;
}

/**
 * 言語を切り替えるリンクに出す、移動先の言語の名前。
 *
 * 移動先の言語の読者が読めるように、ページの言語ではなく移動先の言語で書く。
 * 英語を略すのは、Headerの項目を横に並べる最小幅で、`English`では移動先の並びがブログ名に重なるため。
 */
export const languageNames: Record<Locale, LanguageName> = {
  ja: { label: "日本語" },
  en: { label: "EN", accessibleName: "EN (English)" },
};

/**
 * 日本語版と英語版の両方に出す文言。
 *
 * 英語の型を日本語から作るため、訳が1つでも欠けると型検査が失敗する。
 * 英語版に出さない読み上げとCosenseのメモの文言は、それぞれの部品に置く。
 */
export const messages: Record<Locale, Messages> = { ja, en };
