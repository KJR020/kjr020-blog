import { render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TOCList } from "@/components/toc/TOCList";

const headings = [
  { id: "first", text: "最初の見出し", level: 2 as const },
  { id: "second", text: "次の見出し", level: 2 as const },
];

function createRect(top: number, bottom: number): DOMRect {
  return {
    top,
    bottom,
    left: 0,
    right: 200,
    width: 200,
    height: bottom - top,
    x: 0,
    y: top,
    toJSON: () => ({}),
  } as DOMRect;
}

describe("TOCList", () => {
  const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;

  afterEach(() => {
    if (originalScrollIntoView) {
      HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
    }
  });

  it("H2の下のH3だけを字下げし、H3しかない目次では字下げしない", () => {
    const child = { id: "child", text: "小見出し", level: 3 as const };
    const { container, rerender } = render(<TOCList headings={[...headings, child]} activeId="" />);
    const childLink = () => container.querySelector('a[href="#child"]');
    expect(childLink()).toHaveClass("pl-7");

    rerender(<TOCList headings={[child]} activeId="" />);
    expect(childLink()).not.toHaveClass("pl-7");
  });

  it("現在位置の更新ではページを動かさず、目次の内部だけをスクロールする", async () => {
    const scrollIntoView = vi.fn();
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: scrollIntoView,
    });

    const { container, rerender } = render(
      <div data-toc-scroll-container="true">
        <TOCList headings={headings} activeId="first" />
      </div>,
    );
    const scrollContainer = container.firstElementChild as HTMLElement;
    const secondItem = container.querySelector('a[href="#second"]')?.parentElement;
    if (!secondItem) throw new Error("second item not found");

    const scrollBy = vi.fn();
    Object.defineProperty(scrollContainer, "scrollBy", {
      configurable: true,
      value: scrollBy,
    });
    vi.spyOn(scrollContainer, "getBoundingClientRect").mockReturnValue(createRect(0, 100));
    vi.spyOn(secondItem, "getBoundingClientRect").mockReturnValue(createRect(120, 140));

    rerender(
      <div data-toc-scroll-container="true">
        <TOCList headings={headings} activeId="second" />
      </div>,
    );

    await waitFor(() => {
      expect(scrollBy).toHaveBeenCalledWith({ behavior: "smooth", top: 40 });
    });
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("現在位置の項目が目次の下端のぼかしに重なる場合、ぼかしの手前まで送る", async () => {
    const { container, rerender } = render(
      <div data-toc-scroll-container="true" style={{ scrollPaddingBottom: 48 }}>
        <TOCList headings={headings} activeId="" />
      </div>,
    );
    const scrollContainer = container.firstElementChild as HTMLElement;
    const secondItem = container.querySelector('a[href="#second"]')?.parentElement;
    if (!secondItem) throw new Error("second item not found");

    const scrollBy = vi.fn();
    Object.defineProperty(scrollContainer, "scrollBy", { configurable: true, value: scrollBy });
    vi.spyOn(scrollContainer, "getBoundingClientRect").mockReturnValue(createRect(0, 100));
    vi.spyOn(secondItem, "getBoundingClientRect").mockReturnValue(createRect(60, 80));

    rerender(
      <div data-toc-scroll-container="true" style={{ scrollPaddingBottom: 48 }}>
        <TOCList headings={headings} activeId="second" />
      </div>,
    );

    await waitFor(() => {
      expect(scrollBy).toHaveBeenCalledWith({ behavior: "smooth", top: 28 });
    });
  });

  it("現在位置の項目が目次の上端のぼかしに重なる場合、ぼかしの手前まで戻す", async () => {
    const { container, rerender } = render(
      <div data-toc-scroll-container="true" style={{ scrollPaddingTop: 8 }}>
        <TOCList headings={headings} activeId="" />
      </div>,
    );
    const scrollContainer = container.firstElementChild as HTMLElement;
    const firstItem = container.querySelector('a[href="#first"]')?.parentElement;
    if (!firstItem) throw new Error("first item not found");

    const scrollBy = vi.fn();
    Object.defineProperty(scrollContainer, "scrollBy", { configurable: true, value: scrollBy });
    vi.spyOn(scrollContainer, "getBoundingClientRect").mockReturnValue(createRect(0, 100));
    vi.spyOn(firstItem, "getBoundingClientRect").mockReturnValue(createRect(3, 23));

    rerender(
      <div data-toc-scroll-container="true" style={{ scrollPaddingTop: 8 }}>
        <TOCList headings={headings} activeId="first" />
      </div>,
    );

    await waitFor(() => {
      expect(scrollBy).toHaveBeenCalledWith({ behavior: "smooth", top: -5 });
    });
  });

  it("画面の高さが縮んで現在位置の項目がぼかしに重なった場合、ぼかしの手前まで送る", () => {
    const { container, rerender } = render(
      <div data-toc-scroll-container="true" style={{ scrollPaddingBottom: 48 }}>
        <TOCList headings={headings} activeId="" />
      </div>,
    );
    const scrollContainer = container.firstElementChild as HTMLElement;
    const secondItem = container.querySelector('a[href="#second"]')?.parentElement;
    if (!secondItem) throw new Error("second item not found");

    const scrollBy = vi.fn();
    Object.defineProperty(scrollContainer, "scrollBy", { configurable: true, value: scrollBy });
    const containerRect = vi.spyOn(scrollContainer, "getBoundingClientRect");
    containerRect.mockReturnValue(createRect(0, 100));
    vi.spyOn(secondItem, "getBoundingClientRect").mockReturnValue(createRect(32, 52));
    rerender(
      <div data-toc-scroll-container="true" style={{ scrollPaddingBottom: 48 }}>
        <TOCList headings={headings} activeId="second" />
      </div>,
    );

    containerRect.mockReturnValue(createRect(0, 80));
    window.dispatchEvent(new Event("resize"));

    expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ behavior: "smooth", top: 20 });
  });

  it("画面の高さが縮んだとき、キーボードで選んでいる項目があれば、現在位置よりその項目を優先する", () => {
    const { container, rerender } = render(
      <div data-toc-scroll-container="true" style={{ scrollPaddingBottom: 48 }}>
        <TOCList headings={headings} activeId="" />
      </div>,
    );
    const scrollContainer = container.firstElementChild as HTMLElement;
    const [firstLink, secondLink] = container.querySelectorAll("a");
    if (!firstLink.parentElement || !secondLink.parentElement) throw new Error("items not found");

    const scrollBy = vi.fn();
    Object.defineProperty(scrollContainer, "scrollBy", { configurable: true, value: scrollBy });
    const containerRect = vi.spyOn(scrollContainer, "getBoundingClientRect");
    containerRect.mockReturnValue(createRect(0, 100));
    vi.spyOn(firstLink.parentElement, "getBoundingClientRect").mockReturnValue(createRect(0, 20));
    vi.spyOn(secondLink.parentElement, "getBoundingClientRect").mockReturnValue(createRect(32, 52));
    rerender(
      <div data-toc-scroll-container="true" style={{ scrollPaddingBottom: 48 }}>
        <TOCList headings={headings} activeId="first" />
      </div>,
    );

    secondLink.focus();
    containerRect.mockReturnValue(createRect(0, 80));
    window.dispatchEvent(new Event("resize"));

    expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ behavior: "smooth", top: 20 });
  });
});
