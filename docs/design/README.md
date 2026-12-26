# デザイン

KJR020's Blogの視覚言語、レイアウト骨格、UI文言に関する正規仕様をまとめています。

## 文書一覧

- [デザイン仕様](design-system.md) - デザイン原則、Source of Truth、ブランド表現・記事の読書設計・Tag interactionの仕様、運用
- [コンポーネント仕様](components.md) - 基本部品、ナビゲーション・検索部品、ブログ固有部品の用途と振る舞い
- [パターン仕様](patterns.md) - 状態の体系、記事コンテンツ、ページの型
- [Grid system](grid-system.md) - Columns / Gutters / Margins、Breakpoint、配置パターン
- [UIライティングガイドライン](ui-writing-guidelines.md) - 声、原則、部品文法、表記、状態メッセージ

## 読む順序

1. [デザイン仕様](design-system.md)で原則とSource of Truthの分担を把握する
2. 部品を変更するときは[コンポーネント仕様](components.md)を参照する
3. 状態、記事コンテンツ、ページの構成を変更するときは[パターン仕様](patterns.md)を参照する
4. レイアウトを変更するときは[Grid system](grid-system.md)を参照する
5. 文言を変更するときは[UIライティングガイドライン](ui-writing-guidelines.md)を参照する

[確認用カタログ](https://kjr020.dev/design-system)で、実装から描画された標本を確認できます。開発中は`pnpm dev`を起動し、`http://localhost:4321/design-system`で確認できます。
