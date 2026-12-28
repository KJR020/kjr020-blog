+++
title = 'SQL Serverの認証方式'
date = '2024-08-25T17:03:17+09:00'
draft = false
tags = ['SQL Server']
description = 'SQL Serverの2つの認証方式、SQL Server認証とWindows認証について調べた。'
+++

## 経緯

デプロイ先サーバーの認証情報について、聞き取りをした。その際に、SQL Serverの認証方式がどれなのか、曖昧なまま話していた。そもそも、認証方式が何種類くらいあるのかもよく分かっていなかったので、調べてみた。

## SQL Serverの認証方式の種類

大きく分けて、2つの認証方式がある。

- SQL Server認証: SQL Serverのユーザー名とパスワードを使用して認証する
- Windows認証: Windowsの資格情報を使用して認証する。Active Directoryのユーザーアカウントも使用できる

## 参考

<https://learn.microsoft.com/ja-jp/sql/relational-databases/security/choose-an-authentication-mode?view=sql-server-ver16>

<https://www.kwbtblog.com/entry/2019/10/11/030233>

<https://qiita.com/kazumatsukazu/items/d754457712963c447a50>
