import { type Locale, localeOf } from "@/i18n/locale";

interface AlternateLink {
  hreflang: Locale | "x-default";
  href: string;
}

/**
 * 同じ内容のページが両方の言語にあることを検索エンジンへ伝えるリンクを作る。
 *
 * 検索エンジンはリンクが互いを指すときだけ対とみなすため、対になる2つのページには
 * 自分自身を含む同じリンクを並べる。日本語でも英語でもない言語の読者には、英語版を案内する。
 */
export function createAlternateLinks(pageUrl: URL, counterpartUrl: URL): AlternateLink[] {
  const [japaneseUrl, englishUrl] =
    localeOf(pageUrl.pathname) === "ja" ? [pageUrl, counterpartUrl] : [counterpartUrl, pageUrl];

  return [
    { hreflang: "ja", href: japaneseUrl.href },
    { hreflang: "en", href: englishUrl.href },
    { hreflang: "x-default", href: englishUrl.href },
  ];
}
