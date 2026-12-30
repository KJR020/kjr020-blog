import { documentLocale } from "@/i18n/locale";
import { messages } from "@/i18n/messages";
import { waveformPath } from "@/lib/waveform";

export type PlaybackStatus = "paused" | "loading" | "playing" | "failed";

interface PlayerActions {
  toggle: () => void;
  /** 再生位置を、音声全体に対する割合で変える */
  seek: (ratio: number) => void;
  play: () => void;
}

/** ボタンに重ねて置く絵。CSSが、`data-status`に合うものだけを見せる */
const TOGGLE_ICONS = `
<svg class="article-audio__play icon" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-linejoin="round" aria-hidden="true"><path d="M6 4l14 8-14 8z"></path></svg>
<svg class="article-audio__pause icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="1"></rect><rect x="14" y="4" width="5" height="16" rx="1"></rect></svg>
<svg class="article-audio__loading icon icon--lg motion-safe:animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.219-8.56"></path></svg>`;

/** 指が横にこの距離(px)より動いたら、縦のスクロールではなく、位置を選ぶ操作とみなす */
const DRAG_THRESHOLD = 8;

/** 再生状態が変わったときと、聴き比べの順序を入れ替えたときに操作の名前を合わせる。 */
export function updateArticleAudioLabels(figure: HTMLElement): void {
  const name = figure.querySelector("audio")?.getAttribute("aria-label") ?? "";
  const text = messages[documentLocale()].article;
  const status = figure.dataset.status;
  const playing = status === "playing" || status === "loading";
  const button = figure.querySelector(".article-audio__toggle");
  button?.setAttribute("aria-label", playing ? text.pauseAudio(name) : text.playAudio(name));
  figure.querySelector('input[type="range"]')?.setAttribute("aria-label", text.audioPosition(name));
}

/**
 * 音声の図に、サイトの見た目に合わせた操作部を付け、ブラウザ標準の操作部を隠す。
 *
 * 音声の状態は持たず、返した関数に渡された状態を表示する。
 */
export function addArticleAudioPlayer(
  figure: HTMLElement,
  audio: HTMLAudioElement,
  { toggle, seek, play }: PlayerActions,
) {
  const text = messages[documentLocale()].article;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "article-audio__toggle";
  button.innerHTML = TOGGLE_ICONS;
  button.addEventListener("click", toggle);

  const track = document.createElement("div");
  track.className = "article-audio__track";
  // 波形を読み取るまでは、無音と同じ線を引いておく
  track.innerHTML = waveformSvg([0, 0]);
  addPositionPicker(track, {
    onPick: seek,
    onRelease: (ratio) => {
      // 終わりの位置で再生すると、最初から鳴り直してしまう
      if (ratio < 1) play();
    },
  });

  // 波形を押す代わりに、キーボードと支援技術で位置を変えるために置く
  const slider = document.createElement("input");
  slider.type = "range";
  slider.step = "5";
  slider.disabled = true;
  slider.addEventListener("input", () => seek(Number(slider.value) / 100));
  track.append(slider);

  const time = document.createElement("span");
  time.className = "article-audio__time";
  // 支援技術には、スライダーの値として伝える
  time.setAttribute("aria-hidden", "true");

  const notice = document.createElement("span");
  notice.className = "article-audio__notice";
  notice.setAttribute("role", "status");

  figure.append(button, track, time, notice);
  audio.controls = false;

  return {
    showStatus(status: PlaybackStatus): void {
      figure.dataset.status = status;
      updateArticleAudioLabels(figure);
      notice.textContent = status === "failed" ? text.audioUnavailable : "";
    },

    showPosition(currentTime: number, duration: number): void {
      track.style.setProperty("--played", `${currentTime / duration}`);
      slider.value = `${(currentTime / duration) * 100}`;
      slider.disabled = false;

      const total = formatClock(duration);
      const label = currentTime > 0 ? `${formatClock(currentTime)} / ${total}` : total;
      // 再生中は画面を描くたびに呼ばれるので、秒が変わったときだけ書き換える
      if (time.textContent === label) return;
      time.textContent = label;
      slider.setAttribute(
        "aria-valuetext",
        text.audioProgress(Math.floor(currentTime), Math.floor(duration)),
      );
    },

    showWaveform(peaks: readonly number[]): void {
      for (const wave of track.querySelectorAll("svg")) wave.remove();
      track.insertAdjacentHTML("afterbegin", waveformSvg(peaks));
      track.dataset.waveform = "loaded";
    },
  };
}

/** 音声全体の波形と、その上に重ねる、再生した部分の波形 */
function waveformSvg(peaks: readonly number[]): string {
  const attributes = `viewBox="0 0 ${peaks.length - 1} 2" preserveAspectRatio="none" fill="currentColor" aria-hidden="true"`;
  const path = `<path d="${waveformPath(peaks)}"></path>`;
  return `<svg class="article-audio__wave" ${attributes}>${path}</svg><svg class="article-audio__wave article-audio__wave--played" ${attributes}>${path}</svg>`;
}

interface PositionPickerListeners {
  /** 押すかなぞっている間、動くたびに呼ぶ */
  onPick: (ratio: number) => void;
  onRelease: (ratio: number) => void;
}

/** 押すかなぞった位置を、左端を0、右端を1とした割合で伝える。 */
function addPositionPicker(track: HTMLElement, { onPick, onRelease }: PositionPickerListeners) {
  let startX = 0;
  let isPicking = false;

  const ratioAt = ({ clientX }: MouseEvent) => {
    const { left, width } = track.getBoundingClientRect();
    return Math.min(Math.max((clientX - left) / width, 0), 1);
  };

  // Safariは、なぞって行の外へ出ると周りの文字を選択し、user-selectでは防げない
  track.addEventListener("mousedown", (event) => event.preventDefault());
  track.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    track.setPointerCapture(event.pointerId);
    startX = event.clientX;
    // 指は、縦のスクロールを始めたところかもしれないので、横へ動かすか離すまで待つ
    isPicking = event.pointerType === "mouse";
    if (isPicking) onPick(ratioAt(event));
  });
  track.addEventListener("pointermove", (event) => {
    if (!track.hasPointerCapture(event.pointerId)) return;
    isPicking ||= Math.abs(event.clientX - startX) > DRAG_THRESHOLD;
    if (isPicking) onPick(ratioAt(event));
  });
  track.addEventListener("pointerup", (event) => {
    if (isPicking && track.hasPointerCapture(event.pointerId)) onRelease(ratioAt(event));
  });
  // 指で押したときは、clickで受け取る。スクロールを止めるために触れただけなら、clickは起きない
  track.addEventListener("click", (event) => {
    if (isPicking) return;
    onPick(ratioAt(event));
    onRelease(ratioAt(event));
  });
}

function formatClock(seconds: number): string {
  const secondsInMinute = `${Math.floor(seconds % 60)}`.padStart(2, "0");
  return `${Math.floor(seconds / 60)}:${secondsInMinute}`;
}
