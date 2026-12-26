import type { ShikiConfig } from "astro";

type Transformer = NonNullable<ShikiConfig["transformers"]>[number];

/** 配色のうち、コードの面とのコントラストが4.5:1に届かない色と、代わりに使う同じ系統の色 */
const READABLE_COLORS = {
  "github-light": {
    "#6a737d": "#656d76",
    "#d73a49": "#cb2431",
    "#22863a": "#176f2c",
    "#e36209": "#bc4c00",
  },
  "github-dark": {
    "#6a737d": "#8b949e",
  },
};

/** Astroの設定からはShikiの色の置き換えを指定できないため、変換の直前に渡す */
const useReadableColors: Transformer = {
  name: "kjr020:readable-colors",
  preprocess(_code, options) {
    options.colorReplacements = READABLE_COLORS;
  },
};

export const codeHighlighting = {
  themes: { light: "github-light", dark: "github-dark" },
  defaultColor: false,
  transformers: [useReadableColors],
} satisfies Partial<ShikiConfig>;
