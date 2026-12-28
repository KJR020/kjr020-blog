+++
title = 'Vue 3チュートリアル Step 13 emit'
date = 2024-10-01T21:36:34+09:00
draft = false
tags = ['Vue']
description = 'Vue 3の公式チュートリアルのStep 13で学習した、子コンポーネントから親コンポーネントにイベントを送るemitの使い方。'
+++

今回はVue 3のチュートリアルのStep 13の`emit`についてです。

<https://ja.vuejs.org/tutorial/#step-13>

## emitとは

emitとはVue 3の子コンポーネントからイベントを発火するための機能です。イベントを発火させ、親コンポーネントでそのイベントから処理をトリガーできます。

## emitの使い方

子コンポーネントで`defineEmits`を使って、イベントを定義します。

```vue
<!-- ChildComponent.vue -->
<script setup>
const emit = defineEmits(["response"])

// 第一引数はイベント名、第二引数はイベントリスナーに渡す値
emit("response", "Hello, from child!")
</script>
```

子コンポーネントで定義したイベントを親コンポーネントで受け取るには、`v-on`ディレクティブを使います。

```vue
<!-- App.vue -->
<script setup>
import { ref } from 'vue'
import ChildComponent from './ChildComponent.vue'

const childMsg = ref("") // 子コンポーネントからのメッセージを保持するリアクティブな変数
</script>

<template>
  <ChildComponent @response="(msg) => childMsg = msg" />
  <p>{{ childMsg }}</p>
</template>
```

次回はVue 3のチュートリアルのStep 14の`slot`についてです。
