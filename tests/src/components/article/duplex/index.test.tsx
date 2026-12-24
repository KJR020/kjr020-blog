import { within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { mountDuplexFigures } from "@/components/article/duplex";

function figureContainer(name: string): HTMLElement {
  document.body.innerHTML = `
    <figure data-duplex-figure="${name}">
      <a href="/images/figure.svg" data-article-image-trigger><img src="/images/figure.svg" alt="静止画" /></a>
      <figcaption>図の説明</figcaption>
    </figure>
  `;
  const container = document.querySelector<HTMLElement>("[data-duplex-figure]");
  if (!container) throw new Error("テスト対象のfigureがありません");
  return container;
}

// actで包むと、描く前に差し替える実装でも描き終えた状態になるため、actを使わない設定で確かめる
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", false);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

// 描く前に差し替えると、図の高さがいったんなくなり、後ろの内容が上下に動く
it("静止画を取り除いた時点で、操作できる図を描き終えている", () => {
  const container = figureContainer("layouts");

  mountDuplexFigures([container]);

  expect(within(container).queryByAltText("静止画")).toBeNull();
  expect(within(container).queryAllByRole("radio").length).toBeGreaterThan(0);
  expect(within(container).getByText("図の説明")).toBeInTheDocument();
});

it("対応する図がない場合、静止画を残す", () => {
  const container = figureContainer("unknown");

  mountDuplexFigures([container]);

  expect(within(container).getByAltText("静止画")).toBeInTheDocument();
});
