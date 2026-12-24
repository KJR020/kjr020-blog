import type { ComponentType } from "react";
import { withStrictMode } from "@/components/withStrictMode";
import { mountFigure } from "../mountFigure";
import { FlowFigure } from "./FlowFigure";
import { GuidanceFigure } from "./GuidanceFigure";
import "@/styles/article-tts.css";

const FIGURES: Record<string, ComponentType> = {
  flow: withStrictMode(FlowFigure),
  guidance: withStrictMode(GuidanceFigure),
};

/** TTSの記事の、`data-tts-figure`の図を操作できるようにする。 */
export function mountTtsFigures(containers: Iterable<HTMLElement>): void {
  for (const container of containers) {
    mountFigure(container, FIGURES[container.dataset.ttsFigure ?? ""]);
  }
}
