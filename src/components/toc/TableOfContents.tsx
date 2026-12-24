import { type RefObject, useEffect, useRef } from "react";
import { withStrictMode } from "@/components/withStrictMode";
import { messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";
import { MobileTOC } from "./MobileTOC";
import { TOCList } from "./TOCList";
import type { TableOfContentsProps } from "./types";
import { useScrollSpy } from "./useScrollSpy";

/** スクロールする要素の下に残っている高さを、CSSで使えるように`--rest-below`へ書き込む */
function useRestBelow(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const update = () => {
      const rest = element.scrollHeight - element.clientHeight - element.scrollTop;
      element.style.setProperty("--rest-below", `${Math.max(rest, 0)}px`);
    };
    // 画面の高さが変わったときは枠の大きさ、書体が届いて折り返しが変わったときは中身の大きさが変わる
    const observer = new ResizeObserver(update);
    for (const target of [element, ...element.children]) observer.observe(target);
    element.addEventListener("scroll", update, { passive: true });

    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", update);
    };
  }, [ref]);
}

/**
 * 目次コンポーネント
 * デスクトップ: 右側スティッキー表示
 * モバイル: 折りたたみアコーディオン表示
 */
function TableOfContentsInner({
  headings,
  locale,
  variant = "responsive",
  className,
  avatarSrc,
  avatarAlt,
}: TableOfContentsProps) {
  const headingIds = headings.map((h) => h.id);
  const { activeId } = useScrollSpy(headingIds);
  const text = messages[locale].article;
  const navigationRef = useRef<HTMLElement>(null);
  useRestBelow(navigationRef);

  // 見出しがない場合は何も表示しない
  if (headings.length === 0) {
    return null;
  }

  const showsMobile = variant === "responsive" || variant === "mobile";
  const showsDesktop = variant === "responsive" || variant === "desktop";

  return (
    <>
      {/* モバイル表示: 折りたたみアコーディオン */}
      {showsMobile && <MobileTOC headings={headings} locale={locale} activeId={activeId} />}

      {/* デスクトップ表示: スティッキーサイドバー */}
      {showsDesktop && (
        <div className={cn("hidden lg:block", "sticky top-24", className)}>
          {/* 左の空きは、現在位置に添えるアバターを置く場所。アバターがなければ列の左端へ揃える */}
          <h2 className={cn("mb-2 text-xs font-bold text-muted-foreground", avatarSrc && "pl-12")}>
            {text.contents}
          </h2>

          {/*
           * ページのスクロールバーと2本並ばないよう、目次のバーは出さない。
           * 代わりに下端を最大3remぼかして続きがあることを示し、残りが減るとぼかしも縮める。
           * 上端は余白と同じ幅だけぼかし、上へ送った項目が文字の途中で切れて見えないようにする
           */}
          <nav
            ref={navigationRef}
            className={cn(
              "max-h-[calc(100vh-10.5rem)] scroll-pt-2 scroll-pb-[3rem] overflow-y-auto pt-2 [scrollbar-width:none]",
              "[mask-image:linear-gradient(transparent,#000_0.5rem,#000_calc(100%-min(var(--rest-below,0px),3rem)),transparent)]",
              avatarSrc && "pl-8",
            )}
            aria-label={text.contents}
            data-toc-scroll-container="true"
          >
            <TOCList
              headings={headings}
              activeId={activeId}
              avatarSrc={avatarSrc}
              avatarAlt={avatarAlt}
            />
          </nav>
        </div>
      )}
    </>
  );
}

export const TableOfContents = withStrictMode(TableOfContentsInner);
