import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ThemeToggleAnimated } from "@/components/theme/ThemeToggleAnimated";

describe("ThemeToggleAnimated", () => {
  it.each([
    { locale: "ja", name: "テーマを切り替える" },
    { locale: "en", name: "Switch theme" },
  ] as const)("localeが$localeの場合、ボタンの名前は「$name」になる", ({ locale, name }) => {
    render(<ThemeToggleAnimated locale={locale} />);

    expect(screen.getByRole("button", { name })).toBeInTheDocument();
  });
});
