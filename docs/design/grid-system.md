# KJR020's Blogページレイアウト

ページシェルの幅と余白、主要領域の配置を定義する。

## 目的

読者が主要な情報を見つけ、読み進められるように、ページの骨格を揃える。

横方向の配置は3層で決める。

| 層 | 決めること | 正本 |
| --- | --- | --- |
| ページシェル | 外側の最大幅と左右余白 | この文書 |
| ページパターン | 主領域と補助領域の配置 | この文書 |
| 記事内部 | Article内の幅、行長、コード・表・図の表示 | [記事の読書設計](design-system.md#記事の読書設計) |

Wideではシェルを16列へ分割し、主要領域の幅と位置をその列で決める。列はページ間で配置を揃えるための座標系であり、CSS Gridの使用そのものを要件にはしない。

トップレベル領域の幅と位置をこの文書で決め、ボタン、アイコン、カード内部などの小さな要素はspacing tokenで整える。

## 16列グリッド

Wideでは、シェルの内容幅を16列とgutterへ分割する。

| 項目 | 値 |
| --- | ---: |
| 列数 | 16 |
| gutter | `--grid-gutter`(16〜24px、画面幅で補間) |
| シェル内容幅1200px・gutter 24pxのとき1列 | 52.5px |

シェルの内容幅をW、1列の幅を`(W - 15 × gutter) / 16`とする。n列ぶんの幅は次の式で求める。

```text
n列span   = n × W / 16 + gutter × (n / 16 - 1)
空ける量  = (1 - n / 16) × (W + gutter)
```

1200px・gutter 24pxのとき、12列は894px、4列は282pxになる。

### 複数領域を横に並べる場合はCSS Gridを使う

CSS Gridを使うのは、複数の領域が同じ行で異なる列を占めるときとする。単一の領域が連続した列を占めるだけの場合は、同じ配置結果をより単純なCSSで実現してよい。

| ページ | 構成 | 実装 |
| --- | --- | --- |
| 記事詳細 | 本文12列 + 目次4列 | CSS Grid(`.grid-16`) |
| ホーム | 記事一覧11列 + 空き1列 + メモ4列 | CSS Grid(`.grid-16`) |
| 記事一覧 | 年3列 + 空き1列 + 記事12列 | CSS Grid(`.grid-16`) |
| タグ別一覧、Privacy Policy | 主領域だけ | CSS Grid(`.grid-16`)で左端から配置する |
| ヒーロー、ページ見出し | シェル全幅 | Gridを使わない |

手段が異なっても、同じviewport条件で配置の基準線が一致することを確認する。

## 要件

配置を変更したあとも、次を満たす。

- 主要領域と操作が欠落・重複しない。Breakpointの直前と直後でも同じとする
- 長い見出し、URL、コード、表を含んでも、通常の本文を読むためにページ全体の横スクロールを必要としない。320px相当の狭い表示でも同じとする
- 横幅が必要な内容は、対応する領域の内部で全体へ到達できる。`overflow: hidden`で切り取って解決しない
- 読み順とフォーカス順が、情報の関係と操作の流れを保つ。視覚配置だけの変更で順序の意味を変えない
  - CompactとMediumでは、目次を閉じたあとも、開く操作へキーボードで到達できる
- 隣接する独立した領域の間に、区切りとして機能する余白を保つ

要件は変更後の判定基準とし、デザイン仕様の更新フローで確認する。以下の標準仕様は、要件を満たすために現在採用している値であり、変更管理の対象とする。

## Breakpoints

ページの主要領域の構成は、Tailwindの`md`と`lg`に合わせた3段階で切り替える。判定はコンテンツ領域ではなく、viewport全体の幅で行う。

| モード | Viewport | Tailwind | 主要領域の構成 |
| --- | --- | --- | --- |
| Compact | 767px以下 | 既定 | 縦積み、目次は本文上部の折りたたみ |
| Medium | 768px以上・1024px未満 | `md` | 縦積み、水平navigation、目次は本文上部の折りたたみ |
| Wide | 1024px以上 | `lg` | 本文とRailの2カラム |

メディアクエリの判定は`48rem`と`64rem`で行う。相対単位の基準はルート要素のfont-size指定ではなくブラウザの初期値なので、768pxと1024pxは既定設定での換算値として扱う。

- 下限は`min-width: 48rem`と`min-width: 64rem`で書く
- 上限は`max-width: 47.999rem`と`max-width: 63.999rem`で書く
  - `max-width: 48rem`と書くと、768pxちょうどでCompactとMediumの指定が両方効くため

320px未満でも内容は欠落させず、Compactを流動的に縮小する。

### 部品内部の切り替え

Breakpointsの3段階は、ページの主要領域の構成だけに使う。部品内部の配置は、次の規則で切り替える。

- 切り替えなしに収まる配置を優先する
  - `flex-wrap`や`repeat(auto-fit, minmax())`のように、使える幅に応じて折り返す配置を使う
- 切り替える場合は、部品の内容が収まらなくなる幅を境目にする
  - 境目は3段階の値にそろえなくてよい
- 3段階以外の境目には、何が収まらなくなるかをCSSのコメントに書く
  - 値の根拠が分からないと、境目を変えてよいかを判断できないため
- 置き場所によって使える幅が変わる部品は、コンテナクエリで部品の幅を判定する
  - Sidebarの有無などで、viewportの幅と部品の幅が比例しないため
- 常にviewportの幅いっぱいに広がる部品は、メディアクエリでviewportの幅を判定してよい
  - 例: Headerは60rem未満で、Searchの`⌘K`表示を省く

## ページシェル

確認用カタログを除くすべてのページで、同じシェル(`.shell`)を使う。最大幅と左右の内側余白はここだけで決める。

| 項目 | 値 |
| --- | --- |
| 最大幅 | 1280px(`--shell-max`)。左右の内側余白を含む |
| 左右の内側余白 | `--shell-pad`。16pxから40pxまで画面幅で補間する |

ページごとに最大幅を変えない。長文だけのページ(Privacy Policy)は、シェルの幅を変えずに主領域の列数と`max-inline-size`で行長を抑える。

### 内側余白を画面幅で変える理由

16px固定では、Wideで画面端に文字が寄りすぎ、大きな見出しに対して窮屈に見える。狭い画面では内容幅を優先して16pxを保ち、広い画面ほど余白を広げる。

### シェルを1種類にする理由

ページごとに最大幅を使い分けると、Headerと本文の左端が揃わないページが生じる。すべてのページで同じ左端を共有すると、ページ間を移動したときに視線の基準線が動かない。

### 確認用カタログのシェル

確認用カタログは、独自のシェル(`.book-shell`)にSidebarと本文を横に並べる。Headerは、ほかのページと同じシェル(`.shell`)に乗る。

| 項目 | 値 |
| --- | --- |
| 最大幅 | 1440px(`--book-shell-width`)。左右の内側余白を含む |
| 左右の内側余白 | `--book-gutter`。16pxから32pxまで画面幅で補間する |
| Sidebarの幅 | 240px(`--book-sidebar-width`) |

確認用カタログは、Breakpointsの3段階ではなく`56rem`でSidebarの配置を切り替える。

- viewportが`56rem`以上では、Sidebarを本文の左に置く
  - `56rem`のとき、本文の幅は約36remになる
- viewportが`56rem`未満では、Sidebarを本文の上の折りたたみ領域にする

残存リスクとして、viewportが1280pxを超えると、HeaderとSidebarの左端が揃わない。Headerの最大幅は1280px、確認用カタログのシェルの最大幅は1440pxのためである。

## 2カラム配置

Wideでは主領域と補助領域を横に並べる。どちらも列で幅を決める。

| ページ | 主領域 | 補助領域 |
| --- | --- | --- |
| 記事詳細 | 本文1〜12列 | 目次13〜16列 |
| ホーム | 記事一覧1〜11列 | メモ13〜16列 |

CompactとMediumでは1カラムへ戻す。記事詳細では目次を記事ヘッダーの直後へ、ホームではメモを記事一覧の下へ置く。

補助領域は常に右4列とする。補助情報を持たないページでは、その4列を余白として残してよい。「右4列は補助情報を置く場所」とは定めない。

### 主領域と補助領域を離す

列間のgutterだけでは、2つの内容が近づきすぎる。ホームでは記事一覧を11列に留め、12列目を空けて距離を取る。記事詳細では本文の行長がReading laneで抑えられるため、12列のままでも目次との間に十分な余白が残る。

### 記事ヘッダー

Wideでは記事ヘッダーも同じ16列に乗せ、タイトルとメタ情報を1〜16列へ置く。左端は本文とそろえ、説明の幅は本文に合わせる。

装飾のために主領域の幅を削らない。タイトルとメタ情報には16列すべてを確保する。

## 揃える対象

シェルとカラムへ揃えるもの

- Page heroとsection
- Article、aside
- 同じ階層で横に並ぶ主要領域

揃えないもの

- Button、icon、badge、tag
- Card内部のtitle、description、action
- Dropdown、tooltip、dialogなどのoverlay。Gridの外に浮くため、個別の`max-inline-size`で管理する
- 記事本文中の画像、表、コード、inline要素。これらは[記事の読書設計](design-system.md#記事の読書設計)に従う

## 実装上の標準

- 2次元のページ骨格にはCSS Gridを使う。navigationやtoolbarのような1方向の並びには通常Flexboxを使うが、同じ要件を満たすGridの使用を禁止しない
- 可変幅のtrackには`minmax(0, 1fr)`を使う。長いURLやコードが親を押し広げないようにする
- trackを縮められることと、内容の折り返し・スクロールが成立することを別々に確認する
- DOM順を視覚順の基本とする。`grid-auto-flow: dense`やCSSの`order`で、操作できる要素の視覚順だけを変えない

## 参考資料

- [Grid — Atlassian Design System](https://atlassian.design/foundations/grid-beta/applying-grid/) - columns / gutters / marginsの考え方
- [Spacing — Atlassian Design System](https://atlassian.design/foundations/spacing/) - コンテナ内部をspacing tokenで構成する原則
- [CSS Grid Layout — MDN](https://developer.mozilla.org/docs/Web/CSS/CSS_grid_layout) - CSS実装の標準仕様解説

## 関連ファイル

- [16列のページレイアウト採用](../architecture/adr/0002-adopt-sixteen-column-layout.md) - 列数の比較と実装手段の選定経緯
- [デザイン仕様](design-system.md) - デザイン原則とSource of Truth
- [デザインシステムの基盤ページ](../../src/design-system/pages/foundations.astro) - 配置の視覚例(`/design-system/foundations`)
- [BaseLayout.astro](../../src/layouts/BaseLayout.astro) - Page shell
- [PostPage.astro](../../src/components/pages/PostPage.astro) - 本文と目次の配置、CompactとMediumの目次開閉
- [CommandPalette.tsx](../../src/components/search/CommandPalette.tsx) - Grid外の検索UI
- [PostsPage.astro](../../src/components/pages/PostsPage.astro) - 記事一覧layout
- [HomePage.astro](../../src/components/pages/HomePage.astro) - ホームlayout
