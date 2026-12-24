import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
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
