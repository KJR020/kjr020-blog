+++
title = 'Astroブログにコールアウト機能を追加した'
date = '2026-01-21T22:08:00+09:00'
draft = false
tags = ['Astro']
description = 'remark-calloutプラグインを導入して、AstroのブログでObsidianスタイルのコールアウトを使えるようにした手順をまとめました。'
+++

## 背景

次の記事を読んで、`remark-callout`というプラグインの存在を知りました。Astroで、Markdownの拡張記法としてコールアウトを使用できるようになるプラグインです。

<https://voltaney.com/posts/astro-plugins-preferences/>

このブログに実際に導入してみたので、記事にまとめてみます。

> [!info] コールアウトとは
> コールアウト（callout）は、文章中で特に注意を引きたい情報を強調するための視覚的な要素です。このようなブロックで表示される要素のことを指します。

## Remarkとは

そもそもRemarkとは何か、簡単に説明します。公式リポジトリには次のように書かれています。

> markdown processor powered by plugins part of the @unifiedjs collective

Markdownを処理するためのプラグインベースのライブラリです。Markdownを抽象構文木（AST）に変換し、プラグインを使って構文検査・変換・装飾などができるもののようです。

AstroではMarkdownの処理にRemarkを使用しており、Remarkプラグインを追加することでMarkdownの機能拡張が可能です。

<https://github.com/remarkjs/remark>

## remark-calloutとは

Obsidianスタイルのコールアウト記法（`> [!note]`）をサポートするRemarkプラグインです。

<https://github.com/r4ai/remark-callout>

次のような特徴があります。

- Obsidian形式の記法をサポート
- data属性ベースのHTML出力でCSSカスタマイズが容易
- MDXへの変換不要（`.md`ファイルのまま使える）

## 実装内容

実際に導入してみた手順を紹介します。

### 1. プラグインのインストールと設定

プラグインのインストールはnpm/pnpm/bunで可能です。pnpmを使用していたので、次のコマンドでインストールしました。

```bash
pnpm add @r4ai/remark-callout
```

Astroの設定ファイル`astro.config.mjs`で、`remarkPlugins`の配列に`remarkCallout`を追加します。必要に応じてアイコンをカスタマイズします。

```js
import remarkCallout from "@r4ai/remark-callout";

const calloutIcons = {
  note: '<svg>...</svg>',
  tip: '<svg>...</svg>',
  warning: '<svg>...</svg>',
  danger: '<svg>...</svg>',
};

export default defineConfig({
  markdown: {
    remarkPlugins: [
      [
        remarkCallout,
        {
          icon: (callout) => calloutIcons[callout.type] || calloutIcons.note,
        },
      ],
    ],
  },
});
```

### 2. CSSスタイリング

デフォルトではスタイルが付与されないため、用途に応じてCSSで装飾が必要です。今回は、Claudeとv0を活用しながら、シンプルなコールアウトを作成しました。適用したCSSは次のとおりです。

```css
/* Base Callout Styles */
[data-callout] {
  margin: 1.5em 0;
  padding: 1rem 1.25rem;
  border-left: 2px solid var(--border);
}

[data-callout-title] {
  font-weight: 500;
  font-size: 0.875rem;
  margin-bottom: 0.25rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

[data-callout-body] {
  color: var(--muted-foreground);
  font-size: 0.875rem;
}

[data-callout-body] > *:last-child {
  margin-bottom: 0;
}

/* Type-specific Styles（note, tip, warning, dangerの4種類を定義） */
[data-callout-type="note"] {
  border-left-color: hsl(199 89% 48% / 0.6);
}

[data-callout-type="note"] [data-callout-title] {
  color: hsl(199 89% 48% / 0.9);
}

[data-callout-type="warning"] {
  border-left-color: hsl(38 92% 50% / 0.6);
}

[data-callout-type="warning"] [data-callout-title] {
  color: hsl(38 92% 50% / 0.9);
}

/* tip, danger も同様に定義 */
```

背景色は使わず、左ボーダーと透明度で控えめに表現しました。

## 使い方

Markdown内で次のように記述すると、コールアウトが利用できます。

```markdown
> [!note]
> これは補足情報です。

> [!warning]
> これは注意事項です。
```

次のように表示されます。

> [!note]
> これは補足情報です。

> [!warning]
> これは注意事項です。

## 参考

<https://github.com/r4ai/remark-callout>

<https://r4ai.github.io/remark-callout/>

<https://vivliostyle.github.io/vivliostyle_doc/ja/vivliostyle-user-group-vol2/spring-raining/index.html>

<https://zenn.dev/chot/articles/7885c407aab52d>
