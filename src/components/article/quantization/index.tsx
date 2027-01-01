import type { ComponentType } from "react";
import { withStrictMode } from "@/components/withStrictMode";
import { mountFigure } from "../mountFigure";
import { LayerGroupsFigure } from "./LayerGroupsFigure";
import { RoundingFigure } from "./RoundingFigure";
import "@/styles/article-quantization.css";

const FIGURES: Record<string, ComponentType> = {
  rounding: withStrictMode(RoundingFigure),
  "layer-groups": withStrictMode(LayerGroupsFigure),
};

/** 量子化の記事の、`data-quantization-figure`の図を操作できるようにする。 */
export function mountQuantizationFigures(containers: Iterable<HTMLElement>): void {
  for (const container of containers) {
    mountFigure(container, FIGURES[container.dataset.quantizationFigure ?? ""]);
  }
}
