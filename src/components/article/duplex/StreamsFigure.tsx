import { Mic, Pause, Play } from "lucide-react";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  advanceDuplexConversation,
  createStartedDuplexConversation,
  type DuplexFrame,
  describeDuplexFrame,
} from "@/lib/duplexConversation";

/** 実際の1フレームは80ミリ秒。目で追えるよう4倍の時間をかけて進める */
const FRAME_INTERVAL_MS = 320;
const CODEBOOKS = [0, 1, 2, 3, 4, 5, 6, 7];

export function StreamsFigure() {
  const [conversation, setConversation] = useState(createStartedDuplexConversation);
  const [isRunning, setIsRunning] = useState(false);
  const [isUserTalking, setIsUserTalking] = useState(false);
  const isUserTalkingRef = useRef(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const currentFrame = conversation.frames.at(-1);

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setConversation((current) => advanceDuplexConversation(current, isUserTalkingRef.current));
    }, FRAME_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isRunning]);

  // 画面の外で動き続けて、読書中の注意を引かないようにする
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setIsRunning(false);
    });
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);

  const talk = (talking: boolean) => {
    isUserTalkingRef.current = talking;
    setIsUserTalking(talking);
    // フォーカスを残して画面の外へスクロールしたときは、押しても動かさない
    if (talking && isInViewport(panelRef.current)) setIsRunning(true);
  };

  const handleTalkKey = (event: KeyboardEvent, talking: boolean) => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (!event.repeat) talk(talking);
  };

  return (
    <div className="duplex-panel" ref={panelRef}>
      <div className="duplex-actions">
        <Button variant="outline" onClick={() => setIsRunning((running) => !running)}>
          {isRunning ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          {isRunning ? "止める" : "流す"}
        </Button>
        <Button
          variant="outline"
          className="duplex-talk"
          aria-pressed={isUserTalking}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            talk(true);
          }}
          onPointerUp={() => talk(false)}
          onPointerCancel={() => talk(false)}
          onKeyDown={(event) => handleTalkKey(event, true)}
          onKeyUp={(event) => handleTalkKey(event, false)}
          onBlur={() => talk(false)}
          onContextMenu={(event) => event.preventDefault()}
          onClick={(event) => {
            // 支援技術からのクリックは押し続けられないため、1回ごとに切り替える
            const { pointerType } = event.nativeEvent as PointerEvent;
            if (event.detail === 0 && !pointerType) talk(!isUserTalkingRef.current);
          }}
        >
          <Mic aria-hidden="true" />
          押している間、話す
        </Button>
      </div>

      <div className="duplex-streams" aria-hidden="true">
        <div className="duplex-stream-labels">
          <span data-kind="user">
            ユーザーの
            <wbr />
            音声
            <small>8本</small>
          </span>
          <span data-kind="text">
            テキスト <small>1本</small>
          </span>
          <span data-kind="agent">
            Moshiの
            <wbr />
            音声
            <small>8本</small>
          </span>
        </div>
        <div className="duplex-stream-frames">
          {conversation.frames.map((frame) => (
            <StreamColumn key={frame.id} frame={frame} isCurrent={frame === currentFrame} />
          ))}
        </div>
      </div>

      <p className="duplex-status" aria-live="polite">
        {describeDuplexFrame(currentFrame)}
      </p>
      <p className="duplex-note">
        横1行が1本のストリーム、縦1列が80ミリ秒。約1/4の速さで進む。薄いマスは無音とPAD
      </p>
    </div>
  );
}

function StreamColumn({ frame, isCurrent }: { frame: DuplexFrame; isCurrent: boolean }) {
  return (
    <div className="duplex-frame" data-current={isCurrent || undefined}>
      <div data-kind="user" data-active={frame.isUserTalking || undefined}>
        {CODEBOOKS.map((codebook) => (
          <i key={codebook} />
        ))}
      </div>
      <b data-active={frame.text !== null || undefined}>{frame.text ?? "PAD"}</b>
      <div data-kind="agent" data-active={frame.isMoshiTalking || undefined}>
        {CODEBOOKS.map((codebook) => (
          <i key={codebook} />
        ))}
      </div>
    </div>
  );
}

function isInViewport(element: HTMLElement | null): boolean {
  if (!element) return false;
  const { top, bottom } = element.getBoundingClientRect();
  return bottom > 0 && top < window.innerHeight;
}
