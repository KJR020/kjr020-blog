import type { ComponentType } from "react";
import { withStrictMode } from "@/components/withStrictMode";
import { mountFigure } from "../mountFigure";
import { DecisionFigure } from "./DecisionFigure";
import { LayoutsFigure } from "./LayoutsFigure";
import { StreamsFigure } from "./StreamsFigure";
import "@/styles/article-duplex.css";

const FIGURES: Record<string, ComponentType> = {
  decision: withStrictMode(DecisionFigure),
  streams: withStrictMode(StreamsFigure),
  layouts: withStrictMode(LayoutsFigure),
};

/** Full Duplexの記事の、`data-duplex-figure`の図を操作できるようにする。 */
export function mountDuplexFigures(containers: Iterable<HTMLElement>): void {
  for (const container of containers) {
    mountFigure(container, FIGURES[container.dataset.duplexFigure ?? ""]);
  }
}
