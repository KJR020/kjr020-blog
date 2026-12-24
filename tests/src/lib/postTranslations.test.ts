import { describe, expect, it } from "vitest";
import { assertTranslationsPublishable, findCounterpartPost } from "@/lib/postTranslations";

const PUBLISHED_AT = new Date("2026-09-15T00:00:00+09:00");

function createPost(path: string, { id = path, date = PUBLISHED_AT, draft = false } = {}) {
  return { id, filePath: `content/posts/${path}`, data: { date, draft } };
}

describe(findCounterpartPost, () => {
  const original = createPost("aws/IAMについて.md", { id: "aws/iamについて" });
  const translation = createPost("aws/IAMについて.en.md", { id: "aws/what-is-iam" });
  const others = [createPost("aws/cognito.md"), createPost("web/IAMについて.md")];

  it.each([
    { name: "原文", post: original, counterpart: translation },
    { name: "英語の原稿", post: translation, counterpart: original },
  ])("$nameには、IDが違っても、同じディレクトリの同じ名前のファイルが対になる", ({
    post,
    counterpart,
  }) => {
    expect(findCounterpartPost(post, [...others, counterpart])).toBe(counterpart);
  });

  it("対になるファイルがない場合、undefinedになる", () => {
    expect(findCounterpartPost(original, others)).toBeUndefined();
  });
});

describe(assertTranslationsPublishable, () => {
  const original = createPost("llm/harness.md");

  it("原文が公開済みで、公開日が同じ場合、何もしない", () => {
    const translation = createPost("llm/harness.en.md", { id: "llm/harness" });

    expect(() => assertTranslationsPublishable([translation], [original])).not.toThrow();
  });

  it.each([
    {
      reason: "対になる原文がない",
      translation: createPost("llm/renamed.en.md", { id: "llm/renamed" }),
      message: "llm/renamed: 対になる原文がありません",
    },
    {
      reason: "公開日が原文と違う",
      translation: createPost("llm/harness.en.md", {
        id: "llm/harness",
        date: new Date("2026-12-24T00:00:00+09:00"),
      }),
      message: "llm/harness: dateが原文と違います",
    },
    {
      reason: "IDに日本語が入っている",
      translation: createPost("llm/harness.en.md", { id: "llm/ハーネス" }),
      message:
        "llm/ハーネス: 記事IDに使えない文字があります。半角の英数字と「-」「_」「.」「/」だけのslugを書いてください",
    },
    {
      reason: "IDにURLで意味を持つ記号が入っている",
      translation: createPost("llm/harness.en.md", { id: "llm/what-is-c#" }),
      message:
        "llm/what-is-c#: 記事IDに使えない文字があります。半角の英数字と「-」「_」「.」「/」だけのslugを書いてください",
    },
  ])("$reason場合、記事のIDと理由を示してビルドを止める", ({ translation, message }) => {
    expect(() => assertTranslationsPublishable([translation], [original])).toThrow(message);
  });

  it("原文が下書きの場合、ビルドを止める", () => {
    const draftOriginal = createPost("llm/harness.md", { draft: true });
    const translation = createPost("llm/harness.en.md", { id: "llm/harness" });

    expect(() => assertTranslationsPublishable([translation], [draftOriginal])).toThrow(
      "llm/harness: 原文が下書きです",
    );
  });

  it("問題のある記事が複数ある場合、すべての理由を示す", () => {
    const translations = [
      createPost("llm/renamed.en.md", { id: "llm/renamed" }),
      createPost("llm/harness.en.md", {
        id: "llm/ハーネス",
        date: new Date("2026-12-24T00:00:00+09:00"),
      }),
    ];

    expect(() => assertTranslationsPublishable(translations, [original])).toThrow(
      /llm\/renamed: 対になる原文がありません[\s\S]*llm\/ハーネス: dateが原文と違います[\s\S]*llm\/ハーネス: 記事IDに使えない文字があります/,
    );
  });

  it("英語の原稿が下書きの場合、公開しないため検査しない", () => {
    const draftTranslation = createPost("llm/renamed.en.md", { id: "llm/書きかけ", draft: true });

    expect(() => assertTranslationsPublishable([draftTranslation], [original])).not.toThrow();
  });
});
