import type { Locale } from "@/i18n/locale";

/**
 * 記事の日付を解釈するタイムゾーン。
 *
 * 記事のfrontmatterは日本時間で書いている。ビルド環境 (CIはUTC) のタイムゾーンで
 * 解釈すると、日本時間の0時〜9時の記事が前日として表示されるため、明示的に固定する。
 */
const POST_TIME_ZONE = "Asia/Tokyo";

const dateFormatters: Record<Locale, Intl.DateTimeFormat> = {
  ja: new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: POST_TIME_ZONE,
  }),
  en: new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: POST_TIME_ZONE,
  }),
};

const monthDayFormatters: Record<Locale, Intl.DateTimeFormat> = {
  ja: new Intl.DateTimeFormat("ja-JP", {
    month: "long",
    day: "numeric",
    timeZone: POST_TIME_ZONE,
  }),
  // 月を省略しないと、記事一覧の日付の列に収まらない
  en: new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: POST_TIME_ZONE,
  }),
};

const yearFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  timeZone: POST_TIME_ZONE,
});

/** 記事の公開日を「2026年9月15日」「Sep 15, 2026」の形式で返す。 */
export function formatPostDate(date: Date, locale: Locale): string {
  return dateFormatters[locale].format(date);
}

/** 年見出しの下に並べる記事の日付を「9月15日」「Sep 15」の形式で返す。 */
export function formatPostMonthDay(date: Date, locale: Locale): string {
  return monthDayFormatters[locale].format(date);
}

/** 記事一覧の年見出しに使う、日本時間での年を返す。 */
export function getPostYear(date: Date): number {
  return Number(yearFormatter.format(date));
}
