/** 画面の言語。日本語版のURLには接頭辞がなく、英語版は`/en/`の下に置く。 */
export type Locale = "ja" | "en";

/** URLのパスから、そのページの言語を返す。最初の階層が`en`のページだけを英語とする。 */
export function localeOf(pathname: string): Locale {
  return pathname.split("/")[1] === "en" ? "en" : "ja";
}

/** 日本語版のパスを、指定した言語のパスに変える。 */
export function localizePath(path: `/${string}`, locale: Locale): string {
  return locale === "ja" ? path : `/${locale}${path}`;
}

/** もう一方の言語を返す。 */
export function counterpartLocaleOf(locale: Locale): Locale {
  return locale === "ja" ? "en" : "ja";
}

/** ホームのように両方の言語で同じ場所にあるページのパスを、もう一方の言語のパスに変える。 */
export function counterpartPathOf(pathname: string): string {
  return localeOf(pathname) === "ja" ? `/en${pathname}` : pathname.slice("/en".length) || "/";
}

/** 記事の原稿のファイル名から、原稿の言語を返す。英語の原稿は`*.en.md`と名付ける。 */
export function manuscriptLocaleOf(filePath: string | undefined): Locale {
  return filePath?.endsWith(".en.md") ? "en" : "ja";
}

/** ブラウザで表示しているページの言語を返す。記事を加工するスクリプトから使う。 */
export function documentLocale(): Locale {
  return document.documentElement.lang === "en" ? "en" : "ja";
}
