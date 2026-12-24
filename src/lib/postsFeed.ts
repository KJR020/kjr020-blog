import rss from "@astrojs/rss";
import { type Locale, localizePath } from "@/i18n/locale";
import { messages } from "@/i18n/messages";
import { SITE_NAME } from "./siteCopy";

interface FeedPost {
  id: string;
  data: {
    title: string;
    description?: string;
    date: Date;
    tags?: string[];
  };
}

const FEED_LANGUAGES: Record<Locale, string> = { ja: "ja-jp", en: "en-us" };

/** 指定した言語の記事を配るRSSを作る。`posts`には、その言語の公開済みの記事を新しい順に渡す。 */
export function createPostsFeed({
  locale,
  posts,
  site,
}: {
  locale: Locale;
  posts: readonly FeedPost[];
  site: URL;
}): Promise<Response> {
  const feedUrl = new URL(localizePath("/rss.xml", locale), site).toString();
  const latestPublishedAt = posts.at(0)?.data.date.toUTCString();

  return rss({
    title: SITE_NAME,
    description: messages[locale].site.description,
    site: new URL(localizePath("/", locale), site),
    trailingSlash: false,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: localizePath(`/posts/${post.id}`, locale),
      categories: post.data.tags,
    })),
    customData: [
      `<language>${FEED_LANGUAGES[locale]}</language>`,
      latestPublishedAt ? `<lastBuildDate>${latestPublishedAt}</lastBuildDate>` : "",
      `<atom:link href="${feedUrl}" rel="self" type="application/rss+xml" xmlns:atom="http://www.w3.org/2005/Atom" />`,
    ].join(""),
  });
}
