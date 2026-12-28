+++
title = 'Cookieとは'
date = '2024-08-25T17:03:17+09:00'
draft = false
tags = ["Cookie", "Web", "HTTP"]
description = 'Cookieの仕組みと、セッションCookieとパーシステントCookieの違いを調べた。'
+++

## 経緯

技術面接でどのようなことを聞かれるのかが気になり、Cookieについて十分に理解していなかったことに気づいた。

調べる前の理解は「サーバーとブラウザで通信したセッションに関する情報を記録し、再度アクセスしたときに状態を復帰できるように保存する仕組み」だった。合っているのか、調べてみた。

## Cookieとは

理解はおおよそ合っていた。Cookieは、ユーザーがウェブサイトにアクセスしたときにブラウザへ送られてくるテキストデータで、HTTP Cookieとも呼ばれるらしい。アクセスしたときの情報を保存しておき、再度アクセスしたときに状態を復元できる。

Edgeでは次の場所に保存されている。

```text
C:\Users\<ユーザー名>\AppData\Local\Microsoft\Edge\User Data\Default\Network\Cookies
```

## Cookieの種類

セッションCookieとパーシステントCookieがあるらしい。

- セッションCookie: 一時的なもので、ブラウザを閉じると削除される
- パーシステントCookie: 有効期限が設定されていて、期限まではデバイスに残る

## 参考

<https://zenn.dev/hidebon0630/articles/75022374e28cdf>

<https://policies.google.com/technologies/cookies?hl=ja>

<https://learn.microsoft.com/ja-jp/microsoft-edge/devtools/storage/cookies>
