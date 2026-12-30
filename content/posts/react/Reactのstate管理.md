+++
title = 'Reactのstate管理'
date = '2024-08-25T17:03:17+09:00'
draft = false
tags = ['React']
description = 'Reactを学び始めて知った、stateの基本と、Context APIなどでstateをグローバルに管理する理由。'
+++

## 経緯

転職が決まり、Webエンジニアとして働くことになった。転職先ではフロントエンドとバックエンドに分かれずに開発を行うらしく、Reactの学習を始めた。その中で、stateの管理について学んだことをまとめる。

## stateとは

Reactのコンポーネントにはstateという概念がある。stateはコンポーネント内で変更される値を管理するためのものである。stateが変更されると、Reactは自動的に再レンダリングを行う。

stateは`useState`フックを使用して次のように宣言する。

```js
const [count, setCount] = useState(0);
```

stateは基本的に`const`で宣言し、値を変更するためには`setCount`関数を使用する。

ReactではUIを小さなコンポーネントに分割することが推奨されている。そのため、コンポーネント間でstateを共有するには、親コンポーネントから子コンポーネントにpropsを渡すことが一般的である。しかし、コンポーネントが多くなると、propsの受け渡しが複雑になり、stateの管理が難しくなる。

そのため、stateの値をグローバルに管理するための仕組みが存在する。Context APIやReduxなどがあるらしい。

## Context API

Context APIはReact公式で提供されている機能である。親コンポーネントからpropsを順に渡さなくても、コンポーネント間でstateを共有できる。
