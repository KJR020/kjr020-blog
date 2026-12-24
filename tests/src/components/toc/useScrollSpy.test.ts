import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useScrollSpy } from "@/components/toc/useScrollSpy";

const headingIds = ["heading-1", "heading-2", "heading-3"];
/** ページの先頭から見た各見出しの位置 */
const headingOffsets = [600, 1400, 2700];
const viewportHeight = 800;
const pageHeight = 3000;

let scrollY = 0;

function scrollTo(y: number) {
  scrollY = y;
  act(() => {
    window.dispatchEvent(new Event("scroll"));
  });
}

describe("useScrollSpy", () => {
  beforeEach(() => {
    scrollY = 0;
    document.body.innerHTML = headingIds.map((id) => `<h2 id="${id}">${id}</h2>`).join("");
    headingIds.forEach((id, index) => {
      const heading = document.getElementById(id);
      if (!heading) throw new Error(`${id} not found`);
      vi.spyOn(heading, "getBoundingClientRect").mockImplementation(
        () => new DOMRect(0, headingOffsets[index] - scrollY, 100, 40),
      );
    });
    vi.spyOn(window, "scrollY", "get").mockImplementation(() => scrollY);
    vi.spyOn(window, "innerHeight", "get").mockReturnValue(viewportHeight);
    vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(pageHeight);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  it("最初の見出しより上にいるときは、最初の見出しを示す", () => {
    const { result } = renderHook(() => useScrollSpy(headingIds));

    expect(result.current.activeId).toBe("heading-1");
  });

  it("途中の位置で開いたときは、スクロールしなくても読んでいる節を示す", () => {
    scrollY = 1500;

    const { result } = renderHook(() => useScrollSpy(headingIds));

    expect(result.current.activeId).toBe("heading-2");
  });

  it("見出しが画面の上部へ来たら、その節へ切り替える", () => {
    const { result } = renderHook(() => useScrollSpy(headingIds));

    scrollTo(1239);
    expect(result.current.activeId).toBe("heading-1");

    scrollTo(1240);
    expect(result.current.activeId).toBe("heading-2");
  });

  it("見出しが画面にない位置へ一度に移動しても、読んでいる節を示す", () => {
    const { result } = renderHook(() => useScrollSpy(headingIds));

    scrollTo(1900);

    expect(result.current.activeId).toBe("heading-2");
  });

  it("末尾から途中へ一度に戻ると、末尾の節を残さない", () => {
    const { result } = renderHook(() => useScrollSpy(headingIds));

    scrollTo(pageHeight - viewportHeight);
    scrollTo(1900);

    expect(result.current.activeId).toBe("heading-2");
  });

  it.each([
    { case: "末尾に達した", y: 2200 },
    { case: "末尾まで1px以内（小数点以下の丸め誤差）", y: 2198.5 },
  ])("$caseときは、見出しが上部へ届かなくても最後の節を示す", ({ y }) => {
    const { result } = renderHook(() => useScrollSpy(headingIds));

    scrollTo(y);

    expect(result.current.activeId).toBe("heading-3");
  });

  it("画面に収まる短い記事を開いたときは、最初の見出しを示す", () => {
    vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(viewportHeight);

    const { result } = renderHook(() => useScrollSpy(headingIds));

    expect(result.current.activeId).toBe("heading-1");
  });

  it("見出しがない記事では何も示さない", () => {
    const { result } = renderHook(() => useScrollSpy([]));

    expect(result.current.activeId).toBeNull();
  });

  it("アンマウント後は、スクロールしても位置を調べない", () => {
    const { unmount } = renderHook(() => useScrollSpy(headingIds));
    const heading = document.getElementById("heading-1");
    if (!heading) throw new Error("heading-1 not found");

    unmount();
    vi.mocked(heading.getBoundingClientRect).mockClear();
    scrollTo(1900);

    expect(heading.getBoundingClientRect).not.toHaveBeenCalled();
  });
});
