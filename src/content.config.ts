import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { toPlainTitle } from "./lib/plainTitle";

const posts = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./content/posts" }),
  schema: z.object({
    title: z.string().transform(toPlainTitle),
    date: z.coerce.date(),
    draft: z.boolean().optional().default(false),
    tags: z.array(z.string()).optional().default([]),
    description: z.string().optional(),
    /** 記事本文を読み上げる音声をビルド時に作り、プレーヤーを表示する */
    readAloud: z.boolean().optional().default(false),
  }),
});

export const collections = { posts };
