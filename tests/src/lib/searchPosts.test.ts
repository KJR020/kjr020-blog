import { describe, expect, it } from "vitest";
import { type Pagefind, type PagefindData, searchPosts } from "@/lib/searchPosts";

function post(title: string, content: string, excerpt = content): PagefindData {
  return { url: `/posts/${title}`, meta: { title }, content, excerpt };
}

/** 検索語ごとに、Pagefindが返す記事を決めておく */
function pagefindReturning(hits: Record<string, PagefindData[]>): Pagefind {
  return {
    search: async (query) => ({
      results: (hits[query] ?? []).map((data) => ({ data: async () => data })),
    }),
  };
}

async function searchTitles(hits: Record<string, PagefindData[]>, query: string) {
  return (await searchPosts(pagefindReturning(hits), query)).map(({ meta }) => meta.title);
}

describe("searchPosts", () => {
  it("検索語の先頭の1文字だけに一致した記事を除く", async () => {
    const shortcut = post("検索", "⌘Kで開く", "<mark>⌘K</mark>で開く");
    expect(await searchTitles({ kubernetes: [shortcut] }, "kubernetes")).toEqual([]);
  });

  it("索引で1文字ずつに分かれた語でも、本文に検索語がある記事を残す", async () => {
    const duplex = post("音声対話", "全二重は電話に近い", "<mark>全</mark>二重は電話に近い");
    expect(await searchTitles({ 全二重: [duplex] }, "全二重")).toEqual(["音声対話"]);
  });

  it("入力の途中の語に一致した記事を残す", async () => {
    const lock = post("DB", "デッドロックを調べる", "<mark>デッドロック</mark>を調べる");
    expect(await searchTitles({ デッドロ: [lock] }, "デッドロ")).toEqual(["DB"]);
  });

  it("空白で区切った検索語の、どれかの語に一致した記事を残す", async () => {
    const state = post("状態管理", "stateの管理", "<mark>state</mark>の管理");
    expect(await searchTitles({ "react state": [state] }, "react state")).toEqual(["状態管理"]);
  });

  it("タグだけに一致した記事を残す", async () => {
    const tagged = post("検証", "本文にはタグの語がない");
    expect(await searchTitles({ Testing: [tagged] }, "Testing")).toEqual(["検証"]);
  });

  it("0件のときは検索語を短くして探し、もとの検索語を含む記事だけを返す", async () => {
    const sort = post("graphlib", "トポロジカルソートを試す");
    const other = post("位相", "トポロジカルな性質");
    expect(await searchTitles({ トポロジカル: [sort, other] }, "トポロジカルソート")).toEqual([
      "graphlib",
    ]);
  });

  it("途中で切れた数字と英字を補い、本文が続いている側に「…」を付ける", async () => {
    const content = "論文（arXiv:2301.02111）の音声は1秒あたり24,000個。続きの文";
    const paper = post("論文", content, "02111）の<mark>音声</mark>は1秒あたり24,00");
    const [hit] = await searchPosts(pagefindReturning({ 音声: [paper] }), "音声");
    expect(hit?.excerpt).toBe("…arXiv:2301.02111）の<mark>音声</mark>は1秒あたり24,000…");
  });

  it("本文の全体が入った抜粋には「…」を付けない", async () => {
    const short = post("短い記事", "音声の話。", "<mark>音声</mark>の話。");
    const [hit] = await searchPosts(pagefindReturning({ 音声: [short] }), "音声");
    expect(hit?.excerpt).toBe("<mark>音声</mark>の話。");
  });
});
