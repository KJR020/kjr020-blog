# テストアーキテクチャ

テストの検証対象、配置、実行環境を定義する。
具体的なコマンドと設定値は、各設定ファイルと`package.json`をSource of Truthとする。

## 概要

### 目的

- コードの振る舞いが仕様を満たすことを継続的に検証する
- リファクタリングによる回帰バグを検出する
- CI/CDパイプラインでテストを自動実行する

### テストフレームワーク

- **Vitest**: Unit / Componentテスト用のViteネイティブテストランナー
- **Playwright**: E2E / Visual Regressionテスト用のブラウザテストランナー

### テストの責務

| テスト種別 | 主な検証対象 | 検証方法 |
| --- | --- | --- |
| Unit | 純粋関数、変換、分類 | 入出力の比較 |
| Component | UIの状態と操作 | DOMとユーザー操作の検証 |
| ブラウザE2E | ページの導線、操作、レイアウト | DOMまたはスクリーンショットの検証 |
| Integration | 外部データの取得、ビルド時変換 | 境界を固定した入出力の比較 |

ブラウザE2Eは固定fixtureを入力に使う。通常ページのDOM検証とスクリーンショットによる
Visual Regression Test(VRT)は同じfixtureページを使い、記事ページのDOM検証は固定fixture記事を使う。

### ファイル配置

テストコードは種別を問わず`tests/`へ集約する。アプリケーションの実装と検証用のコードを分け、
テスト全体を一か所から確認できるようにするためである。

`tests/src/`と`tests/worker/`は対象実装のディレクトリ構成とファイル名を引き継ぐ。
テスト種別ごとの階層を増やさず、実装側のパスから対応するテストの配置先を判断できるようにする。

```text
tests/
├── setup.ts                        # Vitest共通セットアップ
├── src/                            # src/ を対象とするUnit / Componentテスト
│   ├── lib/
│   │   └── utils.test.ts           # src/lib/utils.ts のテスト
│   └── components/
│       └── toc/
│           └── TOCList.test.tsx    # src/components/toc/TOCList.tsx のテスト
├── worker/                         # worker/ を対象とするテスト
│   └── _lib/
│       └── http.test.ts            # worker/_lib/http.ts のテスト
└── e2e/                            # E2EとVRT（playwright.config.ts の testDir）
    ├── header.spec.ts
    ├── snapshot.spec.ts
    ├── snapshot.css
    └── helpers/
        └── snapshot.ts
```

`tests/src/`からは`@/`エイリアスで、`tests/worker/`からは相対パスで対象実装を参照する。

テスト専用のヘルパーとセットアップも`tests/`配下へ置く。複数種別で共有するセットアップは
`tests/setup.ts`、E2E専用のヘルパーは`tests/e2e/helpers/`に置く。
一方、アプリケーションの実行時にも使用するコードやデータはテスト専用として移動しない。
開発サーバーとテストビルドで公開する`src/test-fixtures/`は`src/`に残す。

## テスト対象の評価基準

テストを追加する前に、次の観点で必要性を評価する。

| 観点 | 説明 |
| --- | --- |
| **テスト価値** | バグ発見・回帰防止にどれだけ貢献するか |
| **実装コスト** | テスト作成にかかる工数・複雑さ |
| **メンテナンスコスト** | コード変更時にテストも変更が必要になる頻度 |
| **依存関係** | 外部ライブラリ・DOM・ブラウザAPIへの依存度 |
| **ビジネス影響** | バグがあった場合のユーザー影響 |

### 優先度ガイドライン

| 優先度 | 条件 |
| --- | --- |
| **高** | テスト価値が高く、実装コストが低い(純粋関数、ユーティリティ) |
| **中** | テスト価値は高いが、DOMモック等の追加設定が必要 |
| **低** | 外部ライブラリのラッパーや、単純な表示コンポーネント |

## テスト種別

### Unitテスト

- 純粋関数、ユーティリティ関数
- テスト環境: `jsdom`(現行設定)
- 依存関係: なし

### Componentテスト

- Reactコンポーネントのロジック
- テスト環境: `jsdom`
- 依存関係: `@testing-library/react`
- Strict Modeで描画する（`tests/setup.ts`）
  - 描画とeffectを追加で実行し、副作用の漏れを表に出すため
  - ブラウザのアイランドでは検査されない、初回マウントのeffectもここで検査する

### E2Eテスト

- Playwrightを使用
- 配置: `tests/e2e/**/*.spec.ts`
- `pnpm test:e2e`で実行
- リンク遷移、検索、表示順、件数、インタラクションをDOMで検証する
- 固定fixtureページまたは固定fixture記事を使う
- E2Eの成否を、外部サービスの可用性や応答内容へ依存させない

記事ページのE2Eでは、`content/posts/__test/`のdraft記事を使う。テストビルドでは通常の記事と
同じMarkdown変換と記事ルートを通して出力し、通常の本番ビルドには含めない。日本語の記事は
`/posts/__test/*`、英語の記事は`/en/posts/__test/*`に出力する。

## Visual Regression Tests

VRTはブラウザE2Eのうち、スクリーンショットで意図しないレイアウトやスタイルの変更を
検出するテストである。記事や外部サービスの更新を検出するテストにはしない。

### VRT対象

- `src/test-fixtures/pages/`のfixtureページ、またはデザインシステムの標本を撮影する
- 本番と同じコンポーネント、レイアウト、スタイルを使って描画する
- Desktop / Mobile、Light / Darkなど、仕様として維持する表示条件を網羅する
- ページ全体を確認する場合も、実記事ではなく固定fixtureでページを構成する

開発サーバーと`TEST_FIXTURES=true`のテストビルドでは、fixtureページを`/__test/*`と`/en/__test/*`に公開する。英語版のfixtureページは日本語版と同じ部品に英語の固定データを渡す。通常の本番ビルドには含めない。

`pnpm build`の後処理は、通常のビルドに`__test`のページがないことを検査する。テストビルド(`pnpm build:test`)だけが、fixtureページを許可する検査を実行する。検査の設定は`package.json`の`build:test`で定義する。

本番ページとfixtureページは、`src/components/pages/`のページコンポーネントを共有する。本番ページには実データを渡す。fixtureページには`src/test-fixtures/fixtures.ts`の固定データを渡す。
機能検証と`tests/e2e/snapshot.spec.ts`の画像比較は同じfixtureページを使う。

### fixtureの要件

- 記事タイトル、日付、タグ、件数、画像サイズを固定する
- 長いタイトル、複数行、空状態など、守りたいレイアウト条件を明示して含める
- リンクカードは外部URLから取得せず、解決済みのカードデータを渡す
- 現在時刻、乱数、ネットワーク、実コンテンツの追加・編集へ依存させない
- fixtureは用途が分かる名前を付ける。テスト専用のデータは`tests/`へ、公開するfixtureページとそのデータは`src/test-fixtures/`へ置く

### 外部依存とビルド時処理の境界

Playwrightの通信モックは、ページを開いた後にブラウザが送る通信だけを固定できる。
Astroのビルド時に`getCollection()`で読み込む記事や、Markdown変換中に生成する
リンクカードは、完成済みHTMLとしてブラウザへ渡されるため、通信モックでは固定できない。

外部データを扱う機能は、取得・変換と描画を分ける。取得・変換はUnitまたは
Integration Testで検証し、VRTでは解決済みの固定データを描画コンポーネントへ渡す。

### スナップショットを安定させるルール

- コンテンツ領域をmaskして差分を隠さない
- 外部ウィジェットを含むページをそのままVRT対象にしない
- アニメーションと開発ツールの影響を除く
- フォント、画像、Astro Islandの準備完了後に撮影する
- 基準画像は、意図したUI変更があった場合だけ更新する

### 実行環境

- `playwright.config.ts`のDesktop ChromeとMobile Chromeで実行する
- 公式Playwright LinuxコンテナでE2EとVRTを実行する
- ローカルとCIは同じコンテナイメージ、ブラウザ、Linux用基準画像を使う
- Linux用の基準画像はローカルのDocker、またはGitHub Actionsの手動workflowで更新する

Playwright用のCompose構成はE2EとVRTの再現性を担保するために使う。通常のローカル開発は
ホストのNode.jsとpnpmで実行し、Astro開発サーバーをComposeの対象には含めない。

記事追加や記事本文の編集だけで基準画像の更新が必要になった場合は、VRT対象が
実コンテンツへ依存していないかを先に確認する。画像の更新で差分を受け入れることを
通常の解決方法にしない。

## 実行と設定

実行コマンドは[README](../../README.md)に記載する。テスト対象、カバレッジ、
ブラウザ、CIの具体的な設定はドキュメントへ転記せず、関連する設定ファイルを直接参照する。

## 関連ファイル

- [playwright.config.ts](../../playwright.config.ts) - E2EとVRTのPlaywright設定
- [playwright.design-system.config.ts](../../playwright.design-system.config.ts) - デザインシステムのブラウザテスト設定
- [compose.playwright.yml](../../compose.playwright.yml) - ローカルとCIで共有するPlaywright実行環境
- [Dockerfile.playwright](../../Dockerfile.playwright) - Playwrightコンテナの依存関係
- [snapshot.spec.ts](../../tests/e2e/snapshot.spec.ts) - 固定fixtureページのVRT
- [snapshot.ts](../../tests/e2e/helpers/snapshot.ts) - 撮影前の安定化と画像比較
- [snapshot.css](../../tests/e2e/snapshot.css) - 撮影時のアニメーションと開発UIの制御
- [fixtures.ts](../../src/test-fixtures/fixtures.ts) - ブラウザE2Eへ渡す固定データ
- [fixture pages](../../src/test-fixtures/pages/) - 開発サーバーとテストビルドだけで公開するテスト対象ページ
- [fixture article](../../content/posts/__test/article.md) - テストビルドだけで公開する固定Markdown記事
- [fixture article(英語)](../../content/posts/__test/article.en.md) - テストビルドだけで公開する英語の固定Markdown記事
- [long toc article](../../content/posts/__test/long-toc.md) - 目次が画面の高さに収まらない固定Markdown記事
- [math article](../../content/posts/__test/math.md) - 数式と、画面に収まらない式を含む固定Markdown記事
- [audio article](../../content/posts/__test/audio.md) - 続けて置いた音声と、名前が2行に折り返す音声を含む固定Markdown記事
- [verify-public-build.ts](../../scripts/verify-public-build.ts) - ビルド後に公開成果物を検査するスクリプト
