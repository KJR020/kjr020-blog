/** 題名から、Markdownのコードを示すバッククォートを取り除く。題名はMarkdownとして変換されないため。 */
export function toPlainTitle(title: string): string {
  return title.replace(/`([^`]+)`/g, "$1");
}
