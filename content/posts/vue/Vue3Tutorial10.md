+++
title = 'Vue 3チュートリアル Step 10 watch'
date = 2024-09-29T14:56:37+09:00
draft = false
tags = ['Vue']
description = 'Vue 3の公式チュートリアルのStep 10で学習したwatchの動きと、ReactのuseEffectとの違い。'
+++

Vue 3の公式チュートリアルの[Step 10](https://ja.vuejs.org/tutorial/#step-10)で、`watch`について学習した内容です。

今回から文体を変えてみました。「だ・である」調より「です・ます」調の文章を書くときのほうが、「人に説明するつもりで書く」という意識が働くと感じたためです。より話し言葉に近い文体だからか、意識に差があるように感じます。

## watchについて

チュートリアルの内容を自分なりに咀嚼してまとめたものです。私の解釈が含まれているため、正確な情報は公式ドキュメントを参照してください。

- watcherはVueのリアクティブシステムの中心的な機能の1つ
- リアクティブな値の変化を監視して、副作用を伴う関数を実行できる
- `watch`関数には、監視するリアクティブな値（`ref`関数を使って定義した変数）と、値が変化したときに実行されるコールバック関数を設定する

チュートリアルではその一例として、`watch`を使用して、監視対象が変化したときにAPIからデータを取得する例を示しています。大まかな流れは次のとおりです。

1. button要素がクリックされると、リアクティブな`todoId`の値がインクリメントされる
2. `todoId`の値が変化すると、`fetchData`関数が実行される
3. `fetchData`関数内で、REST APIのエンドポイントに対してGETリクエストを送信する
4. `todoId`に対応するデータを取得して、`todoData`に格納する
5. `todoData`が変化すると、その内容が表示される

チュートリアルのコードを引用します。

```vue
<script setup>
import { ref, watch } from 'vue'

const todoId = ref(1)
const todoData = ref(null)

async function fetchData() {
  todoData.value = null
  const response = await fetch(
    `https://jsonplaceholder.typicode.com/todos/${todoId.value}`
  )
  todoData.value = await response.json()
}

fetchData()

watch(todoId, () => {
  fetchData()
})
</script>

<template>
  <p>Todo id: {{ todoId }}</p>
  <button @click="todoId++" :disabled="!todoData">Fetch Next</button>
  <p v-if="!todoData">Loading...</p>
  <pre v-else>{{ todoData }}</pre>
</template>
```

## Reactとの比較

ここまで学習した内容の理解を深めるために、Reactとの比較をしてみました。`watch`関数は、Reactで言う`useEffect`のようなものが該当すると思われます。

比較を調べようと思い、次の記事にあたりました。副作用の項で、Reactの`useEffect`とVueの`watch`の違いについて触れられていました。

<https://zenn.dev/poteboy/articles/ce47ec05498cfa>

Reactの`useEffect`とVueの`watch`は、役割としてはどちらもリアクティブな値の変化によって副作用を伴う関数をトリガーするものですが、実行されるタイミングに違いがあるようです。Reactの`useEffect`では、マウントされた時点で副作用が実行されるのに対して、Vueの`watch`では、依存するリアクティブな値が変化したときにはじめて副作用が実行されるとのことです。

Vueには`watchEffect`というAPIもあり、`watch`の代わりに使うと、`useEffect`のように副作用をすぐに実行させることもできるとのことです。

次回はチュートリアルのStep 11を学習します。
