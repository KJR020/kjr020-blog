import { type CollectionEntry, getCollection } from "astro:content";
import type { PostSummary } from "@/components/pages/types";
import type { Locale } from "@/i18n/locale";
import { createExcerpt } from "@/lib/postSummary";
import { isPublishedPost, sortPostsByNewest } from "@/lib/posts";

const POST_COLLECTIONS = { ja: "posts", en: "postsEn" } as const satisfies Record<Locale, string>;

/** どちらかの言語の記事 */
export type Post = CollectionEntry<(typeof POST_COLLECTIONS)[Locale]>;

/** 指定した言語の公開済みの記事を、新しい順に返す。 */
export async function getPublishedPosts(locale: Locale): Promise<Post[]> {
  return sortPostsByNewest(await getCollection(POST_COLLECTIONS[locale], isPublishedPost));
}

/** 指定した言語の公開済みの記事を新しい順に返し、一覧で使う派生情報を付ける。 */
export async function getPublishedPostSummaries(locale: Locale): Promise<PostSummary[]> {
  const posts = await getPublishedPosts(locale);
  return posts.map((post) => ({
    id: post.id,
    data: post.data,
    excerpt: post.data.description ?? createExcerpt(post.body ?? ""),
  }));
}
