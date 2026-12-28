import Giscus from "@giscus/react";
import { useEffect, useState } from "react";
import { withStrictMode } from "@/components/withStrictMode";
import type { Locale } from "@/i18n/locale";
import { messages } from "@/i18n/messages";
import { type ColorScheme, commentThemePath } from "@/lib/commentThemePath";

interface CommentsProps {
  repo: `${string}/${string}`;
  repoId: string;
  category: string;
  categoryId: string;
  locale: Locale;
}

function CommentsInner({ repo, repoId, category, categoryId, locale }: CommentsProps) {
  const [theme, setTheme] = useState<ColorScheme>("light");
  const isConfigured = Boolean(repo && repoId && category && categoryId);

  useEffect(() => {
    if (!isConfigured) console.warn("Giscus configuration is incomplete");
  }, [isConfigured]);

  useEffect(() => {
    // 初期テーマを判定
    const isDark = document.documentElement.classList.contains("dark");
    setTheme(isDark ? "dark" : "light");

    // MutationObserverでテーマ変更を監視
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.attributeName === "class") {
          const isDarkNow = document.documentElement.classList.contains("dark");
          setTheme(isDarkNow ? "dark" : "light");
        }
      }
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  // 設定が不完全な場合は何も表示しない
  if (!isConfigured) return null;

  return (
    <section aria-labelledby="comments-title" className="noscript:hidden">
      <h2 id="comments-title" className="mb-6 text-xl font-bold">
        {messages[locale].article.comments}
      </h2>
      {/* 読み込みの前後でFooterが動かないよう、コメントが1件もないときの高さ(枠180px+下の隙間5px)を空けておく */}
      <div className="grid min-h-[185px]">
        <Giscus
          repo={repo}
          repoId={repoId}
          category={category}
          categoryId={categoryId}
          mapping="pathname"
          // 0にすると、パスの一部が同じだけの別の記事のスレッドを表示することがある
          strict="1"
          reactionsEnabled="1"
          emitMetadata="1"
          inputPosition="top"
          // iframeはlocalhostのCSSを読み込めないため、手元の画面でも公開中のCSSを使う
          theme={new URL(commentThemePath(theme), import.meta.env.SITE).href}
          lang={locale}
          loading="lazy"
        />
      </div>
    </section>
  );
}

export const Comments = withStrictMode(CommentsInner);
