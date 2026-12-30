+++
title = 'JSON.stringify()でのオブジェクト比較について'
date = 2024-10-10T21:32:15+09:00
draft = false
tags = ['JavaScript']
description = 'JSON.stringify()を使ってオブジェクトを比較しているコードに出会ったので、使われる理由と問題点を調べました。'
+++

## 経緯

業務で、`JSON.stringify()`を使ってオブジェクトを比較しているコードに出会いました。「なぜわざわざ`JSON.stringify()`を使ってオブジェクトを比較するのか？」と気になったので、調べてみました。

調べてみると、次の記事にあたりました。

<https://qiita.com/kaeru333/items/eec2b2c204c61cc5e484>

この記事の参考元をたどると、次のJavaScript.infoの記事に行き着いたので、そちらを読んでみました。

<https://ja.javascript.info/object-copy>

## オブジェクト比較におけるJSON.stringify()の役割

JavaScriptでは、オブジェクトを比較する際、参照されているメモリアドレスを比較するため、たとえ値が同じでも異なるオブジェクトとして扱われます。具体的には、次のようなコードでは`false`が返されます。

```js
const obj1 = { a: 1 };
const obj2 = { a: 1 };

console.log(obj1 === obj2); // false
```

このため、オブジェクトの比較を行う際に、`JSON.stringify()`を使ってオブジェクトを文字列に変換し、その文字列同士を比較するという方法がよく使われるようです。

## JSON.stringify()を使う際の問題点

ただ、この方法には問題があるようで、次の記事で指摘されていました。`JSON.stringify()`をオブジェクトの比較に使うのは、あまり推奨されない方法ということです。

<https://qiita.com/8x9/items/218e24b7e6eea2446beb>

いくつかの理由があるようですが、特に大きな問題は、オブジェクトのプロパティの順番が変わる可能性があることだと私は理解しました。例えば、次のような場合です。

```js
const obj1 = { a: 1, b: 2 };
const obj2 = { b: 2, a: 1 };

console.log(JSON.stringify(obj1) === JSON.stringify(obj2)); // false
```

この例では、`obj1`と`obj2`は同じ値を持っていますが、プロパティの順番が異なるため、`JSON.stringify()`では同一として扱われません。

## 他の手段について

代替の方法として、`lodash`の`isEqual`メソッドを使う方法が良さそうです。また今後追記したいと思います。
