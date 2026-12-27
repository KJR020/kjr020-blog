import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MobileTOC } from "@/components/toc/MobileTOC";

const parent = { id: "parent", text: "見出し", level: 2 as const };
const child = { id: "child", text: "小見出し", level: 3 as const };

describe("MobileTOC", () => {
  it.each([
    { contents: "H2の下にH3がある", headings: [parent, child], isIndented: true },
    { contents: "H3しかない", headings: [child], isIndented: false },
  ])("$contents目次で、H3を字下げするかは$isIndented", ({ headings, isIndented }) => {
    render(<MobileTOC headings={headings} locale="ja" activeId="" />);
    fireEvent.click(screen.getByRole("button", { name: "目次を開く" }));

    const childLink = screen.getByRole("link", { name: "小見出し" });
    expect(childLink.classList.contains("pl-4")).toBe(isIndented);
  });
});
