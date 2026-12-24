import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Comments } from "@/components/Comments";

const giscusSettings = {
  repo: "example/blog",
  repoId: "repo-id",
  category: "Announcements",
  categoryId: "category-id",
} as const;

/** Giscusの部品が、コメント欄を読み込むために組み立てたURLを返す */
async function findGiscusUrl(container: HTMLElement): Promise<URL> {
  return waitFor(() => {
    const widget = container.querySelector("giscus-widget");
    const src = widget?.shadowRoot?.querySelector("iframe")?.src;
    if (!src) throw new Error("Giscusのiframeがありません");
    return new URL(src);
  });
}

describe("Comments", () => {
  afterEach(() => {
    window.history.replaceState(null, "", "/");
  });

  it("ページのパスに一致するスレッドだけを、Giscusに探させる", async () => {
    window.history.replaceState(null, "", "/posts/llm/harness-engineering/");

    const { container } = render(<Comments {...giscusSettings} locale="ja" />);
    const { searchParams } = await findGiscusUrl(container);

    expect(searchParams.get("term")).toBe("posts/llm/harness-engineering/");
    // 0にすると、パスを含むだけの別の記事のスレッドも見つける
    expect(searchParams.get("strict")).toBe("1");
  });

  it.each([
    { locale: "ja", heading: "コメント", widgetPath: "/ja/widget" },
    { locale: "en", heading: "Comments", widgetPath: "/en/widget" },
  ] as const)("localeが$localeの場合、見出しとGiscusの画面を同じ言語にする", async ({
    locale,
    heading,
    widgetPath,
  }) => {
    const { container } = render(<Comments {...giscusSettings} locale={locale} />);

    expect(screen.getByRole("heading", { name: heading })).toBeInTheDocument();
    expect((await findGiscusUrl(container)).pathname).toBe(widgetPath);
  });
});
