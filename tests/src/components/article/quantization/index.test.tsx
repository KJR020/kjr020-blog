import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { mountQuantizationFigures } from "@/components/article/quantization";

function mountNamedFigure(name: string) {
  const { container } = render(
    <div data-quantization-figure={name}>
      <figure>
        <a data-article-image-trigger="" href="/figure.svg">
          <img alt="静止画" src="/figure.svg" />
        </a>
        <figcaption>図の説明</figcaption>
      </figure>
    </div>,
  );
  const figures = container.querySelectorAll<HTMLElement>("[data-quantization-figure]");
  act(() => mountQuantizationFigures(figures));
}

describe(mountQuantizationFigures, () => {
  it.each([
    ["rounding", "slider", "ビット数"],
    ["layer-groups", "radio", "64個ずつ（実験）"],
  ])("%sの静止画を操作できる図に置き換え、図の説明は残す", (figure, role, name) => {
    mountNamedFigure(figure);

    expect(screen.getByRole(role, { name })).toBeInTheDocument();
    expect(screen.queryByAltText("静止画")).toBeNull();
    expect(screen.getByText("図の説明")).toBeVisible();
  });

  it("対応する図がない名前の場合、静止画のまま表示する", () => {
    mountNamedFigure("unknown");

    expect(screen.getByAltText("静止画")).toBeVisible();
  });
});
