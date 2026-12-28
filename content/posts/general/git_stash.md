+++
title = 'git stashで退避した変更を戻す方法'
date = '2024-08-25T17:03:17+09:00'
draft = false
tags = ['Git']
description = 'git stash applyとgit stash popの違いを調べたメモ。'
+++

## 経緯

コマンドラインから`git stash`しようとしたが、使い方を忘れてしまっていた。ちゃんと覚えていなかったので、調べてみた。

## applyとpopの違い

`git stash`で退避した変更を再び反映するには、2種類の方法がある。

```bash
git stash apply # 変更を適用し、stashリストに残す
git stash pop   # 変更を適用し、stashリストから削除する
```
