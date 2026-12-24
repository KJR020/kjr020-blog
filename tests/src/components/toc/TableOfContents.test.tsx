import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TableOfContents } from "@/components/toc/TableOfContents";

const headings = [{ id: "overview", text: "Overview", level: 2 as const }];

/** jsdomにないResizeObserverの代わり。大きさの変化を扱わないテストで使うため、何も通知しない */
class SilentResizeObserver implements ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

describe("TableOfContents", () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", SilentResizeObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    { locale: "ja", heading: "目次", trigger: "目次を開く" },
    { locale: "en", heading: "Table of contents", trigger: "Open table of contents" },
  ] as const)("localeが$localeの場合、見出しを「$heading」、開くボタンを「$trigger」にする", ({
    locale,
    heading,
    trigger,
  }) => {
    render(<TableOfContents headings={headings} locale={locale} />);

    expect(screen.getByRole("heading", { name: heading })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: heading })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: trigger })).toHaveTextContent(heading);
  });
});
