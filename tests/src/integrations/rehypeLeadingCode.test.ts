import { describe, expect, it } from "vitest";
import type { HastNode } from "@/integrations/hast";
import { rehypeLeadingCode } from "@/integrations/rehypeLeadingCode";

const text = (value: string): HastNode => ({ type: "text", value });
const element = (tagName: string, ...children: HastNode[]): HastNode => ({
  type: "element",
  tagName,
  properties: {},
  children,
});

/** 変換した後に、先頭の印が付いたコードの文字を返す */
function leadingCodes(...children: HastNode[]): string[] {
  const root: HastNode = { type: "root", children };
  rehypeLeadingCode()(root);
  const collect = (node: HastNode): string[] => [
    ...(node.properties?.className ? [node.children?.[0]?.value ?? ""] : []),
    ...(node.children ?? []).flatMap(collect),
  ];
  return collect(root);
}

describe("rehypeLeadingCode", () => {
  it.each(["p", "li", "td", "h2"])("%sの先頭のコードに印を付ける", (tagName) => {
    expect(leadingCodes(element(tagName, element("code", text("a")), text("を使う")))).toEqual([
      "a",
    ]);
  });

  it("前に改行だけがあるコードにも印を付ける", () => {
    expect(leadingCodes(element("li", text("\n"), element("code", text("a"))))).toEqual(["a"]);
  });

  it("文字の後ろのコードと、2つ目のコードには付けない", () => {
    expect(leadingCodes(element("p", text("次の"), element("code", text("a"))))).toEqual([]);
    expect(
      leadingCodes(
        element("p", element("code", text("a")), text("と"), element("code", text("b"))),
      ),
    ).toEqual(["a"]);
  });

  it("コードブロックには付けない", () => {
    expect(leadingCodes(element("li", element("pre", element("code", text("a")))))).toEqual([]);
  });
});
