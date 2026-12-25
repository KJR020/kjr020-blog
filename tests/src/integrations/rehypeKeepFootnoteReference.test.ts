import { describe, expect, it } from "vitest";
import type { HastNode } from "@/integrations/hast";
import { rehypeKeepFootnoteReference } from "@/integrations/rehypeKeepFootnoteReference";

const text = (value: string): HastNode => ({ type: "text", value });
const reference = (number: string): HastNode => ({
  type: "element",
  tagName: "sup",
  properties: {},
  children: [
    {
      type: "element",
      tagName: "a",
      properties: { dataFootnoteRef: true },
      children: [text(number)],
    },
  ],
});

/** 段落の文字を並べ、改行しないまとまりを`<>`で囲む */
function transform(...children: HastNode[]): string {
  const paragraph: HastNode = { type: "element", tagName: "p", properties: {}, children };
  rehypeKeepFootnoteReference()({ type: "root", children: [paragraph] });
  const read = (node: HastNode): string => {
    const content = node.value ?? node.children?.map(read).join("") ?? "";
    return node.tagName === "span" ? `<${content}>` : content;
  };
  return read(paragraph);
}

describe("rehypeKeepFootnoteReference", () => {
  it("番号を、直前の1文字と直後の句点と一緒にまとめる", () => {
    expect(transform(text("数値で表します"), reference("5"), text("。1秒あたり"))).toBe(
      "数値で表しま<す5。>1秒あたり",
    );
  });

  it("続けて置いた番号を、1つにまとめる", () => {
    expect(transform(text("a deadlock."), reference("1"), reference("2"), text(" It"))).toBe(
      "a deadlock<.12> It",
    );
  });

  it("サロゲートペアの文字を途中で分けない", () => {
    expect(transform(text("魚の𩸽"), reference("1"))).toBe("魚の<𩸽1>");
  });

  it("直前が文字でないときは、直後の句読点とだけまとめる", () => {
    const code: HastNode = {
      type: "element",
      tagName: "code",
      properties: {},
      children: [text("git")],
    };
    expect(transform(code, reference("1"), text("、次に"))).toBe("git<1、>次に");
  });

  it("脚注のない段落は変えない", () => {
    expect(transform(text("本文。"))).toBe("本文。");
  });
});
