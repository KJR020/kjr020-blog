+++
title = 'WinSWとは'
date = '2024-08-25T17:03:17+09:00'
draft = false
tags = ['Windows']
description = 'Windows上でプロセスをサービスとして登録するツール、WinSWについて調べた。'
+++

## 経緯

Windows Server上で実行するDjangoとnginxのプロセスを、サービスとして登録したいと考えた。当初、NSSMを使用することを検討したが、セキュリティツールで弾かれた。NSSMは開発も止まっている様子なので、WinSWを使うことにした。

## 概要

WinSWはWindows Service Wrapperの略らしい。Windows上でプロセスをサービスとして登録するためのツールである。

XML形式の設定ファイルを作成し、`install`コマンドを実行することで、サービスとして登録できる。使い勝手としては手頃で良さそう。いつかまとめるかも。

## 参考

<https://github.com/winsw/winsw>

<https://kiririmode.hatenablog.jp/entry/20170407/1491490800>

<https://qiita.com/moni-hide/items/fd26fb223f2d4736cf55>

<https://www.rinsymbol.net/entry/2022/03/13/191249>
