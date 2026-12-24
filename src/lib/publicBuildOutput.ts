import { designSystemPages, isDesignSystemPage } from "@/design-system/navigation";
import { localeOf } from "@/i18n/locale";

type FindPublicBuildOutputProblemsOptions = {
  /** 出力ディレクトリからの相対パス(POSIX形式) */
  files: readonly string[];
  readFile: (file: string) => string;
  /**
   * テスト用fixtureの出力を許可するか。
   *
   * fixtureを生成する`TEST_FIXTURES`とは別に、テストビルドのコマンドから明示的に渡す。
   * 同じ環境変数で生成と許可を切り替えると、本番へ混入したときに検査も素通りするため。
   */
  allowsTestFixtures: boolean;
  /**
   * 記事ページのコメント欄にGiscusの設定が埋め込まれていることを必須にするか。
   *
   * 設定はビルド時の`PUBLIC_GISCUS_*`から埋め込まれる。値を持たないローカルビルドや
   * E2Eのビルドでは検査せず、GitHub Actionsのビルドだけが`REQUIRE_COMMENTS`で有効にする。
   */
  requiresComments: boolean;
};

const HTML_COMMENT = /<!--[\s\S]*?-->/g;
const HTML_TAG = /<html\b[^>]*>/i;
const META_TAG = /<meta\b[^>]*>/gi;
const LINK_TAG = /<link\b[^>]*>/gi;
const ANCHOR_TAG = /<a\b[^>]*>/gi;
const ATTRIBUTE = /([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
const ASTRO_ISLAND_TAG = /<astro-island\b[^>]*>/gi;

/** Commentsが`@giscus/react`へ渡す設定のprops名 */
const GISCUS_PROPS = ["repo", "repoId", "category", "categoryId"] as const;

/** 絶対URLで書いたリンクがサイト内を指すかを見分けるオリジン。`astro.config.mjs`の`site`と揃える */
const SITE_ORIGIN = "https://kjr020.dev";

/** sitemapの`<loc>`とRSSの`<link>`だけを読む。記事本文に含まれるリンクは対象にしない。 */
const LISTED_URL = /<(loc|link)>([^<]+)<\/\1>/g;

const SITEMAP_FILE = /^sitemap-\d+\.xml$/;
const RSS_FILES = ["rss.xml", "en/rss.xml"] as const;
const ENGLISH_NOT_FOUND_FILE = "en/404.html";

/** HTMLコメントを取り除く。コメント内の要素はブラウザーやクローラーに対して効かないため。 */
function withoutComments(html: string) {
  return html.replace(HTML_COMMENT, "");
}

/** 開始タグの属性を、小文字の属性名から値への対応で返す。 */
function parseAttributes(tag: string): Map<string, string> {
  return new Map(
    Array.from(tag.matchAll(ATTRIBUTE), ([, name, ...values]) => [
      name.toLowerCase(),
      values.find((value) => value !== undefined) ?? "",
    ]),
  );
}

/** 文字参照を戻す。Astroが出力する属性値と、sitemapのURLに使われるものを対象にする。 */
function decodeCharacterReferences(value: string) {
  return value
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");
}

/** HTML内の`<meta name="robots">`が指定するdirectiveを、小文字の集合で返す。 */
function robotsDirectives(html: string): Set<string> {
  const directives = new Set<string>();

  for (const [tag] of withoutComments(html).matchAll(META_TAG)) {
    const attributes = parseAttributes(tag);
    if (attributes.get("name")?.toLowerCase() !== "robots") continue;

    for (const directive of attributes.get("content")?.split(",") ?? []) {
      directives.add(directive.trim().toLowerCase());
    }
  }

  return directives;
}

/** 別のURLへ転送するためだけに、Astroが出力したページかを返す。 */
function isRedirectPage(html: string) {
  return Array.from(withoutComments(html).matchAll(META_TAG), ([tag]) => parseAttributes(tag)).some(
    (attributes) => attributes.get("http-equiv")?.toLowerCase() === "refresh",
  );
}

/** サイト内のURLに対応する、出力ディレクトリからの相対パスを返す。 */
function outputFileOf(url: string) {
  const directory = decodeURIComponent(new URL(url).pathname).replace(/^\/|\/$/g, "");
  return directory ? `${directory}/index.html` : "index.html";
}

/** 同じ内容のほかの言語のページを示すリンクを、言語からURLへの対応で返す。 */
function alternateLinksOf(html: string): Map<string, string> {
  const links = new Map<string, string>();

  for (const [tag] of withoutComments(html).matchAll(LINK_TAG)) {
    const attributes = parseAttributes(tag);
    const hreflang = attributes.get("hreflang");
    if (hreflang) links.set(hreflang, decodeCharacterReferences(attributes.get("href") ?? ""));
  }

  return links;
}

/**
 * 言語ごとのページを結ぶリンクの問題を返す。
 *
 * 検索エンジンは、対になるページが互いを指すときだけリンクを使う。そのため、リンクを持つページと
 * リンク先のページが一致し、どのページにも同じリンクが並んでいることを確かめる。
 */
function findAlternateLinkProblems(pages: ReadonlyMap<string, string>): string[] {
  const linksByFile = new Map(
    Array.from(pages, ([file, html]) => [file, alternateLinksOf(html)] as const),
  );
  const serialize = (links: Map<string, string> | undefined) =>
    JSON.stringify(Array.from(links ?? []).sort());

  return Array.from(linksByFile).flatMap(([file, links]) => {
    if (links.size === 0) return [];
    const linkedFiles = new Set(Array.from(links.values(), outputFileOf));

    return [
      ...(linkedFiles.has(file) ? [] : [`${file}: hreflangに自分自身へのリンクがありません`]),
      ...Array.from(linkedFiles).flatMap((linkedFile) => {
        if (!linksByFile.has(linkedFile)) {
          return [`${file}: hreflangのリンク先が出力されていません(${linkedFile})`];
        }
        if (serialize(linksByFile.get(linkedFile)) !== serialize(links)) {
          return [`${file}: hreflangのリンク先に同じリンクがありません(${linkedFile})`];
        }
        return [];
      }),
    ];
  });
}

/**
 * 出力したページを指すのに、パスの末尾に`/`がないリンクの問題を返す。
 *
 * Static Assetsは`/posts`へのリクエストを`/posts/`へ転送するため、リンクを開くたびに往復が増える。
 * Headerのリンクのように多くのページに並ぶものがあるため、ページごとではなくリンクごとにまとめる。
 */
function findRedirectedLinkProblems(pages: ReadonlyMap<string, string>): string[] {
  const filesByHref = new Map<string, string[]>();

  for (const [file, html] of pages) {
    const hrefs = new Set(
      Array.from(withoutComments(html).matchAll(ANCHOR_TAG), ([tag]) =>
        decodeCharacterReferences(parseAttributes(tag).get("href") ?? ""),
      ),
    );
    for (const href of hrefs) {
      const url = URL.parse(href, `${SITE_ORIGIN}/${file}`);
      if (url?.origin !== SITE_ORIGIN || url.pathname.endsWith("/")) continue;
      if (!pages.has(outputFileOf(url.href))) continue;
      filesByHref.set(href, [...(filesByHref.get(href) ?? []), file]);
    }
  }

  return Array.from(filesByHref, ([href, [firstFile, ...otherFiles]]) => {
    const source = otherFiles.length > 0 ? `${firstFile}ほか${otherFiles.length}ページ` : firstFile;
    return `${href}: パスの末尾に/がないため、リンクを開くたびに転送を挟みます(${source})`;
  });
}

function preventsIndexAndFollow(html: string) {
  const directives = robotsDirectives(html);
  return directives.has("none") || (directives.has("noindex") && directives.has("nofollow"));
}

function hasPagefindBody(html: string) {
  return withoutComments(html).includes("data-pagefind-body");
}

/**
 * HTML内のコメント欄ごとに、値が空のGiscusの設定名を返す。
 *
 * Astroはislandのpropsを`[型, 値]`の形でシリアライズし、undefinedの値は`[0]`になる。
 */
function emptyGiscusPropsOfComments(html: string): string[][] {
  return Array.from(withoutComments(html).matchAll(ASTRO_ISLAND_TAG), ([tag]) =>
    parseAttributes(tag),
  )
    .filter((attributes) => attributes.get("component-export") === "Comments")
    .map((attributes) => {
      const props: Record<string, unknown> = JSON.parse(
        decodeCharacterReferences(attributes.get("props") ?? "{}"),
      );
      return GISCUS_PROPS.filter((name) => {
        const prop = props[name];
        return !(Array.isArray(prop) && typeof prop[1] === "string" && prop[1] !== "");
      });
    });
}

/**
 * ビルドの成果物が公開の条件を満たしているかを検査し、問題の説明を返す。
 *
 * - デザインシステムのカタログが出力され、`noindex,nofollow`を指定している
 * - カタログがPagefindの索引に入らない
 * - fixtureを許可したテストビルド以外では、テスト用fixtureを出力していない
 * - sitemapとRSSが出力され、カタログのURLと、出力していないページのURLを含んでいない
 * - `en/`の下のページは英語、それ以外は日本語として出力され、英語の404ページがある
 * - 言語ごとのページを結ぶ`hreflang`のリンクが、互いを指している
 * - サイト内のページへのリンクが、パスの末尾に`/`を付けている
 * - 設定を必須にしたビルドでは、コメント欄にGiscusの設定が埋め込まれている
 */
export function findPublicBuildOutputProblems({
  files,
  readFile,
  allowsTestFixtures,
  requiresComments,
}: FindPublicBuildOutputProblemsOptions): string[] {
  const problems: string[] = [];
  const outputFiles = new Set(files);

  for (const { href } of designSystemPages) {
    const file = `${href.slice(1)}index.html`;
    if (!outputFiles.has(file)) {
      problems.push(`${file}: デザインシステムのページが出力されていません`);
      continue;
    }

    const html = readFile(file);
    if (!preventsIndexAndFollow(html)) {
      problems.push(`${file}: noindex,nofollowが指定されていません`);
    }
    if (hasPagefindBody(html)) {
      problems.push(`${file}: data-pagefind-bodyが指定されています`);
    }
  }

  const pages = new Map(
    files.filter((file) => file.endsWith(".html")).map((file) => [file, readFile(file)]),
  );

  for (const [file, html] of pages) {
    const expectedLocale = localeOf(`/${file}`);
    const htmlTag = withoutComments(html).match(HTML_TAG)?.[0] ?? "";
    if (!isRedirectPage(html) && parseAttributes(htmlTag).get("lang") !== expectedLocale) {
      problems.push(`${file}: langが${expectedLocale}ではありません`);
    }
  }
  if (!outputFiles.has(ENGLISH_NOT_FOUND_FILE)) {
    problems.push(`${ENGLISH_NOT_FOUND_FILE}: 英語の404ページが出力されていません`);
  }
  problems.push(...findAlternateLinkProblems(pages), ...findRedirectedLinkProblems(pages));

  // Pagefindは、data-pagefind-bodyを持つページが1つもないと、すべてのページを索引する
  if (!Array.from(pages.values()).some(hasPagefindBody)) {
    problems.push("data-pagefind-bodyを持つページがないため、Pagefindがカタログも索引します");
  }

  if (requiresComments) {
    let hasComments = false;
    for (const [file, html] of pages) {
      for (const emptyProps of emptyGiscusPropsOfComments(html)) {
        hasComments = true;
        if (emptyProps.length > 0) {
          problems.push(`${file}: Giscusの設定が空です(${emptyProps.join(", ")})`);
        }
      }
    }
    if (!hasComments) {
      problems.push("コメント欄を持つページがありません");
    }
  }

  if (!allowsTestFixtures) {
    for (const file of files) {
      if (file.split("/").includes("__test")) {
        problems.push(`${file}: テスト用fixtureが出力されています`);
      }
    }
  }

  const sitemapFiles = files.filter((file) => SITEMAP_FILE.test(file));
  if (sitemapFiles.length === 0) {
    problems.push("sitemap-*.xml: sitemapが出力されていません");
  }
  const rssFiles = RSS_FILES.filter((file) => outputFiles.has(file));
  for (const file of RSS_FILES) {
    if (!outputFiles.has(file)) problems.push(`${file}: RSSが出力されていません`);
  }

  for (const file of [...sitemapFiles, ...rssFiles]) {
    const listedUrls = Array.from(readFile(file).matchAll(LISTED_URL), (match) =>
      decodeCharacterReferences(match[2].trim()),
    );
    if (listedUrls.some(isDesignSystemPage)) {
      problems.push(`${file}: デザインシステムのURLが含まれています`);
    }
    for (const url of listedUrls) {
      if (!outputFiles.has(outputFileOf(url))) {
        problems.push(`${file}: 出力されていないページのURLが含まれています(${url})`);
      }
    }
  }

  return problems;
}
