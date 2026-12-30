+++
title = 'VS Codeのタスクについて調べた'
date = '2024-08-25T17:03:17+09:00'
draft = false
tags = ['VS Code']
description = 'コマンドラインの一連の作業を定義して呼び出せる、VS Codeのタスク機能を調べた。'
+++

## 経緯

VS Code上でTypeScriptのデバッグをしたいと思って調べた。TypeScriptをコンパイルするタスクを定義して、デバッグ前に呼び出して実行させる必要があると学んだ。タスクについてよく知らなかったため、調べてみた。

## タスクとは

VS Codeには、コマンドライン上の一連の作業をコードとして定義し、呼び出せるタスク機能があるらしい。今のところ、次のように理解している。

- `tasks.json`で定義できる
- `launch.json`に`preLaunchTask`として設定すると、デバッグ前に呼び出して実行できる

印象としてはGitHub ActionsやPower Automateと似ていると思った。細かい記法などは、調べながらであればなんとか使えそう。

## 参考

<https://code.visualstudio.com/docs/debugtest/tasks>

<https://kenpos.dev/2022-09-21-vscodeのtasks機能を使ってまとめてコマンドを実行しよう/>

<https://dev.classmethod.jp/articles/tasks-json-vscode-automation/>
