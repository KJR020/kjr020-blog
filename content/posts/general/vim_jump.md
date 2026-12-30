+++
title = 'Vimのジャンプ'
date = '2024-08-25T17:03:17+09:00'
draft = false
tags = ['Vim']
description = 'Vimでジャンプ前の位置に戻るctrl + oとctrl + iの覚え方と、ジャンプリストとチェンジリストの使い方。'
+++

## 経緯

ジャンプして戻るためのコマンドを、いつも覚えられない。`ctrl + o`や`ctrl + i`というキーバインドが操作に紐づくイメージがなかったため、詳しく調べて定着させようと思った。

## コマンド

- `ctrl + o`: ジャンプ前の位置に戻る
- `ctrl + i`: 取り消したジャンプ操作を再実行する

これらの覚え方をChatGPTに考えてもらったところ、`o`は「Older Position」、`i`は「Incoming Position」と覚えると良いと教えてくれた。なるほど、これなら覚えられそうだ。

## ジャンプリスト

GitHub Copilot Chatに聞いてみたら、`ctrl + o`や`ctrl + i`はジャンプリストを参照しているという補足情報をもらい、ジャンプリストなるものが存在すると知った。`:jumps`コマンドで確認できる。

## チェンジリスト

変更した位置は、ジャンプリストとは別に、チェンジリストに記録されるらしい。これは便利な機能だと思った。

`:changes`で表示できる。`g;`で前の変更位置に戻り、`g,`でやり直せる。

## 参考

<https://vim-jp.org/vimdoc-ja/motion.html#jump-motions>

<https://baubaubau.hatenablog.com/entry/2020/09/19/203537>
