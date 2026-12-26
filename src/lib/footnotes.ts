import { documentLocale } from "@/i18n/locale";
import { messages } from "@/i18n/messages";

const FOOTNOTE_REFERENCE_SELECTOR = ".prose [data-footnote-ref]";
const FOOTNOTE_BACK_REFERENCE_SELECTOR = ".prose [data-footnote-backref]";

const VIEWPORT_MARGIN = 16;
const REFERENCE_GAP = 8;

/** プレビューを参照の下の中央に置く。横は画面の余白の内側に収め、下に収まらないときは参照の上に置く。 */
function placePreview(reference: HTMLElement, preview: HTMLElement): void {
  const { left, width, top, bottom } = reference.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  const { offsetWidth, offsetHeight } = preview;

  const centered = left + (width - offsetWidth) / 2;
  const rightmost = clientWidth - VIEWPORT_MARGIN - offsetWidth;
  preview.style.left = `${Math.max(VIEWPORT_MARGIN, Math.min(centered, rightmost))}px`;

  const below = bottom + REFERENCE_GAP;
  const above = top - REFERENCE_GAP - offsetHeight;
  const fitsBelow = below + offsetHeight <= clientHeight - VIEWPORT_MARGIN;
  preview.style.top = `${fitsBelow || above < VIEWPORT_MARGIN ? below : above}px`;
}

/**
 * 参照にポインターかフォーカスがある間だけ、プレビューを開く。
 *
 * 横にスクロールする表の中では、はみ出した部分が切り取られ、閉じていても表の幅を押し広げる。
 * popoverにして、開いている間だけ、どの枠にも切られない最前面に置く。
 */
function openPreviewOnDemand(wrapper: HTMLElement, reference: HTMLElement, preview: HTMLElement) {
  preview.setAttribute("popover", "manual");
  // 対応しないブラウザでは開かない。番号のリンクから注へ移動できる
  if (typeof preview.togglePopover !== "function") return;
  const place = () => placePreview(reference, preview);

  const open = () => {
    preview.togglePopover(true);
    place();
    // 表の中のスクロールは伝播しないため、captureで受け取る
    document.addEventListener("scroll", place, { capture: true, passive: true });
    window.addEventListener("resize", place);
  };
  const close = () => {
    if (wrapper.matches(":hover, :focus-within")) return;
    preview.togglePopover(false);
    document.removeEventListener("scroll", place, { capture: true });
    window.removeEventListener("resize", place);
  };

  for (const type of ["pointerenter", "focusin"]) wrapper.addEventListener(type, open);
  for (const type of ["pointerleave", "focusout"]) wrapper.addEventListener(type, close);
}

/**
 * プレビューに見せる数式。式番号は、本文の式と一緒に数えられて続く番号をずらすので外す。
 * MathMLは、隠れているプレビューを説明として読むときに見た目用の文字と重なるので、文字だけをaria-labelへ移す。
 */
function copyFormula(source: Element): Element {
  const formula = document.importNode(source, true);
  const symbols = [...formula.querySelectorAll("mi, mn, mo, mtext")];
  formula.setAttribute("role", "math");
  formula.setAttribute("aria-label", symbols.map(({ textContent }) => textContent).join(" "));
  formula.querySelectorAll(".katex-mathml, .katex-tag").forEach((part) => {
    part.remove();
  });
  return formula;
}

/** プレビューに見せる脚注の内容。数式は形を保って写し、ほかの要素は文字だけにする。 */
function copyPreviewContent(source: Node): Node[] {
  return [...source.childNodes].flatMap((node) => {
    if (!(node instanceof Element)) return node.cloneNode();
    if (node.matches("[data-footnote-backref]")) return [];
    return node.matches(".katex") ? copyFormula(node) : copyPreviewContent(node);
  });
}

/**
 * GFM脚注へ参照プレビューと正確な復帰位置を追加する。
 */
export function enhanceFootnotes(root: ParentNode = document): void {
  const references = root.querySelectorAll<HTMLAnchorElement>(FOOTNOTE_REFERENCE_SELECTOR);

  references.forEach((reference, index) => {
    if (reference.dataset.footnoteEnhanced === "true") return;

    const wrapper = reference.parentElement;
    if (!(wrapper instanceof HTMLElement) || wrapper.tagName !== "SUP") return;

    const referenceId = reference.id || `footnote-reference-${index + 1}`;
    wrapper.id = referenceId;
    wrapper.classList.add("footnote-reference");
    reference.removeAttribute("id");

    const target = reference.getAttribute("href");
    const footnote = target?.startsWith("#") ? document.getElementById(target.slice(1)) : null;

    if (footnote) {
      const preview = document.createElement("span");
      preview.append(...copyPreviewContent(footnote));
      // リンクなどを外した跡で文字が分かれたままだと、字詰めが変わり、折り返す位置がずれる
      preview.normalize();

      if (preview.textContent?.trim()) {
        preview.id = `${referenceId}-preview`;
        preview.className = "footnote-preview";
        preview.setAttribute("role", "tooltip");
        wrapper.appendChild(preview);
        openPreviewOnDemand(wrapper, reference, preview);

        const describedBy = new Set(
          (reference.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean),
        );
        describedBy.add(preview.id);
        reference.setAttribute("aria-describedby", [...describedBy].join(" "));
      }
    }

    reference.dataset.footnoteEnhanced = "true";
  });

  const { backToReference } = messages[documentLocale()].article;
  root
    .querySelectorAll<HTMLAnchorElement>(FOOTNOTE_BACK_REFERENCE_SELECTOR)
    .forEach((backReference) => {
      backReference.setAttribute("aria-label", backToReference);
    });
}
