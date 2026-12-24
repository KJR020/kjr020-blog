import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TableOfContents } from "@/components/toc/TableOfContents";

const headings = [{ id: "overview", text: "Overview", level: 2 as const }];

describe("TableOfContents", () => {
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
