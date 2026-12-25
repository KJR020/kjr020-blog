import type { HastNode } from "./hast.ts";

const LAST_CHARACTER = /\S$/u;
const CLOSING_PUNCTUATION = /^[、。，．,.:;!?！？）)」』】〉》]+/u;

function isFootnoteReference(node: HastNode | undefined): boolean {
  return (
    node?.tagName === "sup" &&
    (node.children?.some((child) => child.properties?.dataFootnoteRef !== undefined) ?? false)
  );
}

/**
 * 脚注の番号を、直前の1文字と直後の句読点ごと`span.footnote-anchor`で包むrehypeプラグイン。
 *
 * 番号だけが行頭に出たり、番号に続く句点が行頭に出たりするのを防ぐ。番号は大きさを持つ箱なので、
 * 改行を禁じる文字を前後に置いても、ブラウザは箱の前後で改行する。
 */
export function rehypeKeepFootnoteReference() {
  return (tree: HastNode): void => {
    keepReferences(tree);
  };
}

function keepReferences(node: HastNode): void {
  if (!node.children) return;
  node.children.forEach(keepReferences);
  if (!node.children.some(isFootnoteReference)) return;

  const kept: HastNode[] = [];
  const rest = [...node.children];
  for (let child = rest.shift(); child; child = rest.shift()) {
    if (!isFootnoteReference(child)) {
      kept.push(child);
      continue;
    }

    const anchored: HastNode[] = [child];
    while (isFootnoteReference(rest[0])) anchored.push(rest.shift() as HastNode);

    const previous = kept.at(-1);
    const character = previous?.type === "text" && LAST_CHARACTER.exec(previous.value ?? "")?.[0];
    if (previous?.value && character) {
      previous.value = previous.value.slice(0, -character.length);
      anchored.unshift({ type: "text", value: character });
    }

    const next = rest[0];
    const punctuation = next?.type === "text" && CLOSING_PUNCTUATION.exec(next.value ?? "")?.[0];
    if (next?.value && punctuation) {
      next.value = next.value.slice(punctuation.length);
      anchored.push({ type: "text", value: punctuation });
    }

    kept.push({
      type: "element",
      tagName: "span",
      properties: { className: ["footnote-anchor"] },
      children: anchored,
    });
  }
  node.children = kept;
}
