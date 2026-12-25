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
      const footnoteClone = footnote.cloneNode(true);

      if (footnoteClone instanceof HTMLElement) {
        // 数式は、見た目のために同じ文字を重ねて出力し、重ねた側を支援技術から隠している
        footnoteClone
          .querySelectorAll("[data-footnote-backref], [aria-hidden='true']")
          .forEach((excluded) => {
            excluded.remove();
          });

        const previewText = footnoteClone.textContent?.replace(/\s+/g, " ").trim();

        if (previewText) {
          const preview = document.createElement("span");
          preview.id = `${referenceId}-preview`;
          preview.className = "footnote-preview";
          preview.setAttribute("role", "tooltip");
          preview.textContent = previewText;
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
