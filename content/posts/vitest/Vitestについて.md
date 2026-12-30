+++
title = 'Vitestについて'
date = 2024-10-12T22:20:17+09:00
draft = false
tags = ['Vitest']
description = '業務で使うことになったVitestについて、登場した理由と特徴、インストール方法、基本的なテストの書き方を調べました。'
+++

## 経緯

最近、業務でフロントエンドの開発タスクを担当することになりました。テスティングフレームワークとしてVitestが採用されているということで、キャッチアップのためにVitestについて調べてみました。

フロントエンドの開発自体まったくの初心者なので、JestやVitestの名前は聞いたことがある程度で、実際に使ったことはありません。なので、今回は概要から調べてみました。

## Vitestとは

まずは公式サイトを読んでみます。

<https://vitest.dev/>

Vite-nativeということで、Viteと併せて使うテスティングフレームワークのようです。

## Why Vitest? を読む

「ライブラリやフレームワークを効果的に使用するためには、思想を理解するべきだ」という話を聞いたことがあります。これは確かにそうだなと思うので、私もそれに倣いたいと思います。さしあたって、公式ドキュメントのWhy Vitest?のページを読んでみます。

<https://vitest.dev/guide/why.html>

最初の見出しは「The Need for a Vite Native Test Runner」です。

## 疑問点

そもそもフロントエンドのテストの全容について分かっていません。

Vitestは何を解決するために登場したのでしょうか。それはViteとの統合に最適化するためです。では、そもそもなぜViteがテストに必要となるのでしょうか。Viteは開発サーバーを動作させるデバッグ環境という認識でした。なぜViteがフロントエンドのテストに使用されるのかを調べます。

調べてみると、フロントエンドのテストにはブラウザの機能に依存するものがあり、そのため従来はブラウザ機能のモックを用意する必要がありました。Jest + jsdomやKarma、Puppeteerといった環境でテストされていたようです。

## Why Vitest? の要約

公式ドキュメントによると、Vitestは「Viteの開発体験をそのままテストにも活かせる」ことを主眼に設計されています。

従来のテストランナー（JestやKarma等）は、Viteの高速なモジュールバンドルやHMR（Hot Module Replacement）などの恩恵を受けられませんでした。VitestはViteのネイティブテストランナーとして、次のような現代的な開発体験を提供します。

- 高速なテスト実行
- Viteの設定・プラグインをそのまま活用
- TypeScript・ESMサポート
- ウォッチモードやインタラクティブなデバッグ

## Vitestの特徴

- Viteとのシームレスな統合: Viteの設定やプラグインがそのまま使える
- 高速なテスト実行: Viteのキャッシュ・バンドル技術を活用
- TypeScript/ESMサポート: モダンなJS/TS環境に最適
- 柔軟なAPI: Jest互換APIで移行も簡単
- 豊富なレポート出力: CLIやHTMLレポートも

## デメリット・注意点

- Vite非対応プロジェクトでは導入メリットが薄い
- Jestエコシステムの一部（古いプラグイン等）が使えない場合がある
- 新しめのツールなので、情報量はJest等より少ない

## インストール方法

```bash
npm install -D vitest
```

Viteプロジェクトなら、すぐに使えます。設定例は次のとおりです（`vite.config.ts`の抜粋）。

```typescript
import { defineConfig } from 'vite';
import { type UserConfigExport } from 'vitest/config';

/**
 * Vite + Vitest 設定例
 * @returns {UserConfigExport} 設定オブジェクト
 */
export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
  },
} as UserConfigExport);
```

## 基本的なテストコード例

テスト対象の関数（`src/utils/sum.ts`）です。

```typescript
/**
 * 2つの数値を加算する関数
 * @param {number} a - 加算する値1
 * @param {number} b - 加算する値2
 * @returns {number} 合計値
 */
export const sum = (a: number, b: number): number => a + b;
```

この関数のテスト（`src/utils/sum.test.ts`）です。

```typescript
import { describe, it, expect } from 'vitest';
import { sum } from './sum';

describe('sum 関数のテスト', () => {
  it('1 + 2 = 3 になる', () => {
    expect(sum(1, 2)).toBe(3);
  });
  it('負の値にも対応', () => {
    expect(sum(-1, 2)).toBe(1);
  });
});
```

## まとめ・感想

Vitestは、Viteユーザーにとって非常に親和性が高く、セットアップも簡単です。TypeScriptやESMの環境でもストレスなく使え、Jest互換APIなので移行も容易です。
