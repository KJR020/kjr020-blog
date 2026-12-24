type MdastNode = {
  type: string;
  value?: string;
  children?: MdastNode[];
};

// 漢字、かな、和文の約物、全角英数字
const JAPANESE =
  "[\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\u3000-\\u303fー\\uff00-\\uffef]";
const LINE_BREAK_BETWEEN_JAPANESE = new RegExp(
  `(?<=${JAPANESE})[ \\t]*\\n[ \\t]*(?=${JAPANESE})`,
  "gu",
);

function joinLines(node: MdastNode): void {
  if (node.type === "text" && node.value) {
    node.value = node.value.replace(LINE_BREAK_BETWEEN_JAPANESE, "");
  }
  node.children?.forEach(joinLines);
}

/**
 * 段落の途中にある、和文どうしの間の改行を取り除く。
 * HTMLでは改行が空白として描かれ、句点の後ろに余分な空きができるため。
 * 欧文が隣り合う改行は、語の区切りとして残す。
 */
export function remarkJoinJapaneseLines() {
  return joinLines;
}
