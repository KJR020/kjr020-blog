import { isPublishedPost } from "./posts";

type Manuscript = {
  id: string;
  filePath?: string;
  data: {
    date: Date;
    draft?: boolean;
  };
};

const URL_SAFE_ID = /^[a-z0-9/_.-]+$/i;

/** 原文(`*.md`)と英語の原稿(`*.en.md`)で同じになる、拡張子を除いたファイルパスを返す。 */
function manuscriptPathOf({ filePath }: Pick<Manuscript, "filePath">): string | undefined {
  return filePath?.replace(/(\.en)?\.md$/, "");
}

/** もう一方の言語の記事から、対になる記事を返す。IDは言語によって違うため、ファイルの場所で決める。 */
export function findCounterpartPost<TPost extends Pick<Manuscript, "filePath">>(
  post: Pick<Manuscript, "filePath">,
  candidates: readonly TPost[],
): TPost | undefined {
  const manuscriptPath = manuscriptPathOf(post);
  if (manuscriptPath === undefined) return undefined;
  return candidates.find((candidate) => manuscriptPathOf(candidate) === manuscriptPath);
}

function findPublishingProblems(
  translation: Manuscript,
  originals: readonly Manuscript[],
): string[] {
  const problems: string[] = [];
  const original = findCounterpartPost(translation, originals);

  if (!original) {
    problems.push("対になる原文がありません");
  } else {
    if (!isPublishedPost(original)) problems.push("原文が下書きです");
    if (original.data.date.getTime() !== translation.data.date.getTime()) {
      problems.push("dateが原文と違います");
    }
  }
  if (!URL_SAFE_ID.test(translation.id)) {
    problems.push(
      "記事IDに使えない文字があります。半角の英数字と「-」「_」「.」「/」だけのslugを書いてください",
    );
  }

  return problems;
}

/** 公開する英語の記事に、原文と食い違うものやURLに使えないIDがあれば、ビルドを止める。 */
export function assertTranslationsPublishable(
  translations: readonly Manuscript[],
  originals: readonly Manuscript[],
): void {
  const problems = translations
    .filter(isPublishedPost)
    .flatMap((translation) =>
      findPublishingProblems(translation, originals).map(
        (problem) => `- ${translation.id}: ${problem}`,
      ),
    );

  if (problems.length > 0) {
    throw new Error(`公開できない英語の記事があります\n${problems.join("\n")}`);
  }
}
