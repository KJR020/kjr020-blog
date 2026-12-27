export type ColorScheme = "light" | "dark";

/** コメント欄の配色ごとのCSSを、サイトのどこに置くか */
export function commentThemePath(scheme: ColorScheme): string {
  return `/comments/${scheme}.css`;
}
