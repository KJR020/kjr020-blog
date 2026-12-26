---
title: "音声を含む記事の操作と表示を検証する"
date: "2026-01-15T00:00:00+09:00"
draft: true
tags: [Testing]
description: "埋め込んだ音声の操作、波形、行の高さを検証するための固定fixture"
---

音声検証用の段落です。同じ文を、速さを変えて読み上げています。

<figure class="article-audio">
<figcaption>標準の速さ</figcaption>
<audio controls preload="none" src="/audio/design-system/normal-speed.mp3" aria-label="標準の速さ"></audio>
</figure>

<figure class="article-audio">
<figcaption>ゆっくり</figcaption>
<audio controls preload="none" src="/audio/design-system/slow-speed.mp3" aria-label="ゆっくり"></audio>
</figure>

<figure class="article-audio">
<figcaption>狭い画面では2行に折り返す、長い名前を付けた音声</figcaption>
<audio controls preload="none" src="/audio/design-system/normal-speed.mp3" aria-label="狭い画面では2行に折り返す、長い名前を付けた音声"></audio>
</figure>

音声の後ろに続く段落です。
