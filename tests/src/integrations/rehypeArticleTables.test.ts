// @vitest-environment node
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import { describe, expect, it } from "vitest";
import { rehypeArticleTables } from "@/integrations/rehypeArticleTables";

async function render(markdown: string): Promise<string> {
  const processor = await createMarkdownProcessor({ rehypePlugins: [rehypeArticleTables] });
  const { code } = await processor.render(markdown);
  // 変換の途中で入る、要素の間の改行は比べない
  return code.replace(/>\s+</g, "><");
}

const FRAME = '<div class="article-table"><div class="article-table__scroll"><table>';
const TABLE = "| 項目 | 値 |\n| --- | --- |\n| 幅 | 43ic |";

describe("rehypeArticleTables", () => {
  it("表を、横にスクロールする枠で1回だけ包む", async () => {
    const html = await render(`${TABLE}\n\n段落\n\n${TABLE}`);

    expect(html.split(FRAME)).toHaveLength(3);
    expect(html.split("article-table__scroll")).toHaveLength(3);
    expect(html).toContain("<p>段落</p>");
  });

  it("リストの中の表も包む", async () => {
    const html = await render(`- 項目\n\n${TABLE.replace(/^/gm, "  ")}`);

    expect(html).toContain(FRAME);
  });
});
