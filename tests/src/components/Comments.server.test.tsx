/** @vitest-environment node */
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Comments } from "@/components/Comments";

const giscus = {
  repo: "owner/repo",
  repoId: "repo-id",
  category: "Comments",
  categoryId: "category-id",
  locale: "ja",
} as const;

describe("Comments のサーバー描画", () => {
  it("設定がそろっている場合、ブラウザで読み込む前から見出しを出力する", () => {
    expect(renderToString(<Comments {...giscus} />)).toContain("コメント</h2>");
  });

  it("設定が欠けている場合、何も出力せず、ビルドのログにも警告を出さない", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    expect(renderToString(<Comments {...giscus} repoId="" />)).toBe("");
    expect(warn).not.toHaveBeenCalled();
  });
});
