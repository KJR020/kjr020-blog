import { findAdjacentPosts, isPublishedPost, sortPostsByNewest } from "./posts";
import { findCounterpartPost } from "./postTranslations";

type PostRouteEntry = {
  id: string;
  filePath?: string;
  data: {
    date: Date;
    draft?: boolean;
  };
};

/**
 * 下書きのまま、記事ページを出力するfixture記事のIDを返す。
 *
 * ブラウザテストで固定の記事を開くため、`TEST_FIXTURES=true`を指定したテストビルドだけに含める。
 */
export function getFixturePostIds(): readonly string[] {
  return process.env.TEST_FIXTURES === "true"
    ? ["__test/article", "__test/audio", "__test/long-toc", "__test/math"]
    : [];
}

/**
 * 公開する記事だけを、記事詳細ルートの静的パスと、ページに渡す記事へ変換する。
 *
 * `counterparts`にはもう一方の言語の記事を渡す。対になる記事は、公開しているときだけ返す。
 * `includedDraftIds`に挙げた下書きは例外としてページを作るが、ほかの記事の前後には並べない。
 */
export function createPostStaticPaths<
  TPost extends PostRouteEntry,
  TCounterpart extends PostRouteEntry,
>({
  posts,
  counterparts,
  includedDraftIds = [],
}: {
  posts: readonly TPost[];
  counterparts: readonly TCounterpart[];
  includedDraftIds?: readonly string[];
}) {
  const hasPage = (post: PostRouteEntry) =>
    isPublishedPost(post) || includedDraftIds.includes(post.id);
  const counterpartsWithPage = counterparts.filter(hasPage);

  return posts.filter(hasPage).map((post) => ({
    params: { slug: post.id },
    props: {
      post,
      ...findAdjacentPosts(
        posts.filter((entry) => isPublishedPost(entry) || entry === post),
        post.id,
      ),
      counterpart: findCounterpartPost(post, counterpartsWithPage),
    },
  }));
}

/** 記事に付いたタグごとに、タグページの静的パスと、そのタグの新しい順の記事へ変換する。 */
export function createTagStaticPaths<TPost extends { data: { date: Date; tags?: string[] } }>(
  posts: readonly TPost[],
) {
  const tags = new Set(posts.flatMap((post) => post.data.tags ?? []));

  return Array.from(tags, (tag) => ({
    params: { tag },
    props: {
      tag,
      posts: sortPostsByNewest(posts.filter((post) => post.data.tags?.includes(tag))),
    },
  }));
}

type RenderedPostEntry = {
  id: string;
  rendered?: unknown;
};

/**
 * Markdownの変換に失敗した記事があればビルドを止める。
 *
 * Astroのglobローダーは変換エラーをログに出すだけで処理を続け、`rendered`が
 * 未設定の記事は本文が空のままページとして生成される。Mermaidの描画に使う
 * Chromiumが無い環境などで、空の記事を公開しないようにする。Astroは失敗した結果も
 * 保存し、次のビルドからは理由を表示しないため、表示し直す方法も示す。
 *
 * postsコレクションのglobローダーが、コンテンツ同期時にMarkdownを変換する
 * 前提に立つ。変換を後回しにする設定へ変えた場合は、この判定も見直す。
 */
export function assertPostsRendered(posts: readonly RenderedPostEntry[]): void {
  const failedIds = posts.filter((post) => post.rendered === undefined).map((post) => post.id);

  if (failedIds.length > 0) {
    const message = [
      `Markdownの変換に失敗した記事があります: ${failedIds.join(", ")}`,
      "理由が表示されていないときは、pnpm astro sync --forceで変換し直すと表示されます",
    ].join("\n");
    throw new Error(message);
  }
}
