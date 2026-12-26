# KJR020's Blogパターン仕様

この文書は、状態、記事コンテンツ、ページを、読者の目的に沿って組み立てる方法を定義する。

個々の部品の用途と振る舞いは[コンポーネント仕様](components.md)で、記事内部の幅と表示は[記事の読書設計](design-system.md#記事の読書設計)で定める。

## 状態の体系

状態は、読者がいま何が起きていて、何を操作できるかを判断できるようにするために区別する。

操作中、取得中、現在地、選択を区別し、同じ状態には部品が変わっても同じ表現を使う。状態は、表示、文言、ARIAで伝える。

### 操作状態

操作状態は、色の反転だけに頼らず、背景・文字色・ring・opacityの組み合わせで表す。

- **Default**
  - 面と境界で示す
- **Hover**
  - Buttonは、面の色を変える
    - linkのvariantは面を持たないため、下線を付ける
  - TagのHoverは[Tag interaction](design-system.md#tag-interaction)に従う
- **Focus visible**
  - Button、Input、Navigationは、キーボードでフォーカスしたときに視認できるringを表示する
- **Disabled**
  - opacityを50%にする
- **Invalid**
  - destructiveの境界とringで示す

### 非同期データ

- **状態の区別**
  - ローディング、表示済み、空、エラーの4つを区別する
- **回復**
  - 回復できるエラーには、再読み込みの操作を用意する
- **文言**
  - 各状態の文言は[UIライティングガイドラインの状態メッセージ](ui-writing-guidelines.md#状態メッセージ)に従う

### 現在地と選択

- **現在のページ**
  - Headerと、確認用カタログの章の移動では、`--link`の色と点の両方で示す
    - 文字の太さを変えない理由は[ブランド表現のHeader](design-system.md#header)で定める
  - 見出しのアクセントラインを、現在地の表示に転用しない
- **目次の現在位置**
  - 現在の見出しの項目を、foreground色とmediumの太さで示す
- **Command Paletteの選択**
  - 選んでいる結果の行を、文字色を6%重ねた面と、左端の青い縦線で示す

## 記事コンテンツ

記事コンテンツは、Markdownで書いた要素を、役割に合ったHTML構造と共通のスタイルで表示する。読み順と情報の意味を保つ。

幅、見出しの間隔、図とコードの挙動は[記事の読書設計](design-system.md#記事の読書設計)で定める。この節では、要素ごとの表示を定める。

### Markdown本文

- **整形**
  - 見出し、本文、リスト、インラインコード、コードブロック、引用、表を、記事用の共通スタイルで整形する
- **リスト**
  - 箇条書きはdisc、番号付きリストはdecimalの記号で示す
- **引用**
  - 引用は、左の境界と本文より弱い文字色で、本文から分ける

### Callout

Calloutは、本文の流れを止めずに補足を示すために使う。

Markdownからremark-calloutで変換する。

- **強さ**
  - 本文より小さい文字と薄い面で、補足の強さを抑える
  - 色を適用する場所は[ビジュアル言語のCallout](design-system.md#ビジュアル言語)に従う
- **色**
  - 色は種別の識別だけに使う
  - 色が分からなくても、タイトルの文字から種別を判断できるようにする

### Link Card

Link Cardは、外部参照の移動先を本文中で示すために使う。

Markdownからremark-link-cardで変換する。

- **画像**
  - 画像の寸法と、画像がない場合の表示は[図・画像の挙動](design-system.md#図画像の挙動)に従う
  - 寸法を切り替える基準は、カードを置く場所の幅とし、viewportではなくコンテナクエリで判定する
    - 記事本文と確認用カタログの本文領域では、使える幅が置き場所で変わるため

### Code Copy / Image

コードブロックと画像は、[記事の読書設計](design-system.md#記事の読書設計)の「コードの挙動」と「図・画像の挙動」に従う。

## ページの型

ページの型は、同じ種類のページで情報の順序と主要な操作をそろえるために定める。

ページは、読者の目的、主な構造、固有の部品で分類する。

### ホーム

ホームは、ブログを紹介し、最新の記事とCosenseのメモへ案内する。並べる順序と常設しないものは[原則4](design-system.md#4-付加機能の充実より記事を読む導線の確実さを優先する)に従う。

### 記事一覧

記事一覧は、記事を時系列またはTagで探せるようにする。

- **配置**
  - PageHero、Tagの一覧、年の見出しとPostListItemの順に置く
  - Wideでは、年の見出しを画面内に追従させる

### 記事ページ

記事ページは[記事の読書設計](design-system.md#記事の読書設計)に従う。

### 検索

検索はCommand Paletteで提供し、検索専用のページは設けない。開き方は[Command Palette](components.md#command-palette)に、旧`/search`の扱いは[原則4](design-system.md#4-付加機能の充実より記事を読む導線の確実さを優先する)に従う。

### Privacy Policyと404

- **Privacy Policy**
  - シェルの幅を保ったまま、本文の行長を抑える
    - 抑え方は[Grid system](grid-system.md#ページシェル)に従う
- **404**
  - 表示できない状態と、トップへの移動手段を伝える
    - 文言は[UIライティングガイドラインの状態メッセージ](ui-writing-guidelines.md#状態メッセージ)に従う

## 関連ファイル

- [デザイン仕様](design-system.md) - 原則、ビジュアル言語、記事の読書設計、Tag interaction
- [コンポーネント仕様](components.md) - 部品の用途と振る舞い
- [UIライティングガイドライン](ui-writing-guidelines.md) - 状態メッセージの文言
- [globals.css](../../src/styles/globals.css) - Callout、Link Card、操作状態のスタイル
- [PostPage.astro](../../src/components/pages/PostPage.astro)、[article-content.css](../../src/styles/article-content.css) - 記事本文のスタイル
- [PostsPage.astro](../../src/components/pages/PostsPage.astro) - 記事一覧
