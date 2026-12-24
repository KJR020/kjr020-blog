import type { APIContext } from "astro";
import { getPublishedPosts, type Post } from "@/lib/getPublishedPosts";
import { createPostOgImageResponse } from "@/lib/postOgImage";

export async function getStaticPaths() {
  const posts = await getPublishedPosts("en");
  return posts.map((post) => ({ params: { slug: post.id }, props: { post } }));
}

export function GET({ props }: APIContext<{ post: Post }>) {
  return createPostOgImageResponse(props.post, "en");
}
