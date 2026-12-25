import { describe, expect, it } from "vitest";
import { assertPostsRendered, createPostStaticPaths, createTagStaticPaths } from "@/lib/postRoutes";

describe(createPostStaticPaths, () => {
  function createPost(
    path: string,
    { id = path.replace(/(\.en)?\.md$/, ""), day = 1, draft = false } = {},
  ) {
    return {
      id,
      filePath: `content/posts/${path}`,
      data: { date: new Date(Date.UTC(2026, 0, day)), draft },
    };
  }

  /** 静的パスを、記事のIDとページに渡す記事のIDだけに縮める */
  function summarize(paths: ReturnType<typeof createPostStaticPaths>) {
    return paths.map(({ params, props }) => ({
      slug: params.slug,
      post: props.post.id,
      olderPost: props.olderPost?.id,
      newerPost: props.newerPost?.id,
      counterpart: props.counterpart?.id,
    }));
  }

  it("公開済みの記事だけを、公開日の順で前後の記事とともに返す", () => {
    const posts = [
      createPost("a/newest.md", { day: 3 }),
      createPost("a/draft.md", { day: 2, draft: true }),
      createPost("a/oldest.md", { day: 1 }),
    ];

    expect(summarize(createPostStaticPaths({ posts, counterparts: [] }))).toEqual([
      { slug: "a/newest", post: "a/newest", olderPost: "a/oldest" },
      { slug: "a/oldest", post: "a/oldest", newerPost: "a/newest" },
    ]);
  });

  it("もう一方の言語で公開済みの記事だけを、対になる記事として返す", () => {
    const posts = [createPost("a/translated.md"), createPost("a/in-translation.md", { day: 2 })];
    const counterparts = [
      createPost("a/translated.en.md", { id: "a/translated-in-english" }),
      createPost("a/in-translation.en.md", { draft: true }),
    ];

    expect(summarize(createPostStaticPaths({ posts, counterparts }))).toMatchObject([
      { slug: "a/translated", counterpart: "a/translated-in-english" },
      { slug: "a/in-translation", counterpart: undefined },
    ]);
  });

  describe("includedDraftIds", () => {
    const fixture = createPost("__test/article.md", { day: 2, draft: true });
    const published = createPost("a/published.md", { day: 1 });

    it("指定した下書きだけを、公開済みの記事に加えて返す", () => {
      const posts = [fixture, createPost("a/draft.md", { draft: true }), published];

      expect(
        summarize(
          createPostStaticPaths({ posts, counterparts: [], includedDraftIds: ["__test/article"] }),
        ),
      ).toEqual([
        { slug: "__test/article", post: "__test/article", olderPost: "a/published" },
        { slug: "a/published", post: "a/published" },
      ]);
    });

    it("指定した下書きどうしは、対になる記事として返す", () => {
      const [fixturePath] = createPostStaticPaths({
        posts: [fixture],
        counterparts: [createPost("__test/article.en.md", { draft: true })],
        includedDraftIds: ["__test/article"],
      });

      expect(fixturePath.props.counterpart?.id).toBe("__test/article");
    });
  });
});

describe(createTagStaticPaths, () => {
  const agents = { id: "agents", data: { date: new Date("2026-01-01"), tags: ["LLM", "Testing"] } };
  const evals = { id: "evals", data: { date: new Date("2026-02-01"), tags: ["LLM"] } };
  const untagged = { id: "untagged", data: { date: new Date("2026-03-01") } };

  it("タグごとに、そのタグの記事を新しい順に返す", () => {
    expect(createTagStaticPaths([agents, evals, untagged])).toEqual([
      { params: { tag: "LLM" }, props: { tag: "LLM", posts: [evals, agents] } },
      { params: { tag: "Testing" }, props: { tag: "Testing", posts: [agents] } },
    ]);
  });
});

describe("assertPostsRendered", () => {
  it("すべての記事が変換済みなら何もしない", () => {
    const posts = [
      { id: "a/post", rendered: { html: "<p>A</p>" } },
      { id: "b/post", rendered: { html: "" } },
    ];

    expect(() => assertPostsRendered(posts)).not.toThrow();
  });

  it("変換に失敗した記事があれば、そのIDを示してビルドを止める", () => {
    const posts = [
      { id: "ok/post", rendered: { html: "<p>OK</p>" } },
      { id: "broken/first", rendered: undefined },
      { id: "broken/second" },
    ];

    expect(() => assertPostsRendered(posts)).toThrow(
      "Markdownの変換に失敗した記事があります: broken/first, broken/second",
    );
  });

  it("2回目のビルドではAstroが失敗の理由を表示しないため、もう一度表示する方法を示す", () => {
    expect(() => assertPostsRendered([{ id: "broken" }])).toThrow("pnpm astro sync --force");
  });
});
