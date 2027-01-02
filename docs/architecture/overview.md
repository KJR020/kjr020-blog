# アーキテクチャ概要

KJR020's Blogのビルド時処理、ブラウザ実行、外部サービス連携の境界を説明する。

## 全体像

```mermaid
graph TB
    subgraph Repository["GitHubリポジトリ"]
        Content[Markdown記事]
        Source[Astro・React・CSS]
        FunctionSource[Cosense API Proxy・ルーター]
    end

    subgraph Build["GitHub Actions / Astro Build"]
        Prebuild[公開入力の検査・共通OGP生成]
        Static[HTML・記事別OGP・RSS・sitemap]
        SearchIndex[Pagefindインデックス]
    end

    subgraph Cloudflare["Cloudflare Workers"]
        CDN[Static Assets / dist]
        Functions[GET /api/pages/:project]
        Cache[(Cache API)]
    end

    subgraph Browser["ブラウザ"]
        Page[静的HTML]
        Islands[React Islands]
        Search[Pagefind検索]
    end

    Content --> Prebuild
    Source --> Prebuild
    Prebuild --> Static
    Static --> SearchIndex
    Static --> CDN
    SearchIndex --> CDN
    FunctionSource --> Functions
    CDN --> Page
    Page --> Islands
    Islands --> Search
    Islands --> Functions
    Functions --> Cache
    Functions --> Cosense[Cosense API]
    Islands --> Giscus[Giscus / GitHub Discussions]
```

アプリケーションの中心は静的サイトである。Cloudflare Workers上のCosense API Proxyは、秘密情報をブラウザへ渡さずにCosense(旧Scrapbox)APIへ接続するための小さな境界としてのみ使用する。

## コンポーネントと責務

| 領域 | 主な責務 | 実行タイミング |
| --- | --- | --- |
| `content/posts/` | 日本語の記事と、英語に訳した記事(`*.en.md`)の本文とfrontmatter | 編集時 |
| `src/pages/` | ページ、RSS、記事別OGPのルーティング | ビルド時 |
| `src/layouts/` | 共通HTML、OGP、JSON-LD、サイト全体の枠組み | ビルド時 |
| `src/components/` | Astroの静的UIとReactの対話的UI | ビルド時／ブラウザ |
| `src/i18n/` | 画面の文言の日本語・英語の辞書、URLのパスと言語の対応 | ビルド時／ブラウザ |
| `src/integrations/` | AstroとMarkdownのカスタム処理 | ビルド時／開発時 |
| `src/lib/` | ルーティング、構造化データ、OGP生成などのドメインロジック | ビルド時／テスト時 |
| `worker/` | Cosense API Proxy、入力検証、キャッシュ、エラー制御 | リクエスト時 |
| `scripts/` | 公開入力の検査、出力の初期化、共通OGP生成 | ビルド前 |

## ビルド時のデータフロー

```mermaid
sequenceDiagram
    autonumber
    participant CI as GitHub Actions
    participant Pre as prebuild
    participant Astro as Astro
    participant PF as Pagefind
    participant CF as Cloudflare Workers

    CI->>Pre: pnpm build
    Pre->>Pre: distを初期化・公開入力を検査
    Pre->>Pre: サイト共通OGP画像を生成
    Pre->>Astro: Astro Buildを開始
    Astro->>Astro: Markdownを読み込み、draftを除外
    Astro->>Astro: HTML・記事別OGP・RSS・sitemapを生成
    Astro->>PF: 生成済みHTMLを渡す
    PF-->>Astro: 全文検索インデックスを生成
    Astro-->>CI: distを出力
    CI->>CF: wrangler deployでAPIコードとdistをデプロイ
```

Astro Content CollectionsはMarkdownのfrontmatterを型検証する。RemarkとRehypeのプラグインは、コールアウト、リンクカード、Mermaid、数式の変換、記事画像のfigure化、画像の寸法の書き込みと遅延読み込みの指定、コードブロックの枠と言語名の出力を担当する。

通常のビルドでは、リンクカードの生成時に外部ページのメタデータと画像の寸法を取得する。テストでは`LINK_CARD_FETCH_MODE=offline`を指定し、この取得を切り離す。

Webフォントは、テスト用のビルドも含めて、ビルド時にGoogle Fontsから取得する。1件でも取得できないと、ビルドは失敗する。

- 取得したファイルは`node_modules/.astro/fonts/`に残り、次のビルドは足りないファイルだけを取得する
  - GitHub Actionsでは、デプロイのworkflowがこのディレクトリを保存し、次のデプロイとCIが引き継ぐ
  - E2Eはコンテナの中でビルドするため、このディレクトリをコンテナにも渡す
- どのファイルを使うかの一覧も、同じディレクトリに残る。1週間で期限が切れ、その後のビルドがGoogle Fontsから取り直す
  - 残存リスク: Google Fontsが書体の版を上げたときと、GitHub Actionsの保存が7日間使われずに消えたときは、全ファイルを取得し直す。このとき1件でも取得できないと、ビルドは失敗する

## ブラウザ実行と外部サービス

基本のHTMLとCSSは静的に配信し、操作が必要な箇所だけReact IslandsとしてHydrationする。

| 機能 | 実行場所 | 通信先 |
| --- | --- | --- |
| 全文検索・コマンドパレット | ブラウザ | 配信済みPagefindインデックス |
| モバイルメニュー・テーマ切替・目次 | ブラウザ | なし |
| コメント | ブラウザ | Giscus / GitHub Discussions |
| 記事の読み上げ | 音声の生成はビルド時、再生はブラウザ | Hugging Face(ビルド時の音声モデルの取得) |
| 記事内の音声 | ブラウザ | なし |
| 記事内の操作できる図 | ブラウザ | なし |
| Cosenseカード | ブラウザ＋Cosense API Proxy | Cosense API |

Cosense連携では、ブラウザが同一オリジンの`/api/pages/:project`を呼び出す。Cosense API Proxyはプロジェクト名を検証する。検証後、Cloudflare Workersの`SCRAPBOX_SID`を使ってCosense APIへ接続する。

Cosense API Proxyはレスポンスを表示に必要な項目だけへ変換する。成功レスポンスはブラウザで300秒、Cloudflare Cache APIで1日キャッシュする。取得から600秒以上たったレスポンスは、読者へ返した後に取り直す。エラーレスポンスは保存しない。別オリジンのブラウザJavaScriptからの読み取りは許可しない。詳細は[Cosense API Proxy](cosense-api-proxy.md)に定義する。

記事の読み上げは、frontmatterの`readAloud: true`で記事ごとに有効にする。ビルドの最後に[chibi-runtime](https://github.com/simulacra-inc/chibi-runtime)で段落ごとのMP3を作り、`/read-aloud/`から配信する。本文を直すと次のビルドで音声も変わるため、録音を管理しなくてよい。

- ブラウザで合成する方式は採らない。読者が最初に約10MBの音声モデルを読み込み、合成の負荷も端末にかかるため
- ファイル名は、読み上げる文のハッシュ値から決める。ビルドとブラウザが同じ計算をするため、段落と音声の対応表を持たない
- 作った音声は`node_modules/.astro/read-aloud/`に残し、変わっていない段落は作り直さない
  - GitHub Actionsではこのディレクトリを実行をまたいで引き継ぐ。依存パッケージか生成処理が変わったら、すべて作り直す
- ビルド時にHugging Faceから音声モデルを取得できないと、ビルドは失敗する。モデルの版とハッシュ値は、chibi-runtimeのリリースごとに固定されている
- 開発サーバーとテストビルドでは音声を作らない。再生は`pnpm build`の後に`pnpm preview`で確かめる

記事の読み上げと記事内の音声は、ファイル全体を読み込んでから`Blob`のURLで再生する。Workers Static AssetsはRangeリクエストに対応しておらず、`audio`要素で直接読み込むと、Safariで再生できないおそれがあり、Chromeでも再生位置を変えられないためである。JavaScriptが動作しない環境では、記事内の音声を`audio`要素が直接読み込む。

記事内の音声の波形は、読み込んだファイルをブラウザがデコードして描く。波形のデータを別に持たないため、音声を差し替えたときに作り直すものがない。

## 設計上の判断

### 静的生成を既定にする

記事、一覧、タグ、RSS、OGPは更新頻度より配信効率を優先し、ビルド時に生成する。常駐するアプリケーションサーバーを持たず、配信経路を単純に保つ。

### Reactを操作のある箇所に限定する

ページ全体をSPAにせず、検索、コメント、目次、テーマ切替などに`client:load`を指定する。記事本文と主要なナビゲーションはJavaScriptが実行される前から利用できる。

### React IslandsをStrict Modeで描画する

開発時に、純粋でない描画と、effectの停止の書き漏れを表に出す。Astroに設定がないため、アイランドとして読み込む部品は`withStrictMode`で包んだものをexportする。検査されない範囲と判断の詳細は[ADR 0007](adr/0007-render-react-islands-in-strict-mode.md)に記録する。

### 英語版を日本語版と同じ部品で作る

英語版は`/en/`の下に置き、英語に訳した記事だけを出す。`src/pages/en/`のページは`src/components/pages/`の部品を日本語版と共有する。ページの言語はURLのパスの最初の階層で決める。範囲と原稿の書き方は[英語版](english-version.md)、判断の詳細は[ADR 0008](adr/0008-publish-english-version-under-en.md)に記録する。

### 秘密情報をCosense API Proxyへ隔離する

Cosenseのセッション情報は公開バンドルへ含めない。Proxyは外部APIレスポンスをそのまま中継せず、フロントエンド向けの型へ変換する。

### Cloudflare Workersでのルーティング

ここでWorkerとは、Cloudflare Workersにデプロイするリクエスト処理プログラム(`worker/index.ts`)を指す。

Workerを先に実行する範囲は、[Wrangler設定](../../wrangler.toml)の`run_worker_first`でAPIに限定する。通常の静的ページはStatic Assetsが配信する。Workerへ届いたリクエストがAPIのルートに一致しない場合は、`env.ASSETS.fetch`へ委譲する。

`run_worker_first`に`true`を指定しない。静的ページの閲覧にも、Workerの実行コストと障害の影響が及ぶためである。

サイト内のページへのリンクは、パスの末尾に`/`を付ける。Static Assetsは`/posts`へのリクエストを307で`/posts/`へ転送するため、`/`がないと、読者がリンクを開くたびに往復が1回増える。RSSの記事のURLと、[旧記事URLの転送先](../../public/_redirects)も同じ形にする。`pnpm build`の後処理は、出力したHTMLに`/`のないリンクがあると失敗する。

ランタイムの互換性は、[Wrangler設定](../../wrangler.toml)の`compatibility_date`で指定する。ページへの移動時に静的404を配信するため、`assets_navigation_prefers_asset_serving`フラグを有効にする。

## CI/CDと品質境界

Pull Requestでは、CI workflowが次の検査を独立したGitHub Actionsジョブとして実行する。

- BiomeによるLintとフォーマット確認
- lycheeによるドキュメントのリポジトリ内リンク検査
- TypeScriptの型検査
- VitestによるUnit／Component／Cosense API Proxy・ルーターテスト
- 80%の閾値を持つカバレッジ計測
- Astroの本番ビルド
- PlaywrightによるE2EとVisual Regressionの検証

`main`へのpush後は別のdeploy workflowが同じ本番ビルドを実行し、Wrangler経由でCloudflare Workersへデプロイする。

## 環境変数と秘密情報

| 変数 | 用途 | 境界 |
| --- | --- | --- |
| `PUBLIC_GISCUS_*` | Giscusのリポジトリ・カテゴリ設定 | 公開されるビルド時設定 |
| `SCRAPBOX_SID` | Cosense APIへの接続(変数名は旧名称を維持) | Cloudflare Workersのsecret／ローカルの`.dev.vars` |
| `LINK_CARD_FETCH_MODE` | リンクカードの外部取得を切り替える | ビルド・テストプロセス |
| `CLOUDFLARE_API_TOKEN` | Cloudflare Workersへのデプロイ | GitHub Actions secret |
| `CLOUDFLARE_ACCOUNT_ID` | デプロイ先アカウントの指定 | GitHub Actions secret |
| `TAKUMI_GUARD_TOKEN` | npm Proxyへの認証 | GitHub Actions／Dependabot secret |

## 関連ファイル

- [Astro設定](../../astro.config.mjs) - IntegrationとMarkdown処理
- [Content Collections設定](../../src/content.config.ts) - 記事スキーマ
- [ビルド前処理](../../scripts/prepare-public-build.ts) - 出力初期化、公開入力検査、共通OGP生成
- [Cosense APIエンドポイント](../../worker/api/pages.ts) - Cosense API Proxyのハンドラ
- [Cosense Proxy](../../worker/_lib/cms-proxy.ts) - 外部API接続とレスポンス変換
- [HTTPポリシー](../../worker/_lib/http.ts) - Cache-Controlとエラーレスポンス
- [Cosense API Proxy仕様](cosense-api-proxy.md) - 入力、キャッシュ、エラー、セキュリティ仕様
- [CI workflow](../../.github/workflows/ci.yml) - Pull Requestの品質検証
- [Deploy workflow](../../.github/workflows/deploy.yml) - Cloudflare Workersへのデプロイ
- [テストアーキテクチャ](test-architecture.md) - テスト種別と配置方針
