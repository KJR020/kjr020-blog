import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { toPlainTitle } from "./lib/plainTitle";

const POSTS_DIRECTORY = "./content/posts";

const postSchema = z.object({
  title: z.string().transform(toPlainTitle),
  date: z.coerce.date(),
  draft: z.boolean().optional().default(false),
  tags: z.array(z.string()).optional().default([]),
  description: z.string().optional(),
  /** 記事本文を読み上げる音声をビルド時に作り、プレーヤーを表示する */
  readAloud: z.boolean().optional().default(false),
});

const posts = defineCollection({
  loader: glob({ pattern: ["**/*.md", "!**/*.en.md"], base: POSTS_DIRECTORY }),
  schema: postSchema,
});

/** 英語の記事。日本語の一覧やRSSに混ざらないよう、原文とは別のコレクションで読む。 */
const postsEn = defineCollection({
  loader: glob({
    pattern: "**/*.en.md",
    base: POSTS_DIRECTORY,
    // 標準のID生成では、harness-engineering.en.mdが「harness-engineeringen」になる
    generateId: ({ entry, data }) =>
      typeof data.slug === "string" ? data.slug : entry.replace(/\.en\.md$/, "").toLowerCase(),
  }),
  // 読み上げの音声は日本語用のため、英語の記事では使わない
  schema: postSchema.omit({ readAloud: true }).extend({
    // 省略時に本文から作る抜粋は「。」を文の切れ目として探すため、英文では単語の途中で切れる
    description: z.string(),
    /** 記事のID。原文のファイル名に日本語が入る場合だけ書く */
    slug: z.string().optional(),
  }),
});

export const collections = { posts, postsEn };
