import { describe, expect, it } from "vitest";
import { getTitleOutdent } from "@/lib/titleOutdent";

describe(getTitleOutdent, () => {
  it.for([
    { title: "Promise.allの使い方", outdent: 0.089 },
    { title: "pytestの使い方", outdent: 0.07 },
    { title: "#設計", outdent: 0.04 },
    { title: "ブログを移管した", outdent: 0.05 },
    { title: "差分管理の考え方", outdent: 0.02 },
  ])("「$title」は、先頭の字の左の空きに合わせて$outdent emになる", ({ title, outdent }) => {
    expect(getTitleOutdent(title)).toBe(outdent);
  });

  it("左に空きのない字で始まる題名は、0になる", () => {
    expect(getTitleOutdent("VS Codeの設定")).toBe(0);
  });

  it.for([
    { title: "『読書の技法』を読んで", outdent: 0.12 },
    { title: "トランザクションの分離レベル", outdent: 0.18 },
  ])("左の空きが広い字で始まる「$title」も、$outdent emになる", ({ title, outdent }) => {
    expect(getTitleOutdent(title)).toBe(outdent);
  });
});
