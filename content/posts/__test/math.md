---
title: "数式を含む記事の表示を検証する"
date: "2026-01-15T00:00:00+09:00"
draft: true
tags: [Testing]
description: "数式の大きさ、位置、横のスクロールを検証するための固定fixture"
---

数式検証用の段落です。決定係数$R_i^2$は、説明変数$x_i$を残りの変数で予測したときの当てはまりを表します。

## 独立した行の式

分散拡大要因は、次の式で求めます。

$$\mathrm{VIF}_i = \frac{1}{1 - R_i^2}$$

複数行で書いた式も、同じ位置から始めます。

$$
\text{適合率} = \frac{\text{正しく検出した数}}{\text{検出した数}}
$$

## 画面に収まらない式

$$
\log L(\mu, \sigma^2) = -\frac{n}{2} \log(2\pi) - \frac{n}{2} \log \sigma^2 - \frac{1}{2\sigma^2} \sum_{i=1}^{n} (x_i - \mu)^2 + \log \prod_{j=1}^{m} \int_{-\infty}^{\infty} p(x_j \mid \theta) \, p(\theta) \, d\theta
$$

式の後ろに続く段落です。

## 式番号

$$
\begin{equation}
y = \beta_0 + \beta_1 x
\end{equation}
$$

脚注の中にも、番号の付いた式を書けます[^formula]。

$$
\begin{equation}
y = \beta_0 + \beta_1 x_1 + \beta_2 x_2 + \beta_3 x_3 + \beta_4 x_4 + \beta_5 x_5 + \varepsilon
\end{equation}
$$

## 文の途中の長い式

説明変数は、$(x_1, x_2, x_3, x_4, x_5, x_6, x_7, x_8, x_9, x_{10}, x_{11}, x_{12})$とまとめて書きます。

## 画像の説明

![テスト画像](/images/kuri_photo.png)
*列`x`の変数$x_i$の分布。出典は[テスト用のページ](https://example.com/)*

## 箇条書きと金額

- 箇条書きの中の式も、枠の中だけを動かします

  $$\sqrt{\frac{1}{n} \sum_{i=1}^{n} (x_i - \bar{x})^2}$$

- 入力は\$5、出力は\$25です

[^formula]: 比率$\frac{1}{2}$を使う式です

    $$
    \begin{equation}
    z = \frac{1}{2} y
    \end{equation}
    $$
