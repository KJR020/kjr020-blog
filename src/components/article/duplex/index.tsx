import type { ComponentType } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { withStrictMode } from "@/components/withStrictMode";
import { DecisionFigure } from "./DecisionFigure";
import { LayoutsFigure } from "./LayoutsFigure";
import { StreamsFigure } from "./StreamsFigure";
import "@/styles/article-duplex.css";

const FIGURES: Record<string, ComponentType> = {
  decision: withStrictMode(DecisionFigure),
  streams: withStrictMode(StreamsFigure),
  layouts: withStrictMode(LayoutsFigure),
};

/**
 * 記事内の`data-duplex-figure`の図を、操作できる図へ置き換える。
 *
 * Markdownには静止画を書いておき、JavaScriptが動かない環境とRSSではそのまま表示する。
 */
export function mountDuplexFigures(containers: Iterable<HTMLElement>): void {
  for (const container of containers) {
    const Figure = FIGURES[container.dataset.duplexFigure ?? ""];
    const staticImage = container.querySelector("[data-article-image-trigger]");
    if (!Figure || !staticImage) continue;

    // 描き終えてから差し替える。先に差し替えると、描くまで図の高さがなくなり、後ろの内容が上下に動く
    const host = document.createElement("div");
    flushSync(() => createRoot(host).render(<Figure />));
    staticImage.replaceWith(host);
  }
}
