import { describe, expect, it } from "vitest";
import { createPostsFeed } from "@/lib/postsFeed";

const site = new URL("https://kjr020.dev");
const posts = [
  {
    id: "llm/harness",
    data: {
      title: "Harness engineering",
      description: "How agents build software",
      date: new Date("2026-09-15T00:00:00+09:00"),
      tags: ["LLM"],
    },
  },
];

async function readFeed(locale: "ja" | "en") {
  const response = await createPostsFeed({ locale, posts, site });
  return new DOMParser().parseFromString(await response.text(), "application/xml");
}

describe(createPostsFeed, () => {
  it.each([
    {
      locale: "ja",
      language: "ja-jp",
      description: "KJR020の技術ブログ",
      siteUrl: "https://kjr020.dev/",
      feedUrl: "https://kjr020.dev/rss.xml",
      postUrl: "https://kjr020.dev/posts/llm/harness/",
    },
    {
      locale: "en",
      language: "en-us",
      description: "KJR020's tech blog",
      siteUrl: "https://kjr020.dev/en/",
      feedUrl: "https://kjr020.dev/en/rss.xml",
      postUrl: "https://kjr020.dev/en/posts/llm/harness/",
    },
  ] as const)("localeが$localeの場合、説明、言語、URLがその言語版になる", async ({
    locale,
    language,
    description,
    siteUrl,
    feedUrl,
    postUrl,
  }) => {
    const feed = await readFeed(locale);

    expect(feed.querySelector("channel > language")?.textContent).toBe(language);
    expect(feed.querySelector("channel > description")?.textContent).toBe(description);
    expect(feed.querySelector("channel > link")?.textContent).toBe(siteUrl);
    expect(
      feed.getElementsByTagNameNS("http://www.w3.org/2005/Atom", "link")[0]?.getAttribute("href"),
    ).toBe(feedUrl);
    expect(feed.querySelector("item > link")?.textContent).toBe(postUrl);
  });

  it("guidは、配信済みの記事が未読に戻らないよう、末尾に/のないURLのまま変えない", async () => {
    const feed = await readFeed("ja");
    const guid = feed.querySelector("item > guid");

    expect(guid?.textContent).toBe("https://kjr020.dev/posts/llm/harness");
    // 記事を開くURLとして使われると転送を挟むため、識別子としてだけ使わせる
    expect(guid?.getAttribute("isPermaLink")).toBe("false");
  });
});
