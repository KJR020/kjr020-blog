+++
title = 'git merge strategyとは'
date = '2024-08-25T17:03:17+09:00'
draft = false
tags = ['Git']
description = 'マージしたときに表示される「ort」から、Gitのmerge strategyについて調べた。'
+++

## 経緯

Gitを使っていて、マージしたときに表示される`'ort' strategy`が気になった。それまであまり気にしていなかったが、調べてみた。

```bash
git merge lesson38
```

```text
Merge made by the 'ort' strategy.
 src/index.js | 23 ++++++++++++++++++-----
 1 file changed, 18 insertions(+), 5 deletions(-)
```

## merge strategyとは

マージ（`git pull`や`git merge`）を実行したときに、バックエンドで動くマージ処理の種類のことで、どれを使うかを選べるらしい。

オプションで指定もできるが、自動的に選択されるもので、`ort`がデフォルトになっている。

## 参考

<https://git-scm.com/docs/merge-strategies>

<https://www.atlassian.com/ja/git/tutorials/using-branches/merge-strategy>
