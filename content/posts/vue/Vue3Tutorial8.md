+++
title = 'Vue 3チュートリアル Step 8 算出プロパティ'
date = '2024-09-26T07:02:19+09:00'
draft = false
tags = ['Vue']
description = 'Vue 3の公式チュートリアルのStep 8で復習した算出プロパティと、dataを関数として定義する理由。'
+++

Vue 3の公式チュートリアルのStep 8を復習した。

<https://ja.vuejs.org/tutorial/#step-8>

## 算出プロパティ

算出プロパティ（Computed Property）は、メソッドの戻り値がキャッシュされ、依存する値が変わったときに再計算される。Reactでいうところの`useMemo`のようなもの。

```js
let id = 0

export default {
  data() {
    return {
      newTodo: '',
      hideCompleted: false,
      todos: [
        { id: id++, text: 'Learn HTML', done: true },
        { id: id++, text: 'Learn JavaScript', done: true },
        { id: id++, text: 'Learn Vue', done: false }
      ]
    }
  },
  computed: {
    filteredTodos() {
      return this.hideCompleted
        ? this.todos.filter((t) => !t.done)
        : this.todos
    }
  },
  methods: {
    addTodo() {
      this.todos.push({ id: id++, text: this.newTodo, done: false });
      this.newTodo = '';
    },
    removeTodo(todo) {
      this.todos = this.todos.filter((t) => t !== todo);
    }
  }
}
```

## コンポーネントの定義

チュートリアルのコードを見て、exportしているのがVueコンポーネントのオブジェクトであるということに今更気づいた。

### data

はじめは`data`の部分について「なぜオブジェクトキーのように見えないか」と疑問に思ったが、これは`data`オプションが関数として定義されるためだった。

Vueでは、`data`はオブジェクトではなく関数として定義する必要がある。各コンポーネントのインスタンスごとに異なるデータを持てるようにするためらしい。そのため、オブジェクトリテラルのようには見えないが、実際には関数が定義され、戻り値としてオブジェクトを返している。

### methodsとcomputed

一方で、`methods`や`computed`はオブジェクトのプロパティとして定義されている。

- `methods`: コンポーネントで使用する関数をプロパティとして定義し、イベントハンドリングや状態の変更を行う
- `computed`: 依存するデータが変更された場合にのみ再計算され、結果がキャッシュされる
