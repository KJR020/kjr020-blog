+++
title = 'ValueObjectとは'
date = '2024-08-29T07:43:34+09:00'
draft = false
tags = ['DDD']
description = 'バリューオブジェクトの理解が曖昧だったので、WikipediaとMartin Fowler氏の説明を読んで確認し直した。'
+++

## 経緯

[良いコード／悪いコードで学ぶ設計入門の感想と注意点](https://zenn.dev/339/articles/e3c174fdcc083e)という記事を読んでいて、バリューオブジェクトの理解が曖昧だなと思ったので、再確認する。

記事によると、基本的にはくまぎさんの書いたWikipediaの翻訳を信じたら良いらしい。確かに、くまぎさんの書いたWikipediaなら信頼できそうだなと思った。

## 調べてみる

Wikipediaの参考文献も見てみる。第一参考文献にあるMartin Fowler氏の説明を読む。

> Fowler, Martin (2003年). “Value Object”. Catalog of Patterns of Enterprise Application Architecture. Martin Fowler (martinfowler.com). 2011年7月17日閲覧。

Martin Fowler氏のサイトでは次のように説明されている。

> Value Object
>
> A small simple object, like money or a date range, whose equality isn't based on identity.
>
> With object systems of various kinds, I've found it useful to distinguish between reference objects and Value Objects. Of the two a Value Object is usually the smaller; it's similar to the primitive types present in many languages that aren't purely object-oriented.

## 自分の理解

ValueObjectは小さなシンプルなオブジェクトで、その等価性は同一性に基づくものではない。

ここで言うidentityは同一性のことで、メモリの位置や識別子がそれにあたる。等価性を満たすのに、必ずしも同一性を持つ必要がない。

DDDでも使われる概念の1つで、ドメインモデルを表現するために使われるらしい。

## 参考

<https://ja.wikipedia.org/wiki/Value_object>

<https://martinfowler.com/eaaCatalog/valueObject.html>
