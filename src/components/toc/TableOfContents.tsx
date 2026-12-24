import { withStrictMode } from "@/components/withStrictMode";
import { cn } from "@/lib/utils";
import { MobileTOC } from "./MobileTOC";
import { TOCList } from "./TOCList";
import type { TableOfContentsProps } from "./types";
import { useScrollSpy } from "./useScrollSpy";

/**
 * 目次コンポーネント
 * デスクトップ: 右側スティッキー表示
 * モバイル: 折りたたみアコーディオン表示
 */
function TableOfContentsInner({
  headings,
  variant = "responsive",
  className,
  avatarSrc,
  avatarAlt,
}: TableOfContentsProps) {
  const headingIds = headings.map((h) => h.id);
  const { activeId } = useScrollSpy(headingIds);

  // 見出しがない場合は何も表示しない
  if (headings.length === 0) {
    return null;
  }

  const showsMobile = variant === "responsive" || variant === "mobile";
  const showsDesktop = variant === "responsive" || variant === "desktop";

  return (
    <>
      {/* モバイル表示: 折りたたみアコーディオン */}
      {showsMobile && <MobileTOC headings={headings} activeId={activeId} />}

      {/* デスクトップ表示: スティッキーサイドバー */}
      {showsDesktop && (
        <div className={cn("hidden lg:block", "sticky top-24", className)}>
          {/* 左の空きは、現在位置に添えるアバターを置く場所。アバターがなければ列の左端へ揃える */}
          <h2 className={cn("mb-2 text-xs font-bold text-muted-foreground", avatarSrc && "pl-12")}>
            目次
          </h2>

          <nav
            // 上下の余白と同じ幅だけ端を薄くし、長い目次が文字の途中で切れて見えないようにする
            className={cn(
              "max-h-[calc(100vh-10.5rem)] overflow-y-auto pt-2 pb-4 [mask-image:linear-gradient(transparent,#000_0.5rem,#000_calc(100%-1rem),transparent)]",
              avatarSrc && "pl-8",
            )}
            aria-label="目次"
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
