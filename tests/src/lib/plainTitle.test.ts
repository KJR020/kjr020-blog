import { describe, expect, it } from "vitest";
import { toPlainTitle } from "@/lib/plainTitle";

describe("toPlainTitle", () => {
  it.each([
    [
      "コードを示す記号を取り除く",
      "`prefetch_related`と`select_related`について",
      "prefetch_relatedとselect_relatedについて",
    ],
    ["対になっていない記号は残す", "`は何を表すか", "`は何を表すか"],
    ["記号のない題名は変えない", "git stash", "git stash"],
  ])("%s", (_case, title, expected) => {
    expect(toPlainTitle(title)).toBe(expected);
  });
});
