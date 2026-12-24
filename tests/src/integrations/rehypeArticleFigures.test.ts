import { describe, expect, it } from "vitest";
import { rehypeArticleFigures } from "@/integrations/rehypeArticleFigures";

/** 画像だけの段落を1つ持つ記事 */
function createArticle(alt: string) {
  const image = { type: "element", tagName: "img", properties: { src: "diagram.png", alt } };
  const paragraph = { type: "element", tagName: "p", properties: {}, children: [image] };
  return { type: "root", children: [paragraph] };
}

describe(rehypeArticleFigures, () => {
  it.each([
    { path: "posts/aws/iam.md", alt: "構成図", label: "画像を拡大: 構成図" },
    { path: "posts/aws/iam.md", alt: "", label: "画像を拡大: 記事内の画像" },
    { path: "posts/aws/iam.en.md", alt: "Diagram", label: "Enlarge image: Diagram" },
    { path: "posts/aws/iam.en.md", alt: "", label: "Enlarge image" },
  ])("$path の代替テキスト「$alt」の画像では、拡大リンクの名前が「$label」になる", ({
    path,
    alt,
    label,
  }) => {
    const article = createArticle(alt);

    rehypeArticleFigures()(article, { path });

    expect(article).toMatchObject({
      children: [{ tagName: "figure", children: [{ properties: { ariaLabel: label } }] }],
    });
  });
});
