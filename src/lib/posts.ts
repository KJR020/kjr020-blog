type DraftablePost = {
  data: {
    draft?: boolean;
  };
};

type DatedPost = {
  data: {
    date: Date;
  };
};

/** 下書きではない、公開対象の記事かを判定する。 */
export function isPublishedPost(post: DraftablePost): boolean {
  return !post.data.draft;
}

/** 公開日の新しい順に並べた配列を返す。元の配列は変更しない。 */
export function sortPostsByNewest<TPost extends DatedPost>(posts: readonly TPost[]): TPost[] {
  return [...posts].sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/** 公開日の順に並べたとき、指定したIDの記事の隣に来る記事を返す。 */
export function findAdjacentPosts<TPost extends DatedPost & { id: string }>(
  posts: readonly TPost[],
  id: string,
): { olderPost: TPost | undefined; newerPost: TPost | undefined } {
  const sortedPosts = sortPostsByNewest(posts);
  const index = sortedPosts.findIndex((post) => post.id === id);
  if (index === -1) return { olderPost: undefined, newerPost: undefined };

  return { olderPost: sortedPosts[index + 1], newerPost: sortedPosts[index - 1] };
}
