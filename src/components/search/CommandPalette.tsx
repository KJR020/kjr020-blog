import { useCallback, useEffect, useRef, useState } from "react";
import { withStrictMode } from "@/components/withStrictMode";
import type { Locale } from "@/i18n/locale";
import { messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";

interface PagefindResultData {
  url: string;
  meta: { title: string };
  excerpt: string;
}

interface PagefindResult {
  id: string;
  data: () => Promise<PagefindResultData>;
}

interface PagefindResponse {
  results: PagefindResult[];
}

interface Pagefind {
  search: (query: string) => Promise<PagefindResponse>;
}

interface SearchResultItem {
  url: string;
  title: string;
  excerpt: string;
}

interface CommandPaletteProps {
  locale: Locale;
}

const PAGEFIND_PATH = "/pagefind/pagefind.js";

function CommandPaletteInner({ locale }: CommandPaletteProps) {
  const text = messages[locale].search;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pagefindRef = useRef<Pagefind | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [pagefindError, setPagefindError] = useState(false);

  const loadPagefind = useCallback(async (): Promise<Pagefind | null> => {
    if (pagefindRef.current) return pagefindRef.current;
    try {
      const pf = (await import(/* @vite-ignore */ PAGEFIND_PATH)) as unknown as Pagefind;
      pagefindRef.current = pf;
      return pf;
    } catch {
      setPagefindError(true);
      return null;
    }
  }, []);

  const openDialog = useCallback(() => {
    if (!dialogRef.current?.open) {
      dialogRef.current?.showModal();
    }
    setTimeout(() => inputRef.current?.focus(), 0);
    loadPagefind();
  }, [loadPagefind]);

  useEffect(() => {
    const handleTriggerClick = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest("[data-command-palette-trigger]")) {
        openDialog();
      }
    };

    document.addEventListener("click", handleTriggerClick);

    // 読み込み直後で、このコンポーネントの準備前に押されたSearchも開く
    const pending = window as Window & { __commandPaletteRequested?: boolean };
    if (pending.__commandPaletteRequested) {
      pending.__commandPaletteRequested = false;
      openDialog();
    }

    if (new URLSearchParams(window.location.search).get("search") === "open") {
      openDialog();
    }

    return () => document.removeEventListener("click", handleTriggerClick);
  }, [openDialog]);

  // Reset state on dialog close (handles Escape, backdrop click, programmatic close)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      setQuery("");
      setResults([]);
      setActiveIndex(0);
    };

    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, []);

  // Global ⌘K / Ctrl+K listener
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        if (dialogRef.current?.open) {
          dialogRef.current.close();
        } else {
          openDialog();
        }
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [openDialog]);

  // Debounced search
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setActiveIndex(0);
      return;
    }

    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setIsLoading(true);
      const pf = await loadPagefind();
      if (!pf) {
        setIsLoading(false);
        return;
      }
      try {
        const response = await pf.search(query);
        const data = await Promise.all(response.results.slice(0, 8).map((r) => r.data()));
        setResults(
          data.map((d) => ({
            url: d.url,
            title: d.meta.title,
            excerpt: d.excerpt,
          })),
        );
        setActiveIndex(0);
      } catch {
        setResults([]);
      } finally {
        setIsLoading(false);
      }
    }, 200);

    return () => clearTimeout(debounceRef.current);
  }, [query, loadPagefind]);

  // Scroll active result into view
  useEffect(() => {
    const el = document.getElementById(`command-palette-result-${activeIndex}`);
    el?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // 閉じるボタンの上では、Enterをボタンの操作として扱う
    if (e.target instanceof HTMLButtonElement) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActiveIndex((i) => Math.min(i + 1, results.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActiveIndex((i) => Math.max(i - 1, 0));
        break;
      case "Enter":
        e.preventDefault();
        if (results[activeIndex]) {
          window.location.href = results[activeIndex].url;
        }
        break;
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      dialogRef.current.close();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClick={handleBackdropClick}
      onKeyDown={handleKeyDown}
      className="command-palette-dialog mx-auto mt-[12vh] mb-auto w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-2xl border border-border bg-popover p-0 text-foreground shadow-[var(--shadow-overlay)]"
    >
      <div className="flex flex-col">
        <div className="flex items-center border-b border-border px-5">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="icon mr-3 shrink-0 text-muted-foreground"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label={text.label}
            aria-autocomplete="list"
            aria-controls="command-palette-results"
            aria-activedescendant={
              results.length > 0 ? `command-palette-result-${activeIndex}` : undefined
            }
            aria-expanded={results.length > 0}
            placeholder={text.placeholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            // Noto Sans JPは字面が行の中央より下がるため、その分だけ上へ寄せてアイコンと揃える
            className="min-w-0 flex-1 bg-transparent pt-[calc(1rem-0.07em)] pb-[calc(1rem+0.07em)] text-base text-foreground outline-none placeholder:text-muted-foreground"
          />
          {/* 指で操作する端末にはEscキーがないため、代わりに閉じるアイコンを見せる */}
          <button
            type="button"
            aria-label={text.close}
            onClick={() => dialogRef.current?.close()}
            className="group -mr-3 inline-flex size-11 shrink-0 items-center justify-end pr-3 text-muted-foreground hover:text-foreground"
          >
            <kbd className="rounded-full bg-foreground/6 px-2 py-0.5 text-[0.6875rem] pointer-coarse:hidden">
              Esc
            </kbd>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="icon icon--lg -mr-[5px] hidden pointer-coarse:block"
              aria-hidden="true"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        <div
          id="command-palette-results"
          role="listbox"
          className="max-h-[56vh] overflow-y-auto p-2"
        >
          {pagefindError && (
            <div className="px-3 py-6 text-center text-sm text-balance text-muted-foreground [word-break:auto-phrase]">
              {text.unavailable}
            </div>
          )}
          {!pagefindError && isLoading && (
            <div className="px-3 py-6 text-center text-sm text-balance text-muted-foreground [word-break:auto-phrase]">
              {text.searching}
            </div>
          )}
          {!pagefindError && !isLoading && query.trim() && results.length === 0 && (
            <div className="px-3 py-6 text-center text-sm text-balance text-muted-foreground [word-break:auto-phrase]">
              {text.noResults}
            </div>
          )}
          {!pagefindError &&
            !isLoading &&
            results.map((result, index) => (
              <div
                key={result.url}
                id={`command-palette-result-${index}`}
                role="option"
                tabIndex={-1}
                aria-selected={index === activeIndex}
                className={cn(
                  "relative cursor-pointer rounded-[calc(var(--radius-2xl)-0.5rem)] px-3 py-3 text-sm transition-colors",
                  index === activeIndex
                    ? "bg-foreground/6 text-foreground before:absolute before:inset-y-3 before:left-1 before:w-0.5 before:rounded-full before:bg-brand"
                    : "text-foreground",
                )}
                onClick={() => {
                  window.location.href = result.url;
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") window.location.href = result.url;
                }}
                onMouseEnter={() => setActiveIndex(index)}
              >
                <div className="font-bold leading-snug [word-break:auto-phrase]">
                  {result.title}
                </div>
                <div
                  className="command-palette-excerpt mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground"
                  // biome-ignore lint/security/noDangerouslySetInnerHtml: Pagefind excerpts contain <mark> tags for search highlighting
                  dangerouslySetInnerHTML={{ __html: result.excerpt }}
                />
              </div>
            ))}
          {!pagefindError && !isLoading && !query.trim() && (
            <div className="px-3 py-6 text-center text-sm text-balance text-muted-foreground [word-break:auto-phrase]">
              {text.hint}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}

export const CommandPalette = withStrictMode(CommandPaletteInner);
