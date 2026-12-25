import { documentLocale } from "@/i18n/locale";
import { messages } from "@/i18n/messages";

/** 1回押したときに動かす量。動かす前に見えていた部分を少し残し、続きだと分かるようにする */
const STEP_RATIO = 0.8;

type Direction = "backward" | "forward";

const ARROW_PATHS: Record<Direction, string> = {
  backward: "m15 18-6-6 6-6",
  forward: "m9 18 6-6-6-6",
};

/** 記事の表のうち、横に長いものの下へ、位置を示す線と矢印を付ける。 */
export function enhanceArticleTables(article: ParentNode): void {
  for (const table of article.querySelectorAll<HTMLTableElement>("table")) {
    if (table.closest(".article-table")) continue;

    // 表の下の余白に重ねて置き、後ろの本文を動かさない
    const frame = document.createElement("div");
    frame.className = "article-table";
    table.replaceWith(frame);
    frame.append(table);
    addScrollHint(table);
  }
}

/**
 * 横にスクロールする要素のすぐ後ろに、見えている範囲を示す線と、動かす矢印を付ける。
 * 中身がすべて見えている間は表示しない。
 */
export function addScrollHint(scroller: HTMLElement): void {
  const { scrollBackward, scrollForward } = messages[documentLocale()].article;
  const hint = document.createElement("div");
  hint.className = "scroll-hint";
  hint.hidden = true;

  const track = document.createElement("span");
  track.className = "scroll-hint__track";
  const backward = createArrow("backward", scrollBackward, scroller);
  const forward = createArrow("forward", scrollForward, scroller);
  hint.append(track, backward, forward);
  scroller.after(hint);

  const update = () => {
    const { clientWidth, scrollWidth, scrollLeft } = scroller;
    // 拡大や画面の倍率で生じる1px未満の差を、続きとして扱わない
    const hiddenWidth = scrollWidth - clientWidth;
    hint.hidden = hiddenWidth <= 1;
    scroller.toggleAttribute("data-scroll-hint", !hint.hidden);
    hint.style.setProperty("--visible-ratio", `${clientWidth / scrollWidth}`);
    hint.style.setProperty("--scrolled-ratio", `${scrollLeft / scrollWidth}`);
    backward.setAttribute("aria-disabled", String(scrollLeft <= 1));
    forward.setAttribute("aria-disabled", String(scrollLeft >= hiddenWidth - 1));
  };

  scroller.addEventListener("scroll", update, { passive: true });
  const observer = new ResizeObserver(update);
  observer.observe(scroller);
  for (const content of scroller.children) observer.observe(content);
}

function createArrow(
  direction: Direction,
  label: string,
  scroller: HTMLElement,
): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "scroll-hint__arrow";
  button.setAttribute("aria-label", label);
  button.innerHTML = `<svg class="icon icon--lg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ARROW_PATHS[direction]}"></path></svg>`;
  button.addEventListener("click", () => {
    const step = scroller.clientWidth * STEP_RATIO;
    const reducesMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.scrollBy({
      left: direction === "forward" ? step : -step,
      behavior: reducesMotion ? "instant" : "smooth",
    });
  });
  return button;
}
