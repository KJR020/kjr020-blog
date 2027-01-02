# 意思決定ログ

設計と運用に関する採用時の前提、選択肢、判断を記録する。

## 文書一覧

- [コメント基盤へのGiscus採用](0001-adopt-giscus.md) - コメント機能の要件と採用理由
- [16列のページレイアウト採用](0002-adopt-sixteen-column-layout.md) - 列数の比較とCSS Gridの適用範囲
- [記事の本文幅と目次表示の簡素化](0003-simplify-article-reading-layout.md) - 本文幅の変更とWideの目次開閉の廃止
- [確認用カタログの公開](0004-publish-design-system-catalog.md) - 公開の形、検索エンジンと導線、標本データの扱い
- [解釈の違いを減らす執筆規則の採用](0005-adopt-clear-technical-writing.md) - 日本語へ採用した規則と、ASD-STE100への準拠を求めない理由
- [PR作成ガイドを原則・標準構成・パターンに分ける](0006-split-pr-guide-into-principles-structure-and-patterns.md) - 3層の役割と、パターンの条件を説明しづらい点で決める理由
- [React IslandsをStrict Modeで描画する](0007-render-react-islands-in-strict-mode.md) - 部品の側で包む理由と、ハイドレーションで検査されない範囲
- [英語版を`/en/`の下で公開する](0008-publish-english-version-under-en.md) - URL、公開する記事、原稿と文言の持ち方の比較
- [Headerと確認用カタログを共通の列に乗せる](0009-align-header-and-catalog-to-shared-grid.md) - Headerの列の割り当て、目次の位置、ブランドの印の比較
- [共有キャッシュの古い一覧を先に返す](0010-serve-stale-notes-while-refreshing.md) - Notesを待たせずに出すための、返す期間と実装方法の比較
- [数式をKaTeXでビルド時に描く](0011-render-math-with-katex.md) - KaTeX、MathML、MathJaxの比較と、文の途中の`$`を数式として読む理由
- [PR作成の決まりの正本を個人スキルに置く](0012-move-pr-rules-to-personal-skill.md) - PR作成ガイドを削除した理由と、受け入れた制約
