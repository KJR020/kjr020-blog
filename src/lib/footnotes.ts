import { documentLocale } from "@/i18n/locale";
import { messages } from "@/i18n/messages";

const FOOTNOTE_REFERENCE_SELECTOR = ".prose [data-footnote-ref]";
const FOOTNOTE_BACK_REFERENCE_SELECTOR = ".prose [data-footnote-backref]";

const VIEWPORT_MARGIN = 16;

/** 参照の下の中央に置くと画面の外へ出るプレビューを、横は画面の余白まで、縦は参照の上へ動かす。 */
function keepPreviewInViewport(reference: HTMLElement, preview: HTMLElement): void {
  preview.style.removeProperty("--footnote-preview-shift");
  delete preview.dataset.placement;

  const { left, width, bottom, height } = preview.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  const rightmost = clientWidth - VIEWPORT_MARGIN - width;
  const target = Math.max(VIEWPORT_MARGIN, Math.min(left, rightmost));
  preview.style.setProperty("--footnote-preview-shift", `${target - left}px`);

  const hasRoomAbove = reference.getBoundingClientRect().top - height > VIEWPORT_MARGIN;
  if (bottom > clientHeight - VIEWPORT_MARGIN && hasRoomAbove) preview.dataset.placement = "above";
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
        for (const type of ["pointerenter", "focusin"]) {
          wrapper.addEventListener(type, () => keepPreviewInViewport(reference, preview));
        }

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
