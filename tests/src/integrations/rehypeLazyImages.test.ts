import { describe, expect, it } from "vitest";
import type { HastNode } from "@/integrations/hast";
import { rehypeLazyImages } from "@/integrations/rehypeLazyImages";

/** 記事の画像。本文では段落の中に入る */
function articleImage(src: string): HastNode {
  const image = { type: "element", tagName: "img", properties: { src } };
  return { type: "element", tagName: "p", properties: {}, children: [image] };
}

/** remark-link-cardが出力するカード。imageを省くと、画像のないカードになる */
function linkCard({ favicon, image }: { favicon: string; image?: string }): HastNode {
  const imageHtml = image
    ? `<div class="rlc-image-container"><img class="rlc-image" src="${image}" alt="題名" /></div>`
    : "";
  return {
    type: "raw",
    value: `<a class="rlc-container" href="https://example.com"><img class="rlc-favicon" src="${favicon}" alt="題名 favicon" width="16" height="16">${imageHtml}</a>`,
  };
}

/** `loading="lazy"`が付いた画像のsrcを、記事に出てくる順に返す */
function lazySources(node: HastNode): unknown[] {
  if (node.type === "raw") {
    const tags = node.value?.match(/<img [^>]*>/g) ?? [];
    return tags
      .filter((tag) => tag.includes(' loading="lazy"'))
      .map((tag) => /src="([^"]+)"/.exec(tag)?.[1]);
  }
  if (node.properties?.loading === "lazy") return [node.properties.src];
  return (node.children ?? []).flatMap(lazySources);
}

describe(rehypeLazyImages, () => {
  it.each([
    {
      name: "記事の画像だけの場合、2枚目から後ろを遅らせる",
      children: [articleImage("1.png"), articleImage("2.png"), articleImage("3.png")],
      expected: ["2.png", "3.png"],
    },
    {
      name: "リンクカードだけの場合、2枚目から後ろのカードの画像とfaviconを遅らせる",
      children: [
        linkCard({ favicon: "1.ico", image: "1.png" }),
        linkCard({ favicon: "2.ico", image: "2.png" }),
      ],
      expected: ["2.ico", "2.png"],
    },
    {
      name: "記事の画像がリンクカードより先にある場合、カードの画像とfaviconを遅らせる",
      children: [articleImage("1.png"), linkCard({ favicon: "2.ico", image: "2.png" })],
      expected: ["2.ico", "2.png"],
    },
    {
      name: "リンクカードが記事の画像より先にある場合、記事の画像だけを遅らせる",
      children: [linkCard({ favicon: "1.ico", image: "1.png" }), articleImage("2.png")],
      expected: ["2.png"],
    },
    {
      name: "画像のないリンクカードが最初の画像より前にある場合、最初の画像として数えず、faviconも遅らせない",
      children: [linkCard({ favicon: "1.ico" }), articleImage("2.png"), articleImage("3.png")],
      expected: ["3.png"],
    },
    {
      name: "画像のないリンクカードが最初の画像より後ろにある場合、faviconを遅らせる",
      children: [articleImage("1.png"), linkCard({ favicon: "2.ico" })],
      expected: ["2.ico"],
    },
    {
      name: "画像のないリンクカードしかない場合、どのfaviconも遅らせない",
      children: [linkCard({ favicon: "1.ico" }), linkCard({ favicon: "2.ico" })],
      expected: [],
    },
  ])("$name", ({ children, expected }) => {
    const article = { type: "root", children };

    rehypeLazyImages()(article);

    expect(lazySources(article)).toEqual(expected);
  });
});
