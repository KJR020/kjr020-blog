import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enhanceArticleCodeBlocks } from "@/lib/articleCode";

function setClipboard(writeText: ReturnType<typeof vi.fn>): void {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
}

async function flushPromises(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

/** `rehypeArticleCode`がビルド時に出力する構造 */
function codeExampleHtml(code: string): string {
  return `
    <div class="article-code-example">
      <span class="article-code-language">TypeScript</span>
      <div class="code-block-wrapper"><pre data-language="ts"><code>${code}</code></pre></div>
      <p class="copy-status" data-copy-status aria-live="polite"></p>
    </div>
  `;
}

describe("enhanceArticleCodeBlocks", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    // jsdomにはResizeObserverがない。横に続きがあるかは、E2Eテストで確かめる
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
      },
    );
  });

  afterEach(() => {
    document.documentElement.removeAttribute("lang");
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("コピーボタンを追加し、押すとコードをコピーして完了を通知する", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard(writeText);
    document.body.innerHTML = codeExampleHtml("const answer = 42;");

    enhanceArticleCodeBlocks();

    const button = document.querySelector<HTMLButtonElement>(".code-block-wrapper > .copy-button");
    const status = document.querySelector<HTMLElement>("[data-copy-status]");
    expect(button).toHaveAttribute("aria-label", "コードをコピー");

    button?.click();
    await flushPromises();

    expect(writeText).toHaveBeenCalledWith("const answer = 42;");
    expect(button).toHaveClass("copied");
    expect(button).toHaveAttribute("aria-label", "コピーしました");
    expect(status).toHaveTextContent("コードをコピーしました");

    await vi.advanceTimersByTimeAsync(2000);

    expect(button).not.toHaveClass("copied");
    expect(button).toHaveAttribute("aria-label", "コードをコピー");
    expect(status).toBeEmptyDOMElement();
  });

  it("ビルド時に作られた枠・言語名・通知欄を、増やさずに使う", () => {
    document.body.innerHTML = codeExampleHtml("const answer = 42;");

    enhanceArticleCodeBlocks();

    expect(document.querySelectorAll(".article-code-example")).toHaveLength(1);
    expect(document.querySelectorAll(".article-code-language")).toHaveLength(1);
    expect(document.querySelectorAll("[data-copy-status]")).toHaveLength(1);
  });

  it("繰り返し呼んでも、コピーボタンを1つだけ追加する", () => {
    document.body.innerHTML = codeExampleHtml("const answer = 42;");

    enhanceArticleCodeBlocks();
    enhanceArticleCodeBlocks();

    expect(document.querySelectorAll(".copy-button")).toHaveLength(1);
  });

  it("指定した範囲の外にあるコードブロックには追加しない", () => {
    document.body.innerHTML = `
      <article>${codeExampleHtml("inside")}</article>
      ${codeExampleHtml("outside")}
    `;
    const article = document.querySelector("article");
    if (!article) throw new Error("テスト対象のarticleがありません");

    enhanceArticleCodeBlocks(article);

    expect(article.querySelectorAll(".copy-button")).toHaveLength(1);
    expect(document.querySelectorAll(".copy-button")).toHaveLength(1);
  });

  it("英語のページでは、コピーボタンの名前と通知を英語にする", async () => {
    document.documentElement.lang = "en";
    setClipboard(vi.fn().mockResolvedValue(undefined));
    document.body.innerHTML = codeExampleHtml("const answer = 42;");

    enhanceArticleCodeBlocks();

    const button = document.querySelector<HTMLButtonElement>(".copy-button");
    expect(button).toHaveAttribute("aria-label", "Copy code");

    button?.click();
    await flushPromises();

    expect(button).toHaveAttribute("aria-label", "Copied");
    expect(document.querySelector("[data-copy-status]")).toHaveTextContent("Code copied");
  });

  it("クリップボードへ書き込めない場合は回復可能な失敗を通知する", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("permission denied"));
    setClipboard(writeText);
    document.body.innerHTML = codeExampleHtml("pnpm test");

    enhanceArticleCodeBlocks();

    const button = document.querySelector<HTMLButtonElement>(".copy-button");
    const status = document.querySelector<HTMLElement>("[data-copy-status]");
    button?.click();
    await flushPromises();

    expect(writeText).toHaveBeenCalledWith("pnpm test");
    expect(button).toHaveAttribute("aria-label", "コピーできませんでした");
    expect(status).toHaveTextContent("コードをコピーできませんでした");
  });
});
