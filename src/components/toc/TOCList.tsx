import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { TOCListProps } from "./types";

/**
 * 目次リストコンポーネント
 * 見出しの階層構造を維持して表示し、アクティブな項目をハイライト
 */
export function TOCList({
  headings,
  activeId,
  onItemClick,
  avatarSrc,
  avatarAlt = "Avatar",
}: TOCListProps) {
  const activeRef = useRef<HTMLLIElement>(null);
  // 上の階層がない目次で字下げすると、すべての項目が「目次」の見出しより内側にずれる
  const hasH2 = headings.some((heading) => heading.level === 2);

  // アクティブ項目か画面の高さが変わったら、TOCサイドバー内で見える位置にスクロール
  useEffect(() => {
    const currentItem = activeRef.current;
    const scrollContainer = currentItem?.closest<HTMLElement>("[data-toc-scroll-container]");
    if (!activeId || !currentItem || !scrollContainer) return;

    const keepVisible = (item: HTMLElement) => {
      const itemRect = item.getBoundingClientRect();
      const containerRect = scrollContainer.getBoundingClientRect();
      // 上下のぼかしに重なると読めないため、ぼかしの分(scroll-padding)だけ内側に収める
      const { scrollPaddingTop, scrollPaddingBottom } = getComputedStyle(scrollContainer);
      const visibleTop = containerRect.top + (Number.parseFloat(scrollPaddingTop) || 0);
      const visibleBottom = containerRect.bottom - (Number.parseFloat(scrollPaddingBottom) || 0);
      const offset =
        itemRect.top < visibleTop
          ? itemRect.top - visibleTop
          : itemRect.bottom > visibleBottom
            ? itemRect.bottom - visibleBottom
            : 0;

      if (offset !== 0) {
        scrollContainer.scrollBy({ behavior: "smooth", top: offset });
      }
    };

    // キーボードで選んでいる項目があれば優先する。現在位置に合わせると、選んだ項目が画面外へ流れる
    const handleResize = () => {
      const focusedItem = scrollContainer.querySelector(":focus-visible")?.closest("li");
      keepVisible(focusedItem ?? currentItem);
    };

    keepVisible(currentItem);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [activeId]);
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();

    // スムーズスクロール
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });

      // URLハッシュを更新（クリック時のみ）
      history.pushState(null, "", `#${id}`);
    }

    onItemClick?.(id);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLAnchorElement>, id: string) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleClick(e as unknown as React.MouseEvent<HTMLAnchorElement>, id);
    }
  };

  return (
    <ul className="border-l border-border text-[0.8125rem] leading-snug">
      {headings.map((heading) => {
        const isActive = activeId === heading.id;
        const isNested = hasH2 && heading.level === 3;

        return (
          <li key={heading.id} ref={isActive ? activeRef : undefined} className="relative">
            {/* 現在位置は左の線を太くして示す */}
            <span
              aria-hidden="true"
              className={cn(
                "absolute -left-px top-1 bottom-1 w-0.5 rounded-full bg-brand transition-opacity duration-300",
                isActive ? "opacity-100" : "opacity-0",
              )}
            />
            {/* アバターアイコン（デスクトップのみ、アクティブ時） */}
            {avatarSrc && isActive && (
              <img
                src={avatarSrc}
                alt={avatarAlt}
                className={cn(
                  "absolute -left-7 top-1/2 -translate-y-1/2",
                  "w-5 h-5 rounded-full",
                  "transition-all duration-300 ease-in-out",
                )}
              />
            )}
            <a
              href={`#${heading.id}`}
              onClick={(e) => handleClick(e, heading.id)}
              onKeyDown={(e) => handleKeyDown(e, heading.id)}
              aria-current={isActive ? "location" : undefined}
              className={cn(
                "block rounded-sm py-1.5 pl-4 text-balance transition-colors duration-200 [word-break:auto-phrase]",
                // 目次は内側でスクロールするため、輪郭を外側に描くと左右が切れる
                "hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                isNested && "pl-7",
                isActive ? "text-foreground font-medium" : "text-muted-foreground",
              )}
            >
              {heading.text}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
