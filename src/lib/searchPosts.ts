export interface PagefindData {
  url: string;
  meta: { title: string };
  /** 索引に登録した本文 */
  content: string;
  /** 一致した語を`<mark>`で囲んだ抜粋 */
  excerpt: string;
}

export interface Pagefind {
  search: (query: string) => Promise<{ results: { data: () => Promise<PagefindData> }[] }>;
}

const MAX_RESULTS = 8;
const MARKED_WORD = /<mark>(.*?)<\/mark>/g;

/** 記号と空白を除き、大文字と小文字、全角と半角の違いをなくす */
function normalize(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function includesTerm(query: string, { meta, content }: PagefindData): boolean {
  return normalize(meta.title + content).includes(normalize(query));
}

/** 抜粋で一致した語が、1文字だけか。題名やタグだけに一致した記事は、抜粋に印が付かない */
function matchesOnlySingleCharacters({ excerpt }: PagefindData): boolean {
  const words = [...excerpt.matchAll(MARKED_WORD)].map(([, word]) => normalize(word));
  return words.length > 0 && words.every((word) => word.length <= 1);
}

/**
 * 抜粋の端を整える。Pagefindは「24,000」や「2301.02111」を途中で切るため、数字と英字のまとまりを
 * 最後まで補い、本文が続いている側に「…」を付ける。
 */
function tidyExcerpt({ excerpt, content }: PagefindData): string {
  const plain = excerpt.replace(/<\/?mark>/g, "");
  const start = content.indexOf(plain);
  if (start < 0 || plain === "") return excerpt;

  const before = content.slice(0, start);
  const after = content.slice(start + plain.length);
  const head = /^[\w.,:]/.test(plain) ? (/\w[\w.,:]*$/.exec(before)?.[0] ?? "") : "";
  const tail = /\w$/.test(plain) ? (/^(?:[.,:]?\w)+/.exec(after)?.[0] ?? "") : "";
  const opening = before.slice(0, before.length - head.length).trim() ? "…" : "";
  const closing = after.slice(tail.length).trim() ? "…" : "";
  return `${opening}${head}${excerpt.trim()}${tail}${closing}`;
}

async function search(pagefind: Pagefind, query: string): Promise<PagefindData[]> {
  const { results } = await pagefind.search(query);
  const hits = await Promise.all(results.slice(0, MAX_RESULTS).map((result) => result.data()));
  return hits.map((hit) => ({ ...hit, excerpt: tidyExcerpt(hit) }));
}

/**
 * 記事を検索する。Pagefindの結果を、抜粋の端を整えたうえで、次の2点で補う。
 *
 * - 一致する語がないと、検索語の先頭と重なる語で探し直すため、「kubernetes」が「k」に一致した
 *   記事まで返る。検索語を含まず、1文字だけに一致した記事を除く
 * - 索引と検索語で語の区切りが違うと、記事にある語でも0件になる。「トポロジカルソート」は索引では
 *   2語に分かれる。検索語を後ろから短くして探し、もとの検索語を含む記事だけを返す
 */
export async function searchPosts(pagefind: Pagefind, query: string): Promise<PagefindData[]> {
  const term = query.trim();
  const hits = await search(pagefind, term);
  if (hits.length > 0) {
    return hits.filter((hit) => includesTerm(term, hit) || !matchesOnlySingleCharacters(hit));
  }

  for (let length = term.length - 1; length >= 2; length--) {
    const partialHits = await search(pagefind, term.slice(0, length));
    if (partialHits.length > 0) return partialHits.filter((hit) => includesTerm(term, hit));
  }
  return [];
}
