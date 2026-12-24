import { describe, expect, it } from "vitest";
import { messages } from "@/i18n/messages";

const JAPANESE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}、。]/u;

/**
 * 入れ子の文言を、`search.close`のようなキーと文言の組に開く。
 * 値を受け取る文言には、値がある場合とない場合の両方を渡して文にする。
 */
function listTexts(node: unknown, key: string): { key: string; text: string }[] {
  if (typeof node === "string") return [{ key, text: node }];
  if (typeof node === "function") {
    return ["value", ""].map((value) => ({ key: `${key}("${value}")`, text: node(value) }));
  }
  return Object.entries(node ?? {}).flatMap(([name, child]) =>
    listTexts(child, key ? `${key}.${name}` : name),
  );
}

describe("messages.en", () => {
  it.each(listTexts(messages.en, ""))("$key は、日本語を含まない", ({ text }) => {
    expect(text).not.toMatch(JAPANESE);
  });
});
