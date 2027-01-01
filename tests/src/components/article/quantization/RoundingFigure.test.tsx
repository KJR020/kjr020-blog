import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RoundingFigure } from "@/components/article/quantization/RoundingFigure";

describe("RoundingFigure", () => {
  it("最初は、記事の表と同じ4ビットの状態を示す", () => {
    render(<RoundingFigure />);

    expect(screen.getByRole("slider", { name: "ビット数" })).toHaveAttribute(
      "aria-valuetext",
      "4ビット",
    );
    expect(screen.getByText("重み 0.12")).toBeVisible();
    expect(screen.getByText(/重み0\.12.*8番.*0\.10/)).toBeVisible();
  });

  it("つまみで2ビットを選ぶと、2ビットに丸めたときの説明に変わる", () => {
    render(<RoundingFigure />);

    fireEvent.change(screen.getByRole("slider", { name: "ビット数" }), { target: { value: "2" } });

    expect(screen.getByText(/重み0\.12.*2番.*0\.20/)).toBeVisible();
  });
});
