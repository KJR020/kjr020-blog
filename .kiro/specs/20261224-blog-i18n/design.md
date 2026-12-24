# ブログのi18n対応

日本語のブログに英語版を加えるための、URL、記事の置き方、画面の文言、公開の手順を定める。

## 概要

- 日本語ページのURLは変えない。英語版は`/en/`の下にまとめる
- 英語版に出すのは英語に訳した記事だけとする
- 英語の原稿は日本語の原文の隣に`*.en.md`として置く
- 画面の文言は型付きの辞書で持つ。翻訳ライブラリとAstroの`i18n`設定は使わない
- 英語版を公開した後に、日本語版と英語版を行き来するリンクを出す

追加する言語は英語だけを前提にした。次のものは対象に含めない。

- 読者の言語に応じた自動転送
- CIでの自動翻訳
  - 訳文はAIに下書きさせる場合も`*.en.md`としてコミットし、Pull Requestで確認する
- 原文を直した後に、英語の原稿が古くなったことを知らせる仕組み
  - 直近の14本のうち、公開後に本文を直した記事は2本だけのため
- 英語の読み上げ音声
- デザインシステムの確認用カタログの英語版

## 決めたこと

2026-12-24に次の4つを決めた。2から4は[デザイン仕様の変更管理](../../../docs/design/design-system.md#変更管理)で承認が必要な変更に当たり、同じ日に承認を得た。

### 1. 英語で出す記事

- 決定: 選んだ記事だけ
  - 1本から公開でき、訳す記事を選べるため
- 採用しなかった案: 公開中の48本すべて
  - 構成は選んだ案と変わらず、翻訳と確認の量だけが増える
- 採用しなかった案: 画面の文言だけを英語にし、記事は日本語のまま出す
  - 同じ日本語の本文が2つのURLに載る。Googleの文書は、本文を訳さず共通の文言だけを訳したページが検索結果に重なると、読者の体験が悪くなると説明している

### 2. 言語を切り替えるリンクの置き場所

- 決定: Header。日本語ページに`EN`、英語ページに`日本語`と表示する
  - どのページでも同じ場所にあり、ホームから入った読者も見つけられるため
  - 48rem未満ではメニューの中に置く。320pxの幅でHeaderに直接置くと、ブログ名が2行に折り返す
  - `EN`なら、60rem未満でリンクの左右の余白を詰めれば、48remの幅でも今の項目と1行に並ぶ。`English`では、スクロールバーが幅を取るLinuxで残りが約2pxになり、わずかな文字の幅の違いで折り返す
- 採用しなかった案: 訳のある記事では公開日の横、それ以外のページではFooter
  - Headerの幅を使わず、スマートフォンでも記事の先頭に見える。ホームでは一番下まで進まないと見つからない

### 3. 英語版のナビゲーション

- 決定: `Home`、`Posts`、`Search`と、切り替えのリンクだけにする
  - `Design System`と`Cosense`は移動先が日本語だけのため外す
  - 同じ理由で、ホームの`Notes`とFooterの`Cosense`も英語版には出さない
- 採用しなかった案: 日本語版と同じ項目を残す
  - 英語の読者が日本語のページへ移動することになる

### 4. 英文の本文幅と行高

- 決定: 本文幅の上限を34ic、行高を48rem以上で1.75、48rem未満で1.70にする
  - 日本語の標準値(43ic、行高2.00)のままでは1行が平均94文字になる。34icでは平均72文字になる
  - 図とリンクカードも本文の幅に揃うため、最大幅が731pxから578pxになる
- 採用しなかった案: 日本語と同じ値を使う
  - 仕様は増えないが、英文では1行が長く、行間も広く見える

## URL

| ページ | 日本語版(変更なし) | 英語版 |
| --- | --- | --- |
| ホーム | `/` | `/en/` |
| 記事一覧 | `/posts` | `/en/posts` |
| 記事 | `/posts/{記事ID}` | `/en/posts/{英語の記事ID}` |
| タグ | `/tags/{タグ}` | `/en/tags/{英語のタグ}` |
| プライバシーポリシー | `/privacy` | `/en/privacy` |
| RSS | `/rss.xml` | `/en/rss.xml` |
| サイトのOGP | `/og-image.png` | `/en/og-image.png` |
| 記事のOGP | `/og/posts/{記事ID}.png` | `/en/og/posts/{英語の記事ID}.png` |

- 日本語ページを`/ja/`へ移さない
  - 公開済みのリンクと検索結果を保つため
- 訳のない記事は`/en/`の下にURLを作らず、英語の404ページを返す
- `/search`、`/design-system`、`/api`には英語版を作らない
- 読者の言語を判定して転送しない
  - Googleが言語による自動転送を避けるよう勧めているため
  - 静的ページの配信でWorkerを起動しない、今の構成を保つため

## 記事

### 原稿の置き方

```text
content/posts/
├── llm/
│   ├── harness-engineering.md                   → /posts/llm/harness-engineering
│   └── harness-engineering.en.md                → /en/posts/llm/harness-engineering
└── aws/
    ├── IAM_Identity_Centerについて調べた.md
    └── IAM_Identity_Centerについて調べた.en.md  → /en/posts/aws/what-is-iam-identity-center
```

- 英語の原稿は原文のファイル名に`.en`を付けて同じディレクトリに置く
  - 原文と並べて確認でき、画像を同じ相対パスで参照できるため
- 英語の記事IDは原文のファイル名から作る
- 原文のファイル名に日本語が入る記事では、英語の記事IDをfrontmatterの`slug`に書く
  - 公開中の48本のうち25本が当てはまる

frontmatterは原文と同じ項目を使い、次の点だけ扱いを変える。

| 項目 | 英語の原稿での扱い |
| --- | --- |
| `title`、`tags` | 英語で書く。タグの日英の対応表は持たない |
| `description` | 英語で書き、必須にする。省略時の抜粋は「。」を文の切れ目として探すため、英文では単語の途中で切れる |
| `date` | 原文と同じ値を書く。情報がいつのものかを読者が判断できるようにする |
| `slug` | 原文のファイル名に日本語が入る場合だけ書く |
| `readAloud` | 使わない。音声が日本語用のため |

### 公開の条件

英語の記事は原文が公開されているときだけ公開できる。公開する英語の記事が次のどれかに当てはまる場合は、ビルドを止める。

- 対になる原文がない、または原文が下書きである
- `date`が原文と違う
- 英語の記事IDに、半角の英数字と`-`、`_`、`.`、`/`以外の文字が含まれる

### 読み込み方

英語の原稿は日本語とは別のコレクション`postsEn`で読む。今ある`getCollection("posts")`の呼び出し7か所に、英語の記事が混ざらないようにするため。

```ts
const posts = defineCollection({
  loader: glob({ pattern: ["**/*.md", "!**/*.en.md"], base: "./content/posts" }),
  schema: postSchema,
});

const postsEn = defineCollection({
  loader: glob({
    pattern: "**/*.en.md",
    base: "./content/posts",
    // 標準のID生成では、harness-engineering.en.mdが「harness-engineeringen」になる
    generateId: ({ entry, data }) =>
      typeof data.slug === "string" ? data.slug : entry.replace(/\.en\.md$/, "").toLowerCase(),
  }),
  schema: postSchema
    .omit({ readAloud: true })
    .extend({ description: z.string(), slug: z.string().optional() }),
});
```

原文と英語の原稿の対応は、`filePath`から`.en`と拡張子を除いた部分が同じかどうかで決める。公開の条件、切り替えのリンク、`hreflang`はこの対応を共通で使う。

## 画面の文言

### 言語の決め方

言語はURLのパスの最初の階層が`en`かどうかだけで決める。`src/i18n/locale.ts`に次の関数を置く。

- `localeOf(pathname)`はURLのパスから言語を返す
- `localizePath(path, locale)`は日本語版のパスを指定した言語のパスに変える。サイト内のリンクはこの関数を通す
- `documentLocale()`はブラウザで表示しているページの`<html lang>`から言語を返す
- `manuscriptLocaleOf(filePath)`は原稿のファイル名から言語を返す

| 使う場所 | 言語の受け取り方 |
| --- | --- |
| Astroのページと部品 | `localeOf(Astro.url.pathname)` |
| Reactの部品 | 必須のprops`locale` |
| 記事を加工するスクリプト(`articleCode.ts`、`footnotes.ts`) | `documentLocale()` |
| Markdownの変換(画像の拡大ラベル、脚注の見出し) | `manuscriptLocaleOf(filePath)`。原稿のファイル名が`.en.md`で終わるかで決める |

### 辞書

- 文言は日本語と英語で同じ形のオブジェクトにして`src/i18n/messages.ts`に置く
- 英語の型を日本語から作り、訳が1つでも欠けたら型検査で失敗させる
  - 欠けた訳を日本語で補う仕組みは持たない。英語ページに日本語が混ざっても気づけなくなるため
- 画像の代替テキストのように値が入る文言は、値を受け取る関数にする
- プライバシーポリシーは辞書に入れず、言語ごとに本文を分ける
  - 文ごとに分けると、1つの文章として読み直せなくなるため
- 英語版に出さないものの文言は辞書に入れず、それぞれの部品に置く
  - 読み上げ、ホームの`Notes`、デザインシステムのカタログが当てはまる

移す文言は20ファイルの約50か所で、複数形で形が変わるものはない。

### 日付

英語版では`Sep 24, 2026`、年ごとの一覧では`Sep 24`と書く。`September 24`は幅が85pxで、一覧の日付の列(72px)に収まらない。タイムゾーンは今と同じ`Asia/Tokyo`に固定する。

## ページの組み立て

`src/pages/en/`には、記事を取得して部品へ渡すだけの薄いファイルを置く。見た目は`src/components/pages/`の部品を日本語版と共有する。本番ページとテスト用のfixtureページが、今も同じ形で部品を共有している。

- ホームと記事一覧は既存の`HomePage`と`PostsPage`を使う
- 記事、タグ、404は今のページから`PostPage`、`TagPage`、`NotFoundPage`を切り出して使う
- 英語版のホームで`Notes`を外しても、記事の列の幅は変えない
- 共有する部品の見た目が、CSSの読み込み順で変わらないようにする
  - Astroは、部品を読み込むファイルの`import`の並びからCSSの順序を決める。同じ部品でも、日本語版と英語版のページで順序が変わりうる
  - 別のCSSの規則を上書きするときは、詳細度を上げる

切り替えのリンクの移動先は対になるページとする。対になるページがない場合(タグ、404、訳のない記事)は、相手の言語のホームとする。

## 検索エンジンへの案内

- 同じ内容のページが両方の言語にある場合は、両方の`<head>`に`hreflang`のリンクを出す
  - 対象はホーム、記事一覧、プライバシーポリシー、訳のある記事とする
  - 自分自身へのリンクも含め、canonicalと同じ完全なURLで書く
- `x-default`には英語版を指定する
  - ブラウザの言語が日本語でも英語でもない読者には、英語のほうが通じる見込みが高いため
- `hreflang`をsitemapには書かない
  - `@astrojs/sitemap`の`i18n`は、言語によって記事IDが違うページを対にできないため
- sitemapは今の1つに英語版のURLも載せる。英語の404ページは載せない
- `og:locale`と、JSON-LDの記事の`inLanguage`は、ページの言語に合わせる
- JSON-LDの`WebSite`は全ページで同じ内容にし、`inLanguage`に両方の言語を書く
  - 日本語版と英語版を合わせて1つのサイトとして表すため

## 既存の機能への影響

| 機能 | 英語版での動き | 必要な変更 |
| --- | --- | --- |
| 検索 | 英語の記事だけが結果に出る。Pagefindが`<html lang>`ごとに索引を分けるため | 文言だけ |
| コメント | 言語ごとに別のスレッドになる | Giscusの`lang`と`strict` |
| RSS | 英語の記事だけを配る | 記事の取得元、`<language>`、`<head>`からRSSへのリンク |
| OGP | 英語の題名を今と同じ規則で組む | 日付の書式と、サイト用の説明文 |
| 脚注 | 見出しと目次に`Footnotes`と出す | Markdownの変換 |
| 404 | `/en/`の下の存在しないURLに英語の404ページを返す | ビルド後のファイルの移動 |
| 操作できる図 | `full-duplex-voice-models`だけが使い、日本語の文言を約50か所持つ | この記事を訳すときに対応する |

### コメントのスレッドを取り違えないようにする

Giscusは`strict="0"`のとき、ページのパスでDiscussionのタイトルをあいまい検索し、見つかった1件をタイトルが一致するか確かめずに使う。英語の記事のパス`en/posts/…`は日本語の記事のパス`posts/…`を含む。片方の記事にだけスレッドがあると、もう片方の記事にそのスレッドが表示されるおそれがある。

- `strict="1"`を指定し、パスから作ったハッシュで探す
- 既存のスレッドを引き継ぐ作業はしない
  - 公開中の記事に付いたスレッドはない。残っている1件は下書きの記事のもので、ローカルでの確認中に作られた

### 英語の404ページを返す

CloudflareはURLに近い階層から順に`404.html`を探す。一方、Astroは`src/pages/en/404.astro`を`en/404/index.html`に出力する。ビルドの最後に、このファイルを`en/404.html`へ移す。

## 公開前の検査とテスト

`pnpm build`の後処理([publicBuildOutput.ts](../../../src/lib/publicBuildOutput.ts))に次の検査を加える。

- `en/`の下のHTMLは`lang="en"`、それ以外は`lang="ja"`である
- `hreflang`のリンクが自分自身を含み、両方のページに同じリンクが並び、リンク先のページが出力されている
- `en/404.html`と`en/rss.xml`がある
- sitemapとRSSに、出力していないページのURLがない
  - ビルドの最後に移動する英語の404ページのURLが、sitemapに残っていないこともこの検査で分かる

テストには種別ごとに次を加える。

- Unit: 言語の判定、パスの変換、日付の書式、原文と英語の原稿の対応づけ
- E2EとVRT: 英語版のホーム、記事一覧、404のfixtureページ(`/en/__test/*`)と、英語のfixture記事
- デプロイ後の疎通確認: `/en/`が200、`/en/`の下の存在しないURLが404を返し、404のページが英語である

## 進め方

`main`へマージすると本番に反映されるため、どの段階で止めても公開できる順に並べる。Pull Requestは段階ごとに分ける。

1. 下地を作る。日本語ページの見た目は変えない
   - 文言を日本語と英語の辞書へ移し、部品が言語を受け取れるようにする
   - 記事、タグ、404のページから、共有する部品を切り出す
   - Giscusを`strict="1"`にする
2. 英語版を公開する
   - `/en/`のページ一式、`hreflang`、英文の組版、検査を加える
   - 最初の記事として`database/deadlock-dependency-graph`を公開する。図、コード、脚注があり、英語版の表示を一通り確かめられる
3. 切り替えのリンクを出す
   - 記事が1本だけの間は英語版のホームに1件しか並ばない。記事が何本か揃うまで待ってもよい

段階1では、日本語版のVRTの画像を更新せずにテストが通ることを条件にする。

検索の日本語の文言のうち3つは、[UIライティングガイドライン](../../../docs/design/ui-writing-guidelines.md)に合っていなかった。段階2で文言をガイドラインに合わせ、英語も同じ考え方で揃える(2026-12-24に決定)。

| 場所 | 段階1までの文言 | 段階2からの文言 | 英語 |
| --- | --- | --- | --- |
| 入力欄 | `記事を検索...` | `キーワードを入力` | `Type a keyword` |
| 検索中 | `検索中...` | `検索しています…` | `Searching…` |
| 読み込みの失敗 | `検索インデックスを読み込めませんでした` | `検索できません` | `Search isn't available` |

仕様文書は対応する実装と同じPull Requestで直す。

- 段階1: [コメント機能](../../../docs/architecture/comment-architecture.md)、[アーキテクチャ概要](../../../docs/architecture/overview.md)
- 段階2: [デザイン仕様](../../../docs/design/design-system.md)の本文幅とOGP、[UIライティングガイドライン](../../../docs/design/ui-writing-guidelines.md)への英語の書き方の追加、原稿の書き方をまとめた[英語版](../../../docs/architecture/english-version.md)、`/en/`に置く判断の[ADR 0008](../../../docs/architecture/adr/0008-publish-english-version-under-en.md)
- 段階3: [デザイン仕様](../../../docs/design/design-system.md)のHeader、[UIライティングガイドライン](../../../docs/design/ui-writing-guidelines.md)の部品ごとの文法、[英語版](../../../docs/architecture/english-version.md)の言語の切り替え

## 採用しなかった案

- Astroの`i18n`設定を使う
  - 言語を返す`Astro.currentLocale`は、URLのどの階層でも言語名と同じ文字列があれば、それを言語とみなす。試作では`/en/tags/ja`が日本語と判定された
  - URLを作る`getRelativeLocaleUrl`は`/en/rss.xml`を`/en/rss.xml/`にする
  - 訳のないページを補う`fallback`は使わないため、設定する利点が残らない。ディレクトリの形は公式の案内と同じなので、後から設定を足せる
- 日本語ページも`/ja/`の下へ移す
  - 公開中のすべてのURLに転送が必要になる一方、得られるのはURLの形が揃うことだけのため
- 言語ごとにドメインを分ける
  - デプロイ、検索、アクセス解析が2つになるため
- 1つのコレクションに入れ、`lang`の値で絞り込む
  - 絞り込みを1か所でも忘れると、日本語の一覧やRSSに英語の記事が混ざるため
- 英語の原稿を別のディレクトリに置く
  - 原文と画像から離れ、画像の相対パスも書き直すことになるため
- i18nextなどの翻訳ライブラリを使う
  - 文言が約50か所で複数形の変化もなく、型付きのオブジェクトで足りるため

## 確かめたこと

このリポジトリには含めない使い捨ての試作に、英語の原稿2本と`/en/`のページを加えて確かめた。

| 対象 | 方法 | 結果 |
| --- | --- | --- |
| 日本語版への影響 | 試作の前後でビルドを比べた | 119ページがすべて残った。増えたのは、英語版のページと、言語の判定を試すためのタグのページだけだった |
| `lang`属性 | 出力した全HTMLを調べた | `en/`の下は`en`、それ以外は`ja`だった |
| 404 | ローカルで再現したCloudflareの配信にアクセスした | `/en/`の下では英語、それ以外では日本語の404ページが返った |
| 検索 | ブラウザで「harness」を検索した | `/`では日本語の記事だけ、`/en/`では英語の記事だけが出た |
| 脚注 | 英語と日本語の記事の出力を比べた | 英語の記事は見出しと目次が`Footnotes`になり、日本語の8本は「脚注」のままだった |
| 画像と`slug` | 日本語のファイル名を持つ原文に英語の原稿を足した | 相対パスの画像が表示され、URLは`slug`の値になった |
| Header | `EN`を足して幅ごとに測った | 768px以上で折り返さなかった。スクロールバーが幅を取る環境は段階3で確かめた。768pxでブログ名が2行になったため、文字の幅が広いLinuxでも収まるまでリンクの余白を詰めた |
| 英文の行の長さ | 同じ段落を1280pxの幅で測った | 43icで平均94文字、34icで平均72文字だった |
| 辞書 | 英語の訳を1つ消して型検査した | 型検査が失敗した |

次の点はまだ確かめていない。

- 本番のCloudflareで英語の404ページが返るか
- Giscusが実際にスレッドを取り違えるか。公開されているソースコードから、起こりうると判断した
- 英語ページのスクリーンリーダーでの読み上げ

## 関連ファイル

- [content.config.ts](../../../src/content.config.ts) - 記事のコレクションとスキーマ
- [BaseLayout.astro](../../../src/layouts/BaseLayout.astro) - `<html lang>`とスキップリンク
- [BaseHead.astro](../../../src/layouts/BaseHead.astro) - canonical、OGP、RSSへのリンク
- [Header.astro](../../../src/components/Header.astro) - ナビゲーション
- [Comments.tsx](../../../src/components/Comments.tsx) - Giscusの設定
- [wrangler.toml](../../../wrangler.toml) - 静的ページと404の配信設定

## 参考資料

- [Astro: Internationalization (i18n) Routing](https://docs.astro.build/en/guides/internationalization/) - `i18n`設定の仕様
- [Astro: Add i18n features](https://docs.astro.build/en/recipes/i18n/) - 設定を使わない構成の例
- [Pagefind: Multilingual search](https://pagefind.app/docs/multilingual/) - 言語ごとの索引
- [Google: Tell Google about localized versions of your page](https://developers.google.com/search/docs/specialty/international/localized-versions) - `hreflang`の書き方
- [Google: Managing multi-regional and multilingual sites](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites) - URLの分け方と自動転送
- [Giscus: Advanced usage](https://github.com/giscus/giscus/blob/main/ADVANCED-USAGE.md) - `strict`とハッシュ
