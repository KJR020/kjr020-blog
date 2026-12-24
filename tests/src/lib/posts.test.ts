import { describe, expect, it } from "vitest";
import { findAdjacentPosts, isPublishedPost, sortPostsByNewest } from "@/lib/posts";

describe("isPublishedPost", () => {
  it.each([
    { name: "draftがfalse", data: { draft: false }, expected: true },
    { name: "draftが未指定", data: {}, expected: true },
    { name: "draftがtrue", data: { draft: true }, expected: false },
  ])("$name の記事は公開対象か: $expected", ({ data, expected }) => {
    expect(isPublishedPost({ data })).toBe(expected);
  });
});

describe("sortPostsByNewest", () => {
  const older = { id: "older", data: { date: new Date("2025-01-01T00:00:00+09:00") } };
  const newer = { id: "newer", data: { date: new Date("2026-01-01T00:00:00+09:00") } };
  const newest = { id: "newest", data: { date: new Date("2026-09-15T00:00:00+09:00") } };

  it("公開日の新しい順に並べる", () => {
    expect(sortPostsByNewest([newer, older, newest]).map((post) => post.id)).toEqual([
      "newest",
      "newer",
      "older",
    ]);
  });

  it("公開日が同じ記事は元の順序を保つ", () => {
    const first = { id: "first", data: { date: newer.data.date } };
    const second = { id: "second", data: { date: newer.data.date } };

    expect(sortPostsByNewest([first, second]).map((post) => post.id)).toEqual(["first", "second"]);
  });

  it("元の配列を変更しない", () => {
    const posts = [older, newest];

    sortPostsByNewest(posts);

    expect(posts).toEqual([older, newest]);
  });

  it("空配列は空配列を返す", () => {
    expect(sortPostsByNewest([])).toEqual([]);
  });
});

describe(findAdjacentPosts, () => {
  const older = { id: "older", data: { date: new Date("2025-01-01T00:00:00+09:00") } };
  const current = { id: "current", data: { date: new Date("2026-01-01T00:00:00+09:00") } };
  const newer = { id: "newer", data: { date: new Date("2026-09-15T00:00:00+09:00") } };

  it("公開日の順で、1つ古い記事と1つ新しい記事を返す", () => {
    const oldest = { id: "oldest", data: { date: new Date("2024-01-01T00:00:00+09:00") } };

    expect(findAdjacentPosts([newer, oldest, current, older], "current")).toEqual({
      olderPost: older,
      newerPost: newer,
    });
  });

  it("最も新しい記事の場合、newerPostはundefinedになる", () => {
    expect(findAdjacentPosts([older, current], "current")).toEqual({
      olderPost: older,
      newerPost: undefined,
    });
  });

  it("最も古い記事の場合、olderPostはundefinedになる", () => {
    expect(findAdjacentPosts([current, newer], "current")).toEqual({
      olderPost: undefined,
      newerPost: newer,
    });
  });

  it("一覧にないIDの場合、どちらもundefinedになる", () => {
    expect(findAdjacentPosts([older, newer], "missing")).toEqual({
      olderPost: undefined,
      newerPost: undefined,
    });
  });
});
