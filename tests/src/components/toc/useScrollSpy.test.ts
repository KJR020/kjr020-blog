import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useScrollSpy } from "@/components/toc/useScrollSpy";

// IntersectionObserverのモック
class MockIntersectionObserver {
  private callback: IntersectionObserverCallback;
  readonly options?: IntersectionObserverInit;
  readonly elements: Set<Element> = new Set();
  isDisconnected = false;
  static instances: MockIntersectionObserver[] = [];

  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.callback = callback;
    this.options = options;
    MockIntersectionObserver.instances.push(this);
  }

  observe(element: Element) {
    this.elements.add(element);
  }

  unobserve(element: Element) {
    this.elements.delete(element);
  }

  disconnect() {
    this.elements.clear();
    this.isDisconnected = true;
  }

  // テスト用: エントリを発火させる
  triggerEntries(entries: Partial<IntersectionObserverEntry>[]) {
    if (this.isDisconnected) {
      throw new Error("停止したObserverには通知が届かない");
    }
    const fullEntries = entries.map((entry) => ({
      isIntersecting: false,
      intersectionRatio: 0,
      boundingClientRect: {} as DOMRectReadOnly,
      intersectionRect: {} as DOMRectReadOnly,
      rootBounds: null,
      target: document.createElement("div"),
      time: Date.now(),
      ...entry,
    })) as IntersectionObserverEntry[];
    this.callback(fullEntries, this as unknown as IntersectionObserver);
  }
}

// Strict Modeではeffectが開始・停止・開始と走り、停止済みのObserverが残る。
// 本物のブラウザで通知が届くのは停止していないObserverだけなので、それを取り出して検証する
function getActiveObserver() {
  const activeObservers = MockIntersectionObserver.instances.filter(
    (observer) => !observer.isDisconnected,
  );
  expect(activeObservers).toHaveLength(1);
  return activeObservers[0];
}

describe("useScrollSpy", () => {
  beforeEach(() => {
    MockIntersectionObserver.instances = [];
    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);

    // DOM要素をモック
    document.body.innerHTML = `
      <h2 id="heading-1">Heading 1</h2>
      <h2 id="heading-2">Heading 2</h2>
      <h3 id="heading-3">Heading 3</h3>
    `;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  it("見出しIDリストを渡すとObserverがセットアップされる", () => {
    const headingIds = ["heading-1", "heading-2", "heading-3"];

    renderHook(() => useScrollSpy(headingIds));

    const observedIds = [...getActiveObserver().elements].map((element) => element.id);
    expect(observedIds).toEqual(headingIds);
  });

  it("初期状態では最初の見出しがactiveIdになる", () => {
    const headingIds = ["heading-1", "heading-2"];

    const { result } = renderHook(() => useScrollSpy(headingIds));

    expect(result.current.activeId).toBe("heading-1");
  });

  it("見出しがビューポートに入るとactiveIdが更新される", () => {
    const headingIds = ["heading-1", "heading-2"];

    const { result } = renderHook(() => useScrollSpy(headingIds));

    const observer = getActiveObserver();
    const targetElement = document.getElementById("heading-1");
    if (!targetElement) throw new Error("heading-1 not found");

    act(() => {
      observer.triggerEntries([
        {
          isIntersecting: true,
          target: targetElement,
        },
      ]);
    });

    expect(result.current.activeId).toBe("heading-1");
  });

  it("複数の見出しがビューポート内にある時、最上部の見出しがactiveになる", () => {
    const headingIds = ["heading-1", "heading-2", "heading-3"];

    const { result } = renderHook(() => useScrollSpy(headingIds));

    const observer = getActiveObserver();
    const heading1 = document.getElementById("heading-1");
    const heading2 = document.getElementById("heading-2");
    if (!heading1 || !heading2) throw new Error("headings not found");

    // heading1のboundingClientRectをモック（より上部にある）
    vi.spyOn(heading1, "getBoundingClientRect").mockReturnValue({
      top: 100,
      bottom: 150,
      left: 0,
      right: 100,
      width: 100,
      height: 50,
      x: 0,
      y: 100,
      toJSON: () => ({}),
    });

    // heading2のboundingClientRectをモック（下部にある）
    vi.spyOn(heading2, "getBoundingClientRect").mockReturnValue({
      top: 200,
      bottom: 250,
      left: 0,
      right: 100,
      width: 100,
      height: 50,
      x: 0,
      y: 200,
      toJSON: () => ({}),
    });

    act(() => {
      observer.triggerEntries([
        { isIntersecting: true, target: heading1 },
        { isIntersecting: true, target: heading2 },
      ]);
    });

    // 最上部の見出しがアクティブになる
    expect(result.current.activeId).toBe("heading-1");
  });

  it("effectをやり直すときは、古いObserverを止めてから新しいObserverで監視する", () => {
    const headingIds = ["heading-1", "heading-2"];

    // tests/setup.tsのStrict Modeにより、effectが開始・停止・開始と走る
    renderHook(() => useScrollSpy(headingIds));

    const [firstObserver, secondObserver] = MockIntersectionObserver.instances;
    expect(MockIntersectionObserver.instances).toHaveLength(2);
    expect(firstObserver.isDisconnected).toBe(true);
    expect(secondObserver).toBe(getActiveObserver());
  });

  it("アンマウント時にObserverがクリーンアップされる", () => {
    const headingIds = ["heading-1", "heading-2"];

    const { unmount } = renderHook(() => useScrollSpy(headingIds));
    const observer = getActiveObserver();

    unmount();

    expect(observer.isDisconnected).toBe(true);
  });

  it("headingIdsが空の場合、Observerは作成されない", () => {
    renderHook(() => useScrollSpy([]));

    // headingIdsが空の場合、IntersectionObserverは作成されない
    expect(MockIntersectionObserver.instances.length).toBe(0);
  });

  it("カスタムrootMarginオプションが適用される", () => {
    const headingIds = ["heading-1"];
    const options = { rootMargin: "-100px 0px -50% 0px" };

    renderHook(() => useScrollSpy(headingIds, options));

    expect(getActiveObserver().options?.rootMargin).toBe(options.rootMargin);
  });

  describe("ページ末尾付近でスクロールしたとき", () => {
    const headingIds = ["heading-1", "heading-2", "heading-3"];
    const pageHeight = 2000;
    const viewportHeight = 800;

    const mockScrollPosition = (scrollY: number) => {
      vi.spyOn(window, "scrollY", "get").mockReturnValue(scrollY);
      vi.spyOn(window, "innerHeight", "get").mockReturnValue(viewportHeight);
      vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(pageHeight);
    };

    it.each([
      { case: "末尾に達した", scrollY: 1200 },
      { case: "末尾まで1px以内（小数点以下の丸め誤差）", scrollY: 1198.5 },
    ])("$caseときは最後の見出しがactiveIdになる", ({ scrollY }) => {
      mockScrollPosition(scrollY);
      const { result } = renderHook(() => useScrollSpy(headingIds));

      act(() => {
        window.dispatchEvent(new Event("scroll"));
      });

      expect(result.current.activeId).toBe("heading-3");
    });

    it("末尾から先頭へ一度に戻ると、最初の見出しがactiveIdになる", () => {
      const { result } = renderHook(() => useScrollSpy(headingIds));

      mockScrollPosition(1200);
      act(() => {
        window.dispatchEvent(new Event("scroll"));
      });
      mockScrollPosition(0);
      act(() => {
        window.dispatchEvent(new Event("scroll"));
      });

      expect(result.current.activeId).toBe("heading-1");
    });

    it("末尾まで2px以上残っているときはactiveIdを変えない", () => {
      mockScrollPosition(1198);
      const { result } = renderHook(() => useScrollSpy(headingIds));

      act(() => {
        window.dispatchEvent(new Event("scroll"));
      });

      expect(result.current.activeId).toBe("heading-1");
    });

    it("アンマウント時にscrollリスナーが解除される", () => {
      const removeEventListenerSpy = vi.spyOn(window, "removeEventListener");
      const { unmount } = renderHook(() => useScrollSpy(headingIds));

      unmount();

      expect(removeEventListenerSpy).toHaveBeenCalledWith("scroll", expect.any(Function));
    });
  });
});
