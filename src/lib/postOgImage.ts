import type { Locale } from "@/i18n/locale";
import { createOgImagePng, OG_IMAGE_COPY, resolveOgImageAssetPaths } from "./og-image";

/** 記事の題名と公開日を入れたOGP画像を、PNGのレスポンスとして返す。 */
export async function createPostOgImageResponse(
  post: { data: { title: string; date: Date } },
  locale: Locale,
): Promise<Response> {
  const png = await createOgImagePng({
    content: {
      kind: "article",
      publishedAt: post.data.date,
      title: post.data.title,
      url: OG_IMAGE_COPY.url,
    },
    locale,
    ...resolveOgImageAssetPaths(),
  });

  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
}
