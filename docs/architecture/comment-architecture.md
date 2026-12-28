# コメント機能

記事ページに埋め込むGiscusの構成、設定、表示条件を定義する。採用時の判断は[コメント基盤へのGiscus採用](adr/0001-adopt-giscus.md)に記録する。

## 構成

記事ページはReactコンポーネントの`Comments`を描画する。見出しと表示領域はビルド時にHTMLへ出力し、コメント欄はブラウザで`@giscus/react`を通じて表示する。GiscusはコメントをGitHub Discussionsに保存する。ブログ側にはコメント保存用のAPIやデータベースを持たない。

```mermaid
flowchart LR
    Article[記事ページ] --> Comments[Commentsコンポーネント]
    Comments --> Giscus[Giscus]
    Giscus --> Discussions[GitHub Discussions]
```

## 設定と表示条件

- 記事ページで`PUBLIC_GISCUS_*`の環境変数を読み取り、`Comments`へ渡す
  - 接続先リポジトリとカテゴリの名前・IDを指定する。設定項目は[環境変数のサンプル](../../.env.example)を参照する
- リポジトリ名、リポジトリID、カテゴリ名、カテゴリIDのいずれかが未設定の場合、コメント欄を表示しない
  - ブラウザのコンソールに設定不足の警告を出力する
- GitHub Actionsのビルドでは、`pnpm build`の後処理でコメント欄に設定が埋め込まれていることを検査する
  - 設定が欠けてもビルドは成功し、本番でコメント欄が表示されないことに気づきにくいため
  - `REQUIRE_COMMENTS=true`で検査を有効にする。設定を持たないローカルビルドとE2Eのビルドでは検査しない
- 記事ページの`client:load`指定で、見出しと表示領域をビルド時に出力する
- コメントが1件もないときのGiscusの高さを、表示領域にあらかじめ空けておく
  - コメント欄を読み込んだときに、後ろのFooterを動かさないため
- JavaScriptが動作しない環境では、見出しと表示領域を表示しない
- Giscusの読み込みには遅延読み込みを指定する

## 記事との対応、言語、テーマ

- 記事URLの`pathname`から先頭の`/`を除いた文字列を照合語として、Discussionを対応づける
  - `/posts/llm/harness-engineering/`の照合語は`posts/llm/harness-engineering/`になる
- `strict="1"`を指定し、照合語のハッシュ値が一致するDiscussionだけを表示する
  - `strict="0"`では、タイトルのあいまい検索で最初に見つかったDiscussionを使う。パスの一部が同じ別の記事のDiscussionを表示するおそれがあるため
  - ハッシュ値は、GiscusがDiscussionを作るときに本文へ書き込む
- コメント欄の見出しとGiscusの画面を、ページの言語に合わせる
- サイトのライトモード・ダークモードにコメント欄のテーマを合わせる
  - `MutationObserver`で`html`要素の`class`属性を監視し、`dark`クラスの有無からテーマを切り替える

## 見た目

Giscusは別のサイトのiframeの中で表示されるため、ページのCSSは届かない。GiscusのテーマにCSSのURLを指定し、サイトの色、書体、罫線を適用する。

- ビルドの最後に、配色ごとのCSSを`/comments/light.css`と`/comments/dark.css`へ出力する
  - `globals.css`のトークンと、ページと同じ書体のCSSを取り込む。サイトの色や書体を変えると、コメント欄にも反映される
- `_headers`で、`https://giscus.app`からのCSSと書体の読み込みを許可する
  - 許可がないと、ブラウザは別のサイトのCSSと書体を使わない
- ローカルの画面でも、公開中のサイトのCSSを読み込む
  - Giscusのiframeからは、ローカルのサーバーにあるCSSを読み込めないため
  - コメント欄のCSSの変更は、公開するまでローカルの画面に反映されない
- Giscusの要素のクラス名を指定して見た目を変える
  - Giscusがクラス名を変えると、その部分だけGiscusの基本の見た目に戻る

見た目の決まりは[コンポーネント仕様](../design/components.md#comments)に定める。

Giscusへ渡す設定値は[コメントコンポーネント](../../src/components/Comments.tsx)、依存パッケージのバージョンは[パッケージ定義](../../package.json)を参照する。

## 制約

- コメントの投稿にはGitHubアカウントが必要
- コメントの閲覧・投稿はGiscusとGitHub Discussionsの稼働状況に依存する
- 記事のパスを変更する場合、既存のDiscussionの本文に、変更後の照合語のハッシュ値を書き足す必要がある
  - ハッシュ値が一致しないと、既存のDiscussionを表示しないため
  - 末尾のスラッシュの有無でもハッシュ値は変わる
- 不適切なコメントは運営者がGitHub Discussions上で管理する

## 関連ファイル

- [記事ページ](../../src/components/pages/PostPage.astro) - 環境変数の読み取りとコメント欄の配置
- [コメントコンポーネント](../../src/components/Comments.tsx) - 表示条件、Giscusへの設定、言語とテーマの連動
- [コメント欄のCSS](../../src/styles/comments-theme.css) - Giscusの要素ごとの見た目
- [commentTheme.ts](../../src/integrations/commentTheme.ts) - 配色ごとのCSSの出力
- [assetCacheHeaders.ts](../../src/integrations/assetCacheHeaders.ts) - Giscusからの読み込みの許可
- [コメント基盤へのGiscus採用](adr/0001-adopt-giscus.md) - 採用時の前提、比較、判断

## 参考資料

- [Giscus公式](https://giscus.app/ja) - コメントの仕組みと設定方法
- [Giscus: Advanced usage](https://github.com/giscus/giscus/blob/main/ADVANCED-USAGE.md) - `strict`とハッシュ値
