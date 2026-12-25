/**
 * @vitest-environment jsdom
 */
import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MobileMenu } from "@/components/MobileMenu";
import { localizePath } from "@/i18n/locale";

const mockNavItems = [
  { href: "/", label: "Home" },
  { href: "/posts/", label: "Posts" },
  { action: "search" as const, label: "Search" },
  { href: "https://scrapbox.io/kjr020/", label: "Scrapbox", external: true },
];

describe("MobileMenu", () => {
  describe("ハンバーガーボタン", () => {
    it("初期状態でハンバーガーアイコンが表示される", () => {
      render(<MobileMenu navItems={mockNavItems} locale="ja" />);
      const button = screen.getByRole("button", { name: /メニューを開く/ });
      expect(button).toBeInTheDocument();
    });

    it("aria-expandedが初期状態でfalse", () => {
      render(<MobileMenu navItems={mockNavItems} locale="ja" />);
      const button = screen.getByRole("button", { name: /メニューを開く/ });
      expect(button).toHaveAttribute("aria-expanded", "false");
    });

    it("クリックでメニューが開きaria-expandedがtrueになる", () => {
      render(<MobileMenu navItems={mockNavItems} locale="ja" />);
      const button = screen.getByRole("button", { name: /メニューを開く/ });

      fireEvent.click(button);

      expect(button).toHaveAttribute("aria-expanded", "true");
      expect(button).toHaveAttribute("aria-label", "メニューを閉じる");
    });

    it("localeがenの場合、開閉の状態に合わせて英語の名前が変わる", () => {
      render(<MobileMenu navItems={mockNavItems} locale="en" />);
      const button = screen.getByRole("button", { name: "Open menu" });

      fireEvent.click(button);

      expect(button).toHaveAccessibleName("Close menu");
      expect(screen.getByRole("navigation", { name: "Site" })).toBeInTheDocument();
    });

    it("再度クリックでメニューが閉じる", () => {
      render(<MobileMenu navItems={mockNavItems} locale="ja" />);
      const button = screen.getByRole("button", { name: /メニューを開く/ });

      fireEvent.click(button);
      fireEvent.click(button);

      expect(button).toHaveAttribute("aria-expanded", "false");
      expect(button).toHaveAttribute("aria-label", "メニューを開く");
    });
  });

  describe("ナビゲーションリンク", () => {
    it("メニューが閉じている状態ではナビゲーションリンクが非表示", () => {
      render(<MobileMenu navItems={mockNavItems} locale="ja" />);
      expect(screen.queryByRole("link", { name: "Home" })).not.toBeInTheDocument();
    });

    it("メニューを開くとナビゲーションリンクが表示される", () => {
      render(<MobileMenu navItems={mockNavItems} locale="ja" />);
      const button = screen.getByRole("button", { name: /メニューを開く/ });

      fireEvent.click(button);

      expect(screen.getByRole("link", { name: "Home" })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Posts" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Search" })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /Scrapbox/ })).toBeInTheDocument();
    });

    it("外部リンクにはtarget=_blankが設定される", () => {
      render(<MobileMenu navItems={mockNavItems} locale="ja" />);
      const button = screen.getByRole("button", { name: /メニューを開く/ });

      fireEvent.click(button);

      const externalLink = screen.getByRole("link", { name: /Scrapbox/ });
      expect(externalLink).toHaveAttribute("target", "_blank");
      expect(externalLink).toHaveAttribute("rel", "noopener noreferrer");
    });
  });

  describe("現在地", () => {
    it.each([
      { currentPath: "/", locale: "ja", currentLabel: "Home" },
      { currentPath: "/posts/", locale: "ja", currentLabel: "Posts" },
      { currentPath: "/posts/astro/example/", locale: "ja", currentLabel: "Posts" },
      { currentPath: "/en/", locale: "en", currentLabel: "Home" },
      { currentPath: "/en/posts/astro/example/", locale: "en", currentLabel: "Posts" },
    ] as const)("$currentPath では$currentLabelをaria-current=pageで示す", ({
      currentPath,
      locale,
      currentLabel,
    }) => {
      const navItems = [
        { href: localizePath("/", locale), label: "Home" },
        { href: localizePath("/posts/", locale), label: "Posts" },
      ];
      render(<MobileMenu navItems={navItems} currentPath={currentPath} locale={locale} />);
      fireEvent.click(screen.getByRole("button"));

      for (const label of ["Home", "Posts"]) {
        const link = screen.getByRole("link", { name: label });
        if (label === currentLabel) {
          expect(link).toHaveAttribute("aria-current", "page");
        } else {
          expect(link).not.toHaveAttribute("aria-current");
        }
      }
    });

    it("currentPathがなければどの項目も現在地にしない", () => {
      render(<MobileMenu navItems={mockNavItems} locale="ja" />);
      fireEvent.click(screen.getByRole("button", { name: /メニューを開く/ }));

      expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
    });
  });

  describe("言語を切り替えるリンク", () => {
    it("表示する文言を含む名前と、移動先の言語を支援技術に伝える", () => {
      const navItems = [
        { href: "/en/", label: "EN", accessibleName: "EN (English)", targetLocale: "en" as const },
      ];
      render(<MobileMenu navItems={navItems} currentPath="/" locale="ja" />);
      fireEvent.click(screen.getByRole("button"));

      const link = screen.getByRole("link", { name: "EN (English)" });
      expect(link).toHaveTextContent(/^EN$/);
      expect(link).toHaveAttribute("lang", "en");
      expect(link).toHaveAttribute("hreflang", "en");
    });

    it("移動先のパスに現在のパスが前方一致しても、現在地にしない", () => {
      const navItems = [
        { href: "/en/", label: "Home" },
        { href: "/", label: "日本語", targetLocale: "ja" as const },
      ];
      render(<MobileMenu navItems={navItems} currentPath="/en/" locale="en" />);
      fireEvent.click(screen.getByRole("button"));

      expect(screen.getByRole("link", { current: "page" })).toHaveAccessibleName("Home");
    });
  });

  describe("メニュー自動閉じ", () => {
    it("リンクをクリックするとメニューが閉じる", () => {
      render(<MobileMenu navItems={mockNavItems} locale="ja" />);
      const button = screen.getByRole("button", { name: /メニューを開く/ });

      fireEvent.click(button);
      const homeLink = screen.getByRole("link", { name: "Home" });
      fireEvent.click(homeLink);

      expect(button).toHaveAttribute("aria-expanded", "false");
    });

    it("Escapeキーを押すとメニューが閉じる", () => {
      render(<MobileMenu navItems={mockNavItems} locale="ja" />);
      const button = screen.getByRole("button", { name: /メニューを開く/ });

      fireEvent.click(button);
      expect(button).toHaveAttribute("aria-expanded", "true");

      fireEvent.keyDown(document, { key: "Escape" });

      expect(button).toHaveAttribute("aria-expanded", "false");
    });

    it("メニュー外をクリックするとメニューが閉じる", () => {
      render(<MobileMenu navItems={mockNavItems} locale="ja" />);
      const button = screen.getByRole("button", { name: /メニューを開く/ });

      fireEvent.click(button);
      expect(button).toHaveAttribute("aria-expanded", "true");

      fireEvent.mouseDown(document.body);

      expect(button).toHaveAttribute("aria-expanded", "false");
    });
  });
});
