import { StrictMode, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { Button } from "@/components/ui/button";
import { updateArticleAudioLabels } from "@/lib/articleAudioPlayer";
import { useLeaveViewport } from "../useLeaveViewport";
import { mountErrorFigure } from "./ErrorFigure";
import "@/styles/article-figure-panel.css";
import "@/styles/article-tts.css";

type Clip = {
  figure: HTMLElement;
  audio: HTMLAudioElement;
  caption: HTMLElement;
  answer: string;
};

type Round = {
  group: HTMLElement;
  host: HTMLElement;
  clips: Clip[];
  labels: string[];
  questions: string[];
  reveal: string;
};

/** 答えと音声の組を原稿から一度だけ読み取る。欠けていれば元の操作部を残す。 */
function readRound(group: HTMLElement): Round | undefined {
  const host = group.querySelector<HTMLElement>("[data-questions]");
  const reveal = host?.querySelector("summary")?.textContent;
  if (!host || !reveal) return;
  const questions = Array.from(host.querySelectorAll(":scope > p"), (p) => p.textContent);
  const answers = host.querySelectorAll("details span");
  const figures = group.querySelectorAll<HTMLElement>(".article-audio");
  if (!questions.length || figures.length < 2 || answers.length !== figures.length) return;

  const clips: Clip[] = [];
  for (const [i, figure] of figures.entries()) {
    const audio = figure.querySelector("audio");
    const caption = figure.querySelector("figcaption");
    const answer = answers[i].textContent;
    if (!audio || !caption || !answer) return;
    clips.push({ audio, figure, caption, answer });
  }
  const labels = clips.map(({ caption }) => caption.textContent);
  return { group, host, clips, labels, questions, reveal };
}

/** 同じ再生要素を使い続け、読み込んだ音声と波形も一緒に並べ替える。 */
function shuffle(round: Round, previous: Clip[], initial = false): Clip[] {
  const clips = [...previous];
  for (let i = clips.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [clips[i], clips[j]] = [clips[j], clips[i]];
  }
  if (!initial && clips.every((clip, index) => previous[index] === clip)) {
    clips.push(...clips.splice(0, 1));
  }
  clips.forEach(({ figure, caption, audio }, i) => {
    // 未再生の音声を操作すると、画面外のファイルまで読み込みが始まる。
    if (!audio.paused) audio.pause();
    if (audio.currentTime !== 0) audio.currentTime = 0;
    caption.textContent = round.labels[i];
    audio.setAttribute("aria-label", round.labels[i]);
    updateArticleAudioLabels(figure);
    round.group.insertBefore(figure, round.host);
  });
  return clips;
}

function RoundControls({
  round,
  welcome,
  reportWelcome,
}: {
  round: Round;
  welcome?: string;
  reportWelcome: (choice?: string) => void;
}) {
  const [clips, setClips] = useState(round.clips);
  const [picks, setPicks] = useState<number[]>([]);
  const [shown, setShown] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const active = useRef<HTMLAudioElement | null>(null);
  const region = useRef(round.group);
  const letters = clips.map((_, i) => String.fromCharCode(65 + i));
  const choice = shown ? clips[picks[0]]?.answer : undefined;

  useEffect(() => {
    if (round.group.id === "welcome") reportWelcome(choice);
  }, [round, choice, reportWelcome]);

  const stop = useCallback(() => {
    active.current?.pause();
    active.current = null;
    setPlaying(false);
  }, []);
  useLeaveViewport(region, stop);

  const start = useCallback(
    (index: number) => {
      const audio = clips[index]?.audio;
      if (!audio) return stop();
      setPlaying(true);
      setFailed(false);
      active.current = audio;
      audio.currentTime = 0;
      audio.play().catch((error) => {
        if (active.current !== audio || error.name === "AbortError") return;
        stop();
        setFailed(true);
      });
    },
    [clips, stop],
  );

  useEffect(() => {
    // 標準プレーヤーが終了位置を先頭に戻す前に、一時停止と自然終了を区別する。
    const interrupt = (event: Event) => {
      const audio = active.current;
      if (audio && event.target === audio && audio.paused && !audio.ended) stop();
    };
    const next = (event: Event) => {
      if (active.current !== event.target) return;
      start(clips.findIndex(({ audio }) => audio === event.target) + 1);
    };
    const { group } = round;
    group.addEventListener("pause", interrupt, true);
    group.addEventListener("ended", next, true);
    return () => {
      group.removeEventListener("pause", interrupt, true);
      group.removeEventListener("ended", next, true);
    };
  }, [round, clips, start, stop]);

  function mix() {
    stop();
    setShown(false);
    setPicks([]);
    setFailed(false);
    setClips(shuffle(round, clips));
  }

  return (
    <div className="figure-panel">
      <div className="figure-actions">
        <Button variant="outline" onClick={playing ? stop : () => start(0)}>
          {playing ? "連続再生を止める" : "順に聴く"}
        </Button>
        <Button variant="outline" onClick={mix}>
          混ぜ直す
        </Button>
      </div>
      {failed && (
        <p role="alert">連続再生できませんでした。各音声には個別の再生ボタンがあります。</p>
      )}
      {round.questions.map((question, q) => (
        <fieldset key={question}>
          <legend className="mb-phi-2xs">{question}</legend>
          <div className="figure-actions">
            {[...letters, "差を感じない"].map((label, index) => (
              <Button
                key={label}
                variant={picks[q] === index ? "default" : "outline"}
                aria-pressed={picks[q] === index}
                onClick={() => {
                  const updated = [...picks];
                  updated[q] = picks[q] === index ? -1 : index;
                  setPicks(updated);
                }}
              >
                {label}
              </Button>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="figure-actions">
        <Button variant="outline" aria-expanded={shown} onClick={() => setShown(!shown)}>
          {shown ? "答えを隠す" : round.reveal}
        </Button>
      </div>
      <div className="figure-status" aria-live="polite" hidden={!shown}>
        {shown &&
          clips.map(({ answer }, i) => (
            <p key={answer}>
              {letters[i]}　{answer}
            </p>
          ))}
        {shown && round.group.id === "casual" && choice && welcome && (
          <p>
            {choice === welcome
              ? "「おかえり」と同じモデルです。"
              : `「おかえり」での選択は${welcome}です。`}
          </p>
        )}
      </div>
    </div>
  );
}

function Listening({ rounds }: { rounds: Round[] }) {
  const [welcome, setWelcome] = useState<string>();
  return rounds.map((round) =>
    createPortal(
      <RoundControls round={round} welcome={welcome} reportWelcome={setWelcome} />,
      round.host,
      round.group.id,
    ),
  );
}

/** 質問の部分だけを置き換え、記事のプレーヤーで個別再生と連続再生を共用する。 */
export function mountListening(article: Element) {
  const rounds = Array.from(
    article.querySelectorAll<HTMLElement>("[data-tts-listen]"),
    readRound,
  ).filter((r): r is Round => !!r);
  for (const round of rounds) {
    if (round.clips.every(({ audio }) => audio.paused))
      round.clips = shuffle(round, round.clips, true);
    round.host.replaceChildren();
  }
  createRoot(document.createElement("div")).render(
    <StrictMode>
      <Listening rounds={rounds} />
    </StrictMode>,
  );
  const chart = article.querySelector<HTMLElement>("[data-tts-errors]");
  if (chart) void mountErrorFigure(chart);
}
