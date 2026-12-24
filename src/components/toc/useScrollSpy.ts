import { useEffect, useState } from "react";
import type { UseScrollSpyReturn } from "./types";

/** 見出しがこの位置より上へ来たら、その節を読んでいるとみなす（画面の高さに対する割合） */
const READING_LINE_RATIO = 0.2;

/** 目次から移動した見出しはHeaderの下で止まる。低い画面でも、その位置を読み取り線より上に含める */
const MIN_READING_LINE = 120;

/**
 * スクロール位置から、いま読んでいる節の見出しを求めるフック
 *
 * 見出しが画面へ入った通知では判定しない。一度に遠くへ移動すると見出しが画面を通らず、
 * 通知が届かないまま前の節が残るため、スクロールのたびに位置から求め直す。
 * @param headingIds 対象の見出し要素のID配列（記事内の順）
 * @returns 現在アクティブな見出しのID
 */
export function useScrollSpy(headingIds: string[]): UseScrollSpyReturn {
  const [activeId, setActiveId] = useState<string | null>(headingIds[0] ?? null);
  // 呼び出し側は描画のたびに新しい配列を渡すため、内容が同じならリスナーを張り直さない
  const headingKey = headingIds.join("\n");

  useEffect(() => {
    if (headingKey === "") {
      return;
    }

    const ids = headingKey.split("\n");

    const updateActiveHeading = () => {
      const viewportBottom = Math.ceil(window.scrollY + window.innerHeight);
      const isAtPageEnd =
        window.scrollY > 0 && viewportBottom >= document.documentElement.scrollHeight - 1;
      // 最後の節が短いと、見出しが読み取り線へ届く前にページの末尾へ達する
      if (isAtPageEnd) {
        setActiveId(ids[ids.length - 1]);
        return;
      }

      const readingLine = Math.max(MIN_READING_LINE, window.innerHeight * READING_LINE_RATIO);
      const passedId = ids.findLast((id) => {
        const heading = document.getElementById(id);
        return heading !== null && heading.getBoundingClientRect().top <= readingLine;
      });
      setActiveId(passedId ?? ids[0]);
    };

    updateActiveHeading();
    window.addEventListener("scroll", updateActiveHeading, { passive: true });
    window.addEventListener("resize", updateActiveHeading);

    return () => {
      window.removeEventListener("scroll", updateActiveHeading);
      window.removeEventListener("resize", updateActiveHeading);
    };
  }, [headingKey]);

  return { activeId };
}
