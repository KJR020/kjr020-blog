import type { APIContext } from "astro";
import { getPublishedPosts } from "@/lib/getPublishedPosts";
import { createPostsFeed } from "@/lib/postsFeed";

export async function GET({ site, url }: APIContext) {
  return createPostsFeed({
    locale: "en",
    posts: await getPublishedPosts("en"),
    site: site ?? url,
  });
}
