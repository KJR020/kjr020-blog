+++
title = 'Vue 3チュートリアル Step 9 ライフサイクルとテンプレート参照'
date = '2024-09-27T07:43:52+09:00'
draft = false
tags = ['Vue']
description = 'Vue 3の公式チュートリアルのStep 9で、onMountedを例にライフサイクルフックとテンプレート参照を学習した。'
+++

今回のチュートリアルではライフサイクルフックとテンプレート参照について学習した。

<https://ja.vuejs.org/tutorial/#step-9>

## ライフサイクルフック

ライフサイクルフックではコンポーネントのライフサイクル（生成から削除されるまで）のイベントに応じて実行するコールバック関数を設定できる。チュートリアルでは`onMounted`を例に学習した。

```vue
<script setup>
import { onMounted, ref } from 'vue'

const pElementRef = ref(null)

onMounted(() => {
  pElementRef.value.textContent = "Mounted!"
})
</script>

<template>
  <p ref="pElementRef">Hello</p>
</template>
```

## 所感

前回まではOptions APIのスタイルでチュートリアルを進めていたが、今回からComposition APIのスタイルで進めるようにした。

というか、そもそもVueにはOptions APIとComposition APIがあることを知らなかった。ここまで学習してやっと気づいた。

昔Vueを触ったときには、Options APIとComposition APIの存在を知らず、雰囲気で書いていた。そのため、2つのAPIスタイルを混ぜてしまい、エラーが出まくってよく混乱していた。

Vue 2系ではOptions APIのスタイルのみだったが、Vue 3系でComposition APIのスタイルが追加されたらしい。どうやらReactのスタイルに影響を受けているっぽい。

追記: Vue 3のComposition APIはReactのHooksに影響を受けているらしい。実際、Vueの開発者のEvan You氏が、ReactのHooksに影響を受けていることをTwitter上で公言していたことを知った。
