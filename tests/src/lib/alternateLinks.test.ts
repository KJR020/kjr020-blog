import { describe, expect, it } from "vitest";
import { createAlternateLinks } from "@/lib/alternateLinks";

const JAPANESE_POST = "https://kjr020.dev/posts/aws/iam%E3%81%A8%E3%81%AF/";
const ENGLISH_POST = "https://kjr020.dev/en/posts/aws/what-is-iam/";

describe(createAlternateLinks, () => {
  it.each([
    { name: "日本語", pageUrl: JAPANESE_POST, counterpartUrl: ENGLISH_POST },
    { name: "英語", pageUrl: ENGLISH_POST, counterpartUrl: JAPANESE_POST },
  ])("$nameのページでも、自分自身を含む同じリンクになり、x-defaultは英語のページを指す", ({
    pageUrl,
    counterpartUrl,
  }) => {
    expect(createAlternateLinks(new URL(pageUrl), new URL(counterpartUrl))).toEqual([
      { hreflang: "ja", href: JAPANESE_POST },
      { hreflang: "en", href: ENGLISH_POST },
      { hreflang: "x-default", href: ENGLISH_POST },
    ]);
  });
});
