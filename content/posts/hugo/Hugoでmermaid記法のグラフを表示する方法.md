+++
title = 'Hugoでmermaid記法のグラフを表示する方法'
date = 2024-10-25T20:46:35+09:00
draft = false
tags = ['Hugo', 'Mermaid']
description = 'Hugoのcode block render hookを使って、記事に書いたMermaid記法のグラフを表示する手順をまとめました。'
+++

唐突ですが、このブログはHugoで作成しています（2026年1月に[Astroへ移管しました](/posts/astro/ブログをastroに移管してみた/)）。記事の中でMermaid記法でグラフを表示したいと思ったため、方法を調べて設定しました。せっかくなので、設定する際に調べた内容を書いておきます。

まず検索すると、公式ドキュメントがヒットしました。それに従って設定をしていきます。

<https://gohugo.io/content-management/diagrams/#mermaid-diagrams>

## 設定方法

Hugoはデフォルトでは、Mermaid記法のグラフ表示をサポートしていません。ですが、公式ドキュメントに記載がありました。code block render hookを使えば良いとのことです。親切に手順が書いてあるので、code block render hookが何か理解していなくても設定できました。

### 1. code block render hookの作成

Hugoのテーマに`layouts/_default/_markup/render-codeblock-mermaid.html`を作成します。

```html
<pre class="mermaid">
  {{- .Inner | safeHTML }}
</pre>
{{ .Page.Store.Set "hasMermaid" true }}
```

はじめはファイル名を`render_code_mermaid.html`と間違えていたため、設定が反映されませんでした。調べたところ、Hugoは`render-codeblock-xxx.html`という形式のファイル名でcode block render hookを認識しているようです。なので、`render-codeblock-mermaid.html`というファイル名を間違えると、設定が反映されません。要注意です。

詳しくは[公式ドキュメントのcode block render hookのページ](https://gohugo.io/render-hooks/code-blocks/#examples)を参照してください。

> Although you can use one template with conditional logic to control the behavior on a per-language basis, you can also create language-specific templates.
>
> ```text
> layouts/
> └── _default/
>     └── _markup/
>         ├── render-codeblock-mermaid.html
>         ├── render-codeblock-python.html
>         └── render-codeblock.html
> ```

### 2. Mermaidのスクリプトを読み込む

あとは、Mermaidのコードブロックを含んだページにMermaidのスクリプトを読み込むように設定します。テーマの`layouts/_default/baseof.html`の末尾（`</body>`の前）に次のようなスニペットを記述します。

```html
{{ if .Store.Get "hasMermaid" }}
  <script type="module">
    import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid/dist/mermaid.esm.min.mjs';
    mermaid.initialize({ startOnLoad: true });
  </script>
{{ end }}
```

実際には、最終的にレンダリングされたHTMLでスニペットが読み込まれていれば良いので、本文より後ろに出力されるテンプレートなら、どこに記述しても良いと思います。`layouts/partials/head.html`のように本文より先に処理されるテンプレートでは、`hasMermaid`がまだ設定されておらず、スニペットが読み込まれないことがあります。

### 3. Mermaid記法をMarkdownで記述

こんな感じで記述します。

````markdown
```mermaid
sequenceDiagram
    participant Alice
    participant Bob
    Alice->>John: Hello John, how are you?
    loop Healthcheck
        John->>John: Fight against hypochondria
    end
    Note right of John: Rational thoughts <br/>prevail!
    John-->>Alice: Great!
    John->>Bob: How about you?
    Bob-->>John: Jolly good!
```
````

次のように表示されます。

```mermaid
sequenceDiagram
    participant Alice
    participant Bob
    Alice->>John: Hello John, how are you?
    loop Healthcheck
        John->>John: Fight against hypochondria
    end
    Note right of John: Rational thoughts <br/>prevail!
    John-->>Alice: Great!
    John->>Bob: How about you?
    Bob-->>John: Jolly good!
```

## 余談

Mermaidのコードブロックはグラフとして描画されるので、Mermaidの記述をどうやって書こうか迷いましたが、コードブロックをネストさせて、内側のコードブロックに記述することで表示できました。はじめはその発想がなかったので、調べてみて方法が分かったとき、「その手があったか」と目から鱗でした。
