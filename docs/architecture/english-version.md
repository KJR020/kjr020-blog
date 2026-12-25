# 英語版

英語版で公開する範囲、URL、英語の原稿の書き方、日本語版との対応づけを定義する。この構成を選んだ理由は[英語版を`/en/`の下で公開する](adr/0008-publish-english-version-under-en.md)に記録する。

## 範囲

- 英語版に出す記事は英語に訳したものだけとする
- 日本語だけで用意しているものは英語版に出さない
  - `Design System`、`Cosense`、ホームの`Notes`、記事の読み上げが当てはまる
- `/search`、`/design-system`、`/api`には英語版を作らない

## URL

日本語版のURLには言語の接頭辞を付けず、英語版は`/en/`の下に置く。

| ページ | 日本語版 | 英語版 |
| --- | --- | --- |
| ホーム | `/` | `/en/` |
| 記事一覧 | `/posts/` | `/en/posts/` |
| 記事 | `/posts/{記事ID}/` | `/en/posts/{英語の記事ID}/` |
| タグ | `/tags/{タグ}/` | `/en/tags/{英語のタグ}/` |
| プライバシーポリシー | `/privacy/` | `/en/privacy/` |
| RSS | `/rss.xml` | `/en/rss.xml` |
| サイトのOGP | `/og-image.png` | `/en/og-image.png` |
| 記事のOGP | `/og/posts/{記事ID}.png` | `/en/og/posts/{英語の記事ID}.png` |

- 訳のない記事のURLを`/en/`の下で開いた読者には、英語の404ページを返す
  - CloudflareはURLに近い階層の`404.html`を返す。英語の404ページはビルドの最後に`en/404.html`へ移す
- 読者の言語を判定して転送しない

## 英語の原稿

英語の原稿は原文のファイル名に`.en`を付けて、原文と同じディレクトリに置く。原文のファイル名に日本語が入らない場合と、入る場合の配置とURLの例を示す。

```text
content/posts/
├── database/
│   ├── deadlock-dependency-graph.md             → /posts/database/deadlock-dependency-graph/
│   └── deadlock-dependency-graph.en.md          → /en/posts/database/deadlock-dependency-graph/
└── aws/
    ├── IAM_Identity_Centerについて調べた.md
    └── IAM_Identity_Centerについて調べた.en.md  → /en/posts/aws/what-is-iam-identity-center/
```

frontmatterには原文と同じ項目を使う。次の項目だけは扱いが異なる。

| 項目 | 英語の原稿での扱い |
| --- | --- |
| `title`、`tags` | 英語で書く |
| `description` | 英語で書く。省略できない |
| `date` | 原文と同じ値を書く |
| `slug` | 記事ID。原文のファイル名に日本語が入る場合だけ、ディレクトリ名を含めて書く |
| `readAloud` | 使わない |

原文と英語の原稿は、`.en`と拡張子を除いたファイルパスが同じものを対とみなす。原文のファイル名を変えるときは、英語の原稿のファイル名も同じように変える。

### 図、画面写真、引用

- 日本語の文字が入る図は、文字を英語にした図に替える
  - ファイル名に`.en`を付けて、元の図と同じディレクトリに置く
- 日本語版の画面を写した画面写真は、原文と同じ画像を使う
  - 日本語版の画面であることを、英語の原稿の本文に書く
- 日本語に翻訳された文献からの引用は、引用符を付けない要約にする
  - 英語に訳し戻した文を、原著の文として示さないため

### 公開の条件

公開する英語の記事が次のどれかに当てはまる場合、ビルドは失敗する。

- 対になる原文がない
- 原文が下書きである
- `date`が原文と異なる
- 記事IDに、半角の英数字と`-`、`_`、`.`、`/`以外の文字が含まれる

原文を直した後に英語の原稿が古くなっても、ビルドは検出しない。

## 言語の扱い

- ページの言語は、URLのパスの最初の階層が`en`かどうかで決める
- ページの見た目を決める部品は`src/components/pages/`に置き、日本語版と共有する
  - `src/pages/en/`には記事を取得して部品へ渡すファイルだけを置く
- 画面の文言は日本語と英語の両方を[辞書](../../src/i18n/messages.ts)に書く
  - 英語の型を日本語から作るため、訳が欠けると型検査が失敗する
  - 英語版に出さない部品の文言は、辞書に入れずに部品へ置く
- サイト内のリンクは`localizePath()`で表示中の言語のURLにする

英文の本文幅と行高は[デザイン仕様](../design/design-system.md#標準値)、英語の文言の書き方は[UIライティングガイドライン](../design/ui-writing-guidelines.md#英語の書き方)に定義する。

| 機能 | 英語版での動作 |
| --- | --- |
| 検索 | 英語の記事だけを表示する。Pagefindは`<html lang>`ごとに索引を分ける |
| RSS | 英語の記事だけを配信する |
| コメント | 日本語の記事とは別のスレッドを使う |

## 言語の切り替え

すべてのページのHeaderに、もう一方の言語へ移るリンクを出す。表示と並び順は[デザイン仕様](../design/design-system.md#header)に定義する。

- 同じ内容のページがもう一方の言語にもある場合は、そのページへ移る
  - ホーム、記事一覧、プライバシーポリシー、訳のある記事が当てはまる
- ない場合は、もう一方の言語のホームへ移る
  - タグ、404、訳のない記事、`/design-system`が当てはまる

## 検索エンジンへの案内

- 同じ内容のページが両方の言語にある場合、両方のページの`<head>`に`hreflang`のリンクを出す
  - 当てはまるページは[言語の切り替え](#言語の切り替え)と同じとする
- `x-default`には英語版を指定する
  - 日本語でも英語でもない言語の読者には、英語のほうが通じる見込みが高いため
- sitemapには両方の言語のページのURLを載せる

`pnpm build`の後処理は、ページの`lang`属性、`hreflang`のリンクが互いを指すこと、sitemapとRSSのURLに対応するページがあることを検査する。

## 関連ファイル

- [content.config.ts](../../src/content.config.ts) - 日本語と英語の記事のコレクション
- [locale.ts](../../src/i18n/locale.ts) - 言語の判定とURLの変換
- [Header.astro](../../src/components/Header.astro) - 言語を切り替えるリンク
- [postTranslations.ts](../../src/lib/postTranslations.ts) - 原文との対応づけと公開の条件
- [englishNotFoundPage.ts](../../src/integrations/englishNotFoundPage.ts) - 英語の404ページの移動
- [publicBuildOutput.ts](../../src/lib/publicBuildOutput.ts) - 公開成果物の検査
- [コメント機能](comment-architecture.md) - 記事とスレッドの対応

## 参考資料

- [Pagefind: Multilingual search](https://pagefind.app/docs/multilingual/) - 言語ごとの索引
- [Google: Tell Google about localized versions of your page](https://developers.google.com/search/docs/specialty/international/localized-versions) - `hreflang`の書き方
