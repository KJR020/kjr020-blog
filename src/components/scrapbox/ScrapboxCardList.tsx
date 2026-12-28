"use client";

import { RefreshCw } from "lucide-react";
import type { CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { withStrictMode } from "@/components/withStrictMode";
import { cn } from "@/lib/utils";
import { QueryProvider } from "./QueryProvider";
import type { ScrapboxPageData } from "./types";
import { useScrapboxData } from "./useScrapboxData";

interface ScrapboxCardListProps {
  project: string;
  limit?: number;
  className?: string;
  pages?: ScrapboxPageData[];
}

/** 記事の日付（formatPostDate）と同じ表記にする */
function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

const URL_PATTERN = /https?:\/\/\S+/g;

/**
 * Cosenseの記法（リンク、装飾、アイコン、コード、タグ、URL）を、一覧で読める平文へ変換する。
 * 元の行の切れ目は「／」で示す。titleを渡すと、冒頭で繰り返されるタイトルを取り除く。
 */
export function cleanScrapboxDescription(text: string, title = ""): string {
  return text
    .split("\n")
    .map(cleanScrapboxLine)
    .filter((line) => line !== "")
    .map((line, index) => (index === 0 ? removeLeadingTitle(line, title) : line))
    .filter((line) => line !== "")
    .reduce((joined, line) => joined + lineSeparatorAfter(joined) + line, "");
}

/** 文や語句が約物で終わっていれば、切れ目が読み取れるため「／」を入れない */
function lineSeparatorAfter(text: string): string {
  if (text === "" || /[。、．，！？：」』）]$/.test(text)) return "";
  return /[.,!?:]$/.test(text) ? " " : "／";
}

function cleanScrapboxLine(line: string): string {
  return (
    line
      .replace(/\[[^\]]*\.icon(?:\*\d+)?\]/g, "")
      .replace(/\[[*/\-_!#%]+\s+([^\]]*)\]/g, "$1")
      .replace(/\[([^\]]*)\]/g, (_match, inner: string) => inner.replace(URL_PATTERN, ""))
      .replace(URL_PATTERN, "")
      // 行の途中で切れた説明には、閉じていない括弧が残る
      .replace(/[[\]`]/g, "")
      .replace(/(^|\s)#\S+/g, "$1")
      .replace(/\s+/g, " ")
      .trim()
  );
}

function removeLeadingTitle(plain: string, title: string): string {
  if (!title || !plain.startsWith(title)) return plain;
  const rest = plain.slice(title.length);
  // 「16 machinesの音」のように文の一部であるタイトルは残す
  return /^\s*(?:$|[—–\-:：|｜])/.test(rest) ? rest.replace(/^[\s—–\-:：|｜]+/, "") : plain;
}

function ScrapboxCardListInner({ project, limit, className, pages }: ScrapboxCardListProps) {
  const { data, isLoading, isError, refetch } = useScrapboxData(project, {
    initialData: pages,
    limit,
  });

  // project 未指定
  if (!project) {
    return (
      <p className={cn("py-phi-sm text-sm text-muted-foreground", className)}>
        プロジェクト名を指定してください
      </p>
    );
  }

  // ローディング
  // 一覧に替わったときに後ろの内容が動かないよう、表示する件数分の場所を空けておく。
  // 1件の高さは、公開中のメモ100件を5件ずつ並べて測った高さの中央値から決めた
  if (isLoading) {
    return (
      <div
        className={cn("@container border-t border-foreground", className)}
        data-testid="loading-spinner"
      >
        <div
          className="min-h-[calc(var(--note-count)*7.84rem)] py-phi-sm @min-[36rem]:min-h-[calc(var(--note-count)*6.14rem)] noscript:min-h-0"
          style={{ "--note-count": limit ?? 0 } as CSSProperties}
        >
          <RefreshCw className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  // エラー
  if (isError) {
    return (
      <div className={cn("flex flex-col items-start gap-phi-sm py-phi-sm", className)}>
        <p className="text-sm text-muted-foreground">Cosenseを読み込めませんでした</p>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          <RefreshCw className="mr-2 h-4 w-4" />
          再読み込み
        </Button>
      </div>
    );
  }

  // データ 0 件
  // 補助領域では、中身がないのに見出しと枠だけ残さない。
  // 親が :has() で領域ごと畳めるように印を出す。
  if (!data || data.length === 0) {
    return <div data-notes-empty="true" hidden />;
  }

  return (
    <ul className={cn("@container flex flex-col border-t border-foreground", className)}>
      {data.map((page) => {
        const description = cleanScrapboxDescription(page.description, page.title);
        return (
          <li
            key={page.id}
            className="group/note relative grid gap-x-phi-xl gap-y-phi-3xs border-b border-border py-phi-md @min-[36rem]:grid-cols-[7.5rem_minmax(0,1fr)] @min-[36rem]:items-baseline"
          >
            <time
              dateTime={page.updatedAt}
              className="text-(length:--font-size-caption) tracking-[0.02em] text-muted-foreground tabular-nums"
            >
              {formatDate(page.updatedAt)}
            </time>
            <div className="min-w-0">
              {/* 行全体をタイトルのリンクの操作領域にする */}
              <a
                href={page.url}
                target="_blank"
                rel="noopener noreferrer"
                className="type-heading line-clamp-2 text-(length:--font-size-body) leading-snug text-foreground transition-colors after:absolute after:inset-0 after:rounded-sm group-hover/note:text-link focus-visible:text-link focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring"
              >
                {page.title}
              </a>
              {description && (
                <p className="mt-phi-2xs line-clamp-2 max-w-[43em] text-(length:--font-size-small) leading-relaxed text-muted-foreground">
                  {description}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function ScrapboxCardListWithQuery(props: ScrapboxCardListProps) {
  return (
    <QueryProvider>
      <ScrapboxCardListInner {...props} />
    </QueryProvider>
  );
}

export const ScrapboxCardList = withStrictMode(ScrapboxCardListWithQuery);
