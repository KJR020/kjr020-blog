# KJR020's Blogコンポーネント仕様

この文書は、複数のページで使うUI部品の用途、使う場面、振る舞いを定義する。

部品の構造と、公開するprops・variantは、対応するコンポーネント実装を正本とする。この文書では、実装から読み取れない用途と判断の基準を定める。

## 基本部品

基本部品は、ページ間で見た目と操作をそろえるために、複数の場所で使う最小単位のUIである。

同じ用途では、同じ部品を使う。

### Button

Buttonは、操作を開始する部品である。

- **ラベル**
  - 押したあとに起きることを具体的に書く
    - 書き方は[UIライティングガイドライン](ui-writing-guidelines.md#3-操作後を予測できるラベルにする)に従う
- **variantとsize**
  - 用途に合うvariantとsizeを、同じButtonコンポーネントから選ぶ

### Badge / Tag

- **Badge**
  - 短い状態を示す
- **Tag**
  - 記事の分類と、分類ページへのリンクを示す
  - 表示と操作は[Tag interaction](design-system.md#tag-interaction)に従う
- **使わない場面**
  - BadgeとTagは、主要な操作や長い説明に使わない

### Card

Cardは、関連する情報と操作を1つの単位にまとめる部品である。

- **使わない場面**
  - 記事一覧、著者、前後の記事には使わず、同じ罫線で区切る
    - 枠や影を重ねず、罫線と余白で情報をまとめるため

### Input / TextLink / Kbd

- **Input**
  - 入力の目的はlabelで伝える
  - Placeholderは、入力内容の補助に限る
    - Accessible nameの扱いは[UIライティングガイドライン](ui-writing-guidelines.md#アクセシビリティ)に従う
- **TextLink**
  - 別のページや位置への遷移を示す
- **Kbd**
  - 利用できるキーボードショートカットを示す

## ナビゲーション・検索部品

ナビゲーション・検索部品は、読者がサイト内の現在地、移動先、検索手段を把握できるようにするための部品である。

ポインター、タッチ、キーボードのどれでも、同じ移動先と操作へ到達できるようにする。

### Header

- **外観**
  - 高さは4remとし、画面上部に追従させる
  - 面の色とぼかしは[ブランド表現のHeader](design-system.md#header)に従う
- **ブランドリンクとNavigation**
  - 写真、項目の順序、幅による切り替えは[ブランド表現のHeader](design-system.md#header)に従う
- **現在地**
  - 現在のページの示し方は[現在地と選択](patterns.md#現在地と選択)に従う

### Command Palette

- **開き方**
  - HeaderのSearchを押すか、`⌘K` / `Ctrl K`を押すと開く
- **操作**
  - Arrow Up / Downで検索結果を選ぶ
  - Enterで、選んだ記事へ移動する
  - Escapeを押す、入力欄の右端の閉じるボタンを押す、背景をクリックする、のいずれかで閉じる
- **ARIA**
  - HTMLの`dialog`要素を使う
  - 入力はcombobox、結果一覧はlistbox、各結果はoptionで表す
- **選択**
  - 選んでいる結果の示し方は[現在地と選択](patterns.md#現在地と選択)に従う

### Theme Toggle

画面全体を覆う波とアイコンの遷移で、テーマを切り替える。`prefers-reduced-motion: reduce`での扱いは[Reduced motion](design-system.md#reduced-motion)に従う。

### Mobile Menu

- **表示**
  - メニューボタンを押すと、Headerのすぐ下に、画面の幅いっぱいのメニューを重ねて表示する
  - メニューボタンへ切り替える幅は[ブランド表現のHeader](design-system.md#header)に従う
- **閉じ方**
  - Escapeを押す、メニューの外側をクリックする、リンクを選ぶ、のいずれかで閉じる
- **ARIA**
  - 開閉状態は`aria-expanded`で示す

## ブログ固有部品

ブログ固有部品は、記事を探し、読み、関連情報へ移動するための部品であり、KJR020's Blog固有の情報構造を持つ。

実データと状態を含めて再利用し、ページごとに別の見た目や挙動を作らない。

### PageHero

PageHeroは、大見出しと説明で、ページの目的を一覧の本文より先に伝える。

mascotを指定した場合は、下端の罫線上にくりを立たせる。くりを置くページは[ページ内のマスコット](design-system.md#ページ内のマスコット)に従う。

### PostListItem

PostListItemは、記事一覧で、罫線で区切った索引の1行である。

- **リンク**
  - タイトルのリンクを行全体へ広げる
  - Tagのリンクだけを前面へ出す
    - 読者が、記事とTagの遷移先を取り違えないようにするため
- **Hover**
  - タイトルへ下線を引く
  - 矢印を進める
  - Tagの上での扱いは[Tag interaction](design-system.md#tag-interaction)に従う

### Table of Contents

- **配置**
  - 配置、常時表示するかどうか、長い目次のスクロールは[記事の読書設計のヘッダーと目次](design-system.md#ヘッダーと目次)に従う
- **CompactとMedium**
  - 開閉状態は`aria-expanded`で示す
  - 項目を選ぶと閉じる
- **現在位置**
  - 現在の見出しの項目に`aria-current="location"`を付ける
  - 表示は[現在地と選択](patterns.md#現在地と選択)に従う

### Scrapbox Card List

Scrapbox Card Listは、Cosenseのメモを、索引の行として並べる。行の見た目は[ビジュアル言語のCosenseのメモ](design-system.md#ビジュアル言語)に従う。

- **リンク**
  - 行全体をタイトルのリンクにし、Cosenseのページを新しいタブで開く
- **説明**
  - Cosenseの記法、タグ、URLを取り除き、2行を超えると省略する
  - 元の行の切れ目には`／`を入れる。続けて並べると、別々の行が1つの文に見えるため。句読点などで終わる行の後には入れない
  - 冒頭でタイトルを繰り返す場合は、その部分を取り除く
- **広い幅**
  - 記事一覧の行と同じく、更新日を左の列に置く
- **0件のとき**
  - 一覧の代わりに、非表示の`data-notes-empty`要素を出力する
  - 親のレイアウトは、この要素を検出して空のNotes領域を畳む
- **取得に失敗したとき**
  - 文言と操作は[UIライティングガイドラインの状態メッセージ](ui-writing-guidelines.md#状態メッセージ)に従う

### Comments

Commentsは、記事の終わりに置くコメント欄である。外部サービスのGiscusで表示するが、色、書体、罫線、Buttonの見た目はサイトの部品に合わせる。記事を読み終えた場所で、別のサイトの画面に見えないようにするため。

- **ログイン前**
  - 書けない入力欄を表示せず、案内の文とログインのButtonだけを並べる
- **ログイン後**
  - 入力欄を1つの枠で囲み、入力中は枠の全体に`--ring`の輪郭を付ける
- **コメント**
  - 記事一覧と同じく、枠で囲まずに罫線で区切る
  - コメントが1件もないときは、件数と並び順を表示しない
- **リアクション**
  - 件数とButtonを左端から1行に並べ、収まらないときは折り返す
- **仕組み**
  - サイトの見た目を適用する方法は[コメント機能](../architecture/comment-architecture.md#見た目)に従う

### Kuri

Kuriの見た目と置くページは[ページ内のマスコット](design-system.md#ページ内のマスコット)に、動きは[キャラクターのモーション](design-system.md#キャラクターのモーション)に従う。

## 関連ファイル

- [デザイン仕様](design-system.md) - 原則、ビジュアル言語、ブランド表現、記事の読書設計、Tag interaction
- [パターン仕様](patterns.md) - 状態の体系、記事コンテンツ、ページの型
- [src/components/ui/](../../src/components/ui/) - Button、Badge、Card、Inputの実装
- [Header.astro](../../src/components/Header.astro) - HeaderとNavigation
- [CommandPalette.tsx](../../src/components/search/CommandPalette.tsx) - Command Palette
- [MobileMenu.tsx](../../src/components/MobileMenu.tsx) - Mobile Menu
- [src/components/toc/](../../src/components/toc/) - Table of Contents
- [comments-theme.css](../../src/styles/comments-theme.css) - Commentsの見た目
- [ScrapboxCardList.tsx](../../src/components/scrapbox/ScrapboxCardList.tsx) - Scrapbox Card List
