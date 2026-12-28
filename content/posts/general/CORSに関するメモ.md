+++
title = 'CORSに関するメモ'
date = '2024-08-25T17:03:17+09:00'
draft = false
tags = ['CORS']
description = 'DjangoのCORSエラーをきっかけに、オリジンとSOP（Same Origin Policy）、CORSの仕組みを調べたメモ。'
+++

## 経緯

Djangoの本番環境を構築しているとき、CORSの設定をしないと、CORSエラーが発生してコンテンツを読み込めないことがあった。CORSについてあまり理解していなかったので、調べてみた。

## 概要

CORS（Cross-Origin Resource Sharing）は、異なるオリジン間で安全にリソースを共有するための仕組みである。

通常、ブラウザでは異なるオリジン間でのリソース共有がセキュリティ上の理由から制限されている。この制約をSOP（Same Origin Policy）という。主に、APIリクエストなど、スクリプトが別のオリジンのデータを読み込むときに適用される。

<https://developer.mozilla.org/ja/docs/Web/Security/Defenses/Same-origin_policy>

### オリジンとは

そもそもオリジンについて、明確な定義を知らないと気づいた。オリジンはスキーム、ホスト、ポートの組み合わせで識別される。RFC 6454に定義されている。

```text
https://www.example.com:8080
```

上の例では、`https`がスキーム、`www.example.com`がホスト、`8080`がポートである。

### SOP（Same Origin Policy）

SOPは異なるオリジン間でのリソース共有を制限するための仕組みである。ユーザーがサインインしている別のサイトのデータを、悪意のあるサイトが読み取るといったセキュリティ上のリスクがあるため、制限されている。

外部のオリジンを信用できる場合は、CORSによって制限を解除できる。

## CORSのヘッダーを付けると何が起こるのか

ブラウザは、異なるオリジンにリクエストを送信する際に、リクエストヘッダーに`Origin`を付ける。サーバーは`Origin`を見て、リクエストを許可するかどうかを判断し、許可するオリジンをレスポンスの`Access-Control-Allow-Origin`ヘッダーに書いて返す。ブラウザはこのヘッダーを見て、レスポンスの内容をスクリプトに渡すかどうかを決める。

## 参考

<https://datatracker.ietf.org/doc/html/rfc6454>

<https://qiita.com/shun198/items/9ebf19d8fd2c412396dd>

<https://atmarkit.itmedia.co.jp/ait/articles/1311/26/news007.html>
