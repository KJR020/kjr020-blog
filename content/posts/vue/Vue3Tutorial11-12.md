+++
title = 'Vue 3チュートリアル Step 11〜12 子コンポーネントとprops'
date = 2024-09-30T07:09:08+09:00
draft = false
tags = ['Vue']
description = 'Vue 3の公式チュートリアルのStep 11〜12で学習した、子コンポーネントの使い方と、propsで値を渡す方法。'
+++

## おさらい

Vue 3のチュートリアルを進めています。[前回](/posts/vue/vue3tutorial10/)は`watch`について学習しました。Reactでいう`useEffect`のようなもので、リアクティブな値の変化を監視して、副作用を伴う関数を実行できる機能です。

今回はチュートリアルの[Step 11](https://ja.vuejs.org/tutorial/#step-11)と[Step 12](https://ja.vuejs.org/tutorial/#step-12)をまとめて、子コンポーネントとpropsについて学習します。

## 子コンポーネント

Vueには、コンポーネントを再利用するための仕組みが用意されています。それが子コンポーネント（Child Component）です。子コンポーネントを作成して、親コンポーネントで使用できます。

実際のチュートリアルのコードを見てみます。Composition APIとSFC（Single File Component）を前提としています。

### 子コンポーネントの作成

```vue
<!-- ChildComp.vue -->
<template>
  <h2>A Child Component!</h2>
</template>
```

### 親コンポーネントでの使用

親コンポーネントの`App.vue`で子コンポーネントをimportして、template内で使用できます。

```vue
<!-- App.vue -->
<script setup>
import ChildComp from './ChildComp.vue'
</script>

<template>
  <ChildComp />
</template>
```

## props

上の例では、子コンポーネントが固定値を表示しているだけでした。「再利用する」ということを考えると、表示内容を動的に変更したくなるはずです。そこで、propsを使用すると、親コンポーネントから子コンポーネントに値を渡して利用できます。

Composition APIかつSFCの場合は、`defineProps`を使用してpropsを定義します。

```vue
<!-- ChildComp.vue -->
<script setup>
const props = defineProps({
  msg: String
})
</script>

<template>
  <h2>{{ msg || 'No props passed yet' }}</h2>
</template>
```

templateの中で`{{ msg || 'No props passed yet' }}`として、propsの値を表示しています。`msg`がない場合は、`No props passed yet`が表示されます。

親コンポーネントからpropsに値を渡すには、`v-bind`ディレクティブを使用します。

```vue
<!-- App.vue -->
<script setup>
import { ref } from 'vue'
import ChildComp from './ChildComp.vue'

const greeting = ref('Hello from Parent!')
</script>

<template>
  <ChildComp :msg="greeting" /> <!-- :msg="greeting"でpropsを渡す -->
</template>
```

### defineProps

ぱっと見、`defineProps`がimportされていないことに引っかかりました。`defineProps`はコンパイラーマクロというもので、`<script setup>`が処理される際にコンパイルされるそうです。型推論をサポートするために用意されているAPIのようです。

<https://ja.vuejs.org/api/sfc-script-setup#defineprops-defineemits>

次回は子コンポーネントから親コンポーネントにイベントを送信するemitについて学習します。
