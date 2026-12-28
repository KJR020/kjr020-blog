+++
title = 'Vue 3チュートリアル Step 14 スロット'
date = 2024-10-11T22:50:50+09:00
draft = false
tags = ['Vue']
description = 'Vue 3の公式チュートリアルのStep 14で学習した、親コンポーネントから子コンポーネントにコンテンツを挿入するスロットの使い方。'
+++

今回はVue 3のチュートリアルのStep 14の`slot`についてです。

<https://ja.vuejs.org/tutorial/#step-14>

## スロットとは

スロットは親コンポーネントから子コンポーネントにコンテンツを挿入するための機能です。

## スロットの使い方

子コンポーネントで`<slot>`タグを使うと、親コンポーネントからコンテンツを挿入できます。

```vue
<!-- ChildComponent.vue -->
<template>
  <!-- Fallback Content: 親コンポーネントからコンテンツが渡されなかった場合に表示されるデフォルトのコンテンツ -->
  <slot>Fallback Content</slot>
</template>
```

親コンポーネントで`<ChildComponent>`タグで囲んだ部分が、`<slot>`タグに挿入されます。

```vue
<!-- App.vue -->
<script setup>
import { ref } from 'vue'
import ChildComponent from './ChildComponent.vue'

const msg = ref("Hello, from parent!")
</script>

<template>
  <ChildComponent>
    {{ msg }}
  </ChildComponent>
</template>
```

ここまで、Vue 3のチュートリアルのStep 14の`slot`についてでした。
