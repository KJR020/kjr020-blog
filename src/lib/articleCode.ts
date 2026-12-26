import { documentLocale } from "@/i18n/locale";
import { messages } from "@/i18n/messages";
import { addScrollHint } from "@/lib/scrollHints";

const copyIcon = `
  <svg class="icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
  </svg>
`;

const copiedIcon = `
  <svg class="icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polyline points="20 6 9 17 4 12"></polyline>
  </svg>
`;

/** 表示しているページの言語で書いた、コードブロックの文言を返す */
function codeBlockText() {
  return messages[documentLocale()].article;
}

function createCopyButton(): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "copy-button";
  button.setAttribute("aria-label", codeBlockText().copyCode);
  button.innerHTML = copyIcon;
  return button;
}

function resetCopyButton(button: HTMLButtonElement, status: HTMLElement): void {
  button.classList.remove("copied");
  button.setAttribute("aria-label", codeBlockText().copyCode);
  button.innerHTML = copyIcon;
  status.textContent = "";
}

function bindCopyAction(button: HTMLButtonElement, pre: HTMLPreElement, status: HTMLElement): void {
  button.addEventListener("click", async () => {
    const code = pre.querySelector("code")?.textContent ?? pre.textContent ?? "";

    try {
      await navigator.clipboard.writeText(code);
    } catch {
      button.setAttribute("aria-label", codeBlockText().copyFailed);
      status.textContent = codeBlockText().codeCopyFailed;
      return;
    }

    button.classList.add("copied");
    button.setAttribute("aria-label", codeBlockText().copied);
    button.innerHTML = copiedIcon;
    status.textContent = codeBlockText().codeCopied;

    window.setTimeout(() => resetCopyButton(button, status), 2000);
  });
}

function enhanceCodeBlock(example: HTMLElement): void {
  const frame = example.querySelector(".code-block-wrapper");
  const pre = frame?.querySelector("pre");
  const status = example.querySelector<HTMLElement>("[data-copy-status]");
  if (!frame || !pre || !status || frame.querySelector(".copy-button")) return;

  const button = createCopyButton();
  frame.append(button);
  bindCopyAction(button, pre, status);
  addScrollHint(pre);
}

/**
 * 記事内のコードブロックへ、コピーボタンと、横に続きがあることを示す線を追加する。
 *
 * 言語名と枠は`rehypeArticleCode`がビルド時に作る。どちらも枠の上と余白に重ねるため、追加しても後ろの内容は動かない。
 * 追加済みのブロックには何もしないため、同じ要素に対して繰り返し呼べる。
 */
export function enhanceArticleCodeBlocks(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>(".article-code-example").forEach(enhanceCodeBlock);
}
