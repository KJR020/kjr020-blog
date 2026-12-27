import * as Collapsible from "@radix-ui/react-collapsible";
import { ChevronDown, List } from "lucide-react";
import { useState } from "react";
import { messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";
import type { MobileTOCProps } from "./types";

/**
 * モバイル用折りたたみ目次コンポーネント
 * アコーディオン形式で展開/折りたたみ
 */
export function MobileTOC({ headings, locale, activeId, onItemClick }: MobileTOCProps) {
  const text = messages[locale].article;
  const [isOpen, setIsOpen] = useState(false);
  // 上の階層がない目次で字下げすると、すべての項目が枠の左端の線から離れる
  const hasH2 = headings.some((heading) => heading.level === 2);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();

    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
      history.pushState(null, "", `#${id}`);
    }

    onItemClick?.(id);
    setIsOpen(false); // クリック後に閉じる
  };

  return (
    <Collapsible.Root
      open={isOpen}
      onOpenChange={setIsOpen}
      className="rounded-[var(--radius)] border border-border bg-card px-4 py-1 lg:hidden"
    >
      <Collapsible.Trigger
        className={cn(
          "flex min-h-11 w-full items-center gap-2 py-2",
          "rounded text-sm font-medium text-foreground",
          "hover:text-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          "transition-colors",
        )}
        aria-expanded={isOpen}
        aria-label={isOpen ? text.closeContents : text.openContents}
      >
        <List className="w-4 h-4" aria-hidden="true" />
        <span>{text.contents}</span>
        <ChevronDown
          className={cn(
            "ml-auto w-4 h-4 transition-transform duration-200",
            isOpen && "rotate-180",
          )}
          aria-hidden="true"
        />
      </Collapsible.Trigger>

      <Collapsible.Content
        className={cn(
          "overflow-hidden",
          "data-[state=open]:animate-slideDown data-[state=closed]:animate-slideUp",
        )}
      >
        <nav className="mb-3 mt-1 border-l border-border pl-4" aria-label={text.contents}>
          <ul className="space-y-1 text-sm">
            {headings.map((heading) => {
              const isActive = activeId === heading.id;
              const isNested = hasH2 && heading.level === 3;

              return (
                <li key={heading.id}>
                  <a
                    href={`#${heading.id}`}
                    onClick={(e) => handleClick(e, heading.id)}
                    aria-current={isActive ? "location" : undefined}
                    className={cn(
                      "block rounded-sm py-2 transition-colors duration-200",
                      "hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isNested && "pl-4",
                      isActive ? "text-foreground font-medium" : "text-muted-foreground",
                    )}
                  >
                    {heading.text}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </Collapsible.Content>
    </Collapsible.Root>
  );
}
