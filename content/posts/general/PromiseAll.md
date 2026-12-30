+++
title = 'Promise.all()とは'
date = '2024-08-25T17:03:17+09:00'
draft = false
tags = ['JavaScript']
description = 'Promise.all()の構文と、渡したPromiseの結果によって戻り値がどう変わるかを調べたメモ。'
+++

## 経緯

なぜだったかは忘れたけど、`Promise.all()`について調べていた。記事にまとめておく。

## 概要

`Promise.all()`は、JavaScriptの組み込みの静的メソッドである。Promiseのiterableを入力として受け取り、1つのPromiseを返す。返されたPromiseは、渡したPromiseがすべてresolveされたときにresolveされる。

## 使い方

MDNのデモを引用すると、次のような構文になる。

```js
const promise1 = Promise.resolve(3);
const promise2 = 42;
const promise3 = new Promise((resolve, reject) => {
  setTimeout(resolve, 100, 'foo');
});

Promise.all([promise1, promise2, promise3]).then((values) =>
  console.log(values)
);
// Expected output: Array [3, 42, "foo"]
```

### パラメーター

- `iterable`: Promiseの配列など、iterableなオブジェクト

### 戻り値

戻り値は`Promise`で、渡したPromiseの結果によって次のように変わる。

- 空のiterableを渡した場合は、即座にresolveされる
- すべてのPromiseがresolveされた場合は、resolveされた値の配列でresolveされる。配列の順番は、resolveされた順番によらず、引数のPromiseの順番になる
- 1つでもrejectされた場合は、即座にrejectされる。rejectの理由は最初にrejectされたPromiseの理由になる

## 参考

<https://developer.mozilla.org/ja/docs/Web/JavaScript/Reference/Global_Objects/Promise/all>

<https://tc39.es/ecma262/multipage/control-abstraction-objects.html#sec-promise.all>
