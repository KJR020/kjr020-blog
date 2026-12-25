import { describe, expect, it } from "vitest";
import { rehypeLinkCardsWithoutImage } from "@/integrations/rehypeLinkCardsWithoutImage";

function transform(value: string): string | undefined {
  const card = { type: "raw", value };
  rehypeLinkCardsWithoutImage()({ type: "root", children: [card] });
  return card.value;
}

describe("rehypeLinkCardsWithoutImage", () => {
  it("画像のないリンクカードに、文章だけのカードの印を付ける", () => {
    expect(transform('<a class="rlc-container" href="https://example.com">題名</a>')).toBe(
      '<a class="rlc-container rlc-container--text" href="https://example.com">題名</a>',
    );
  });

  it("画像のあるリンクカードは変えない", () => {
    const card =
      '<a class="rlc-container" href="https://example.com"><div class="rlc-image-container"></div></a>';
    expect(transform(card)).toBe(card);
  });

  it("リンクカードではないHTMLは変えない", () => {
    expect(transform('<a class="other">題名</a>')).toBe('<a class="other">題名</a>');
  });
});
