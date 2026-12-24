import type { ComponentType } from "react";
import { createRoot } from "react-dom/client";
import "@/styles/article-figure-panel.css";

/**
 * 記事内の要素に置いた静止画を、操作できる図へ置き換える。
 *
 * Markdownには静止画を書いておき、JavaScriptが動かない環境ではそのまま表示する。
 */
export function mountFigure(container: HTMLElement, Figure: ComponentType | undefined): void {
  const staticImage = container.querySelector("[data-article-image-trigger]");
  if (!Figure || !staticImage) return;

  const host = document.createElement("div");
  staticImage.replaceWith(host);
  createRoot(host).render(<Figure />);
}
