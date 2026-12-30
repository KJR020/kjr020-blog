+++
title = 'Vue 3チュートリアル Step 4〜7 イベントリスナーからリストレンダリングまで'
date = '2024-09-23T06:15:58+09:00'
draft = false
tags = ['Vue']
description = 'Vue 3の公式チュートリアルのStep 4〜7で、イベントリスナー、フォームバインディング、条件付きレンダリング、リストレンダリングを復習した。'
+++

今度の案件でVue 3を使うことになった。たしか1年ほど前に少しだけ触ったことがあるが、案件に備えて公式のチュートリアルで復習する。

## イベントリスナー

チュートリアルの[Step 4](https://ja.vuejs.org/tutorial/#step-4)の内容。

- `v-on`ディレクティブを使って、イベントリスナーを追加できる
- `v-on:`は`@`に省略できる

## フォームバインディング

チュートリアルの[Step 5](https://ja.vuejs.org/tutorial/#step-5)の内容。`v-bind`と`v-on`、または`v-model`を使うと、双方向のデータバインディングができる。

いまさら気づいたが、`data`は関数として定義する必要があるらしい。オブジェクトでもよいのでは？と思ったが、`data`はコンポーネントのインスタンスごとに異なるデータを持つため、関数にする必要がある。オブジェクトで定義すると、データがコンポーネントのインスタンス間で共有されてしまう。

逆に、`methods`はオブジェクトで定義する必要がある。これはコンポーネントのインスタンス間で共有されても問題ないためか。

```vue
<script>
export default {
  data() {
    return {
      text: ''
    }
  },
  methods: {
    onInput(event) {
      this.text = event.target.value
    }
  }
}
</script>

<template>
  <input :value="text" @input="onInput">
  <p>{{ text }}</p>
</template>
```

## 条件付きレンダリング

チュートリアルの[Step 6](https://ja.vuejs.org/tutorial/#step-6)も復習した。`v-if`と`v-else`で、表示する要素を切り替えられる。

```vue
<script>
export default {
  data() {
    return {
      isVisible: true
    }
  },
  methods: {
    toggle() {
      this.isVisible = !this.isVisible
    }
  }
}
</script>

<template>
  <button @click="toggle">Toggle</button>
  <h1 v-if="isVisible">Vue is awesome!</h1>
  <h1 v-else>Oh no 😢</h1>
</template>
```

## リストレンダリング

チュートリアルの[Step 7](https://ja.vuejs.org/tutorial/#step-7)の内容。`v-for`ディレクティブを使用すると、配列を元にリストをレンダリングできる。

```vue
<ul>
  <li v-for="todo in todos" :key="todo.id">
    {{ todo.text }}
  </li>
</ul>
```

リストを変更するには、2つの方法があるらしい。

- 元の配列に要素を追加するなどして、配列を変更する
- 配列を新しい配列に置き換える

```js
// 元の配列を変更する
this.todos.push(newTodo)

// 新しい配列に置き換える
this.todos = this.todos.filter(/* ... */)
```
