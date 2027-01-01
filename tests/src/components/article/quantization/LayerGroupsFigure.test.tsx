import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LayerGroupsFigure } from "@/components/article/quantization/LayerGroupsFigure";

function getMatrices() {
  return within(screen.getByRole("group", { name: "量子化した重み行列" }));
}

describe("LayerGroupsFigure", () => {
  it("最初は各行を64個ずつに区切り、8個ずつの例に切り替えられる", () => {
    render(<LayerGroupsFigure />);

    expect(screen.getByRole("radio", { name: "64個ずつ（実験）" })).toBeChecked();
    expect(screen.getByText("1〜64列")).toBeVisible();
    expect(screen.getByText("65〜128列")).toBeVisible();
    expect(screen.getByRole("img")).toHaveAccessibleName(/1行目はAとB、2行目はCとD/);
    expect(screen.getByRole("status")).toHaveTextContent("4,096 ÷ 64 ＝ 64グループ");

    fireEvent.click(screen.getByRole("radio", { name: "8個ずつ（例）" }));

    expect(screen.getByText("1〜8列")).toBeVisible();
    expect(screen.getByText("9〜16列")).toBeVisible();
    expect(screen.queryByText("65〜128列")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("4,096 ÷ 8 ＝ 512グループ");
  });

  it.each([
    ["Q", "4,096行 × 4,096列", "4,096 ÷ 64 ＝ 64グループ"],
    ["K", "1,024行 × 4,096列", "4,096 ÷ 64 ＝ 64グループ"],
    ["V", "1,024行 × 4,096列", "4,096 ÷ 64 ＝ 64グループ"],
    ["O", "4,096行 × 4,096列", "4,096 ÷ 64 ＝ 64グループ"],
    ["gate", "14,336行 × 4,096列", "4,096 ÷ 64 ＝ 64グループ"],
    ["up", "14,336行 × 4,096列", "4,096 ÷ 64 ＝ 64グループ"],
    ["down", "4,096行 × 14,336列", "14,336 ÷ 64 ＝ 224グループ"],
  ])("%sを選ぶと、その行列の形と1行あたりのグループ数を示す", (name, shape, calculation) => {
    render(<LayerGroupsFigure />);

    fireEvent.click(getMatrices().getByRole("radio", { name }));

    expect(screen.getByText(`${name.toLowerCase()}_proj`)).toBeVisible();
    expect(screen.getByText(shape)).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent(calculation);
  });

  it("行列を選び直さなくても、1行あたりのグループ数を行列どうしで比べられる", () => {
    render(<LayerGroupsFigure />);
    const up = getMatrices().getByRole("radio", { name: "up" });
    const down = getMatrices().getByRole("radio", { name: "down" });

    expect(up).toHaveAccessibleDescription(/1行あたり64グループ/);
    expect(down).toHaveAccessibleDescription(/1行あたり224グループ/);

    fireEvent.click(screen.getByRole("radio", { name: "8個ずつ（例）" }));

    expect(up).toHaveAccessibleDescription(/1行あたり512グループ/);
    expect(down).toHaveAccessibleDescription(/1行あたり1,792グループ/);
  });

  it.each([
    ["Q", /Q.*K.*Attention/, ["Attentionの重み", "Vの加重和"]],
    ["K", /K.*Q.*Attention/, ["Attentionの重み", "Vの加重和"]],
    ["V", /Attention.*V.*O/, ["Vの加重和"]],
    ["O", /O.*入力.*足し.*MLP/, ["＋"]],
    ["gate", /gate.*SiLU.*up/, ["SiLU", "×"]],
    ["up", /up.*SiLU.*gate/, ["×"]],
    ["down", /down.*MLPの入力.*足し/, ["＋"]],
  ])("%sを選ぶと、その出力が通る計算を強調し、支援技術にも文で説明する", (name, description, steps) => {
    const { container } = render(<LayerGroupsFigure />);
    const matrix = getMatrices().getByRole("radio", { name });

    fireEvent.click(matrix);

    expect(matrix).toHaveAccessibleDescription(description);
    const traced = container.querySelectorAll('[data-traced="true"]');
    expect(Array.from(traced, (step) => step.textContent?.trim())).toEqual(steps);
  });
});
