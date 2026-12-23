import { LoaderCircle, Pause, Play, SkipBack, SkipForward, Volume2, X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import "@/styles/read-aloud.css";
import { useReadAloud } from "./useReadAloud";

const RATES = [1, 1.25, 1.5];

/** 記事本文を読み上げるボタンと、読み上げ中に画面の下へ出す操作部。 */
export function ReadAloud() {
  const reader = useReadAloud(".article-reading-content");
  const { status } = reader;

  return (
    <>
      <div className="read-aloud-start">
        <Button variant="outline" disabled={status !== "idle"} onClick={reader.start}>
          <Volume2 aria-hidden="true" />
          記事を読み上げる
        </Button>
      </div>
      {status !== "idle" && <Player reader={reader} />}
    </>
  );
}

function Player({ reader }: { reader: ReturnType<typeof useReadAloud> }) {
  const { status, position, total, rate } = reader;
  const nextRate = RATES[(RATES.indexOf(rate) + 1) % RATES.length];

  return (
    <section className="read-aloud-player" aria-label="記事の読み上げ">
      <IconButton
        label="前の段落"
        disabled={position === 0}
        onClick={() => reader.playAt(position - 1)}
      >
        <SkipBack />
      </IconButton>
      {status === "loading" ? (
        <IconButton label="音声を準備中" disabled>
          <LoaderCircle className="motion-safe:animate-spin" />
        </IconButton>
      ) : (
        <IconButton
          label={status === "playing" ? "一時停止" : "再生"}
          onClick={status === "error" ? reader.start : reader.toggle}
        >
          {status === "playing" ? <Pause /> : <Play />}
        </IconButton>
      )}
      <IconButton
        label="次の段落"
        disabled={position + 1 >= total}
        onClick={() => reader.playAt(position + 1)}
      >
        <SkipForward />
      </IconButton>

      <p aria-live={status === "playing" ? "off" : "polite"}>
        {statusText(status, position, total)}
      </p>

      <Button
        variant="ghost"
        className="read-aloud-rate"
        title="読み上げの速さを変える"
        aria-label={`読み上げの速さ ${rate}倍`}
        onClick={() => reader.changeRate(nextRate)}
      >
        {rate}×
      </Button>
      <IconButton label="読み上げを終える" onClick={reader.stop}>
        <X />
      </IconButton>
    </section>
  );
}

function statusText(status: string, position: number, total: number): string {
  if (status === "error") return "読み上げできません";
  if (status === "loading" && position === 0) return "音声を読み込み中";
  return `${position + 1} / ${total}`;
}

type IconButtonProps = {
  label: string;
  children: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
};

function IconButton({ label, children, ...props }: IconButtonProps) {
  return (
    <Button variant="ghost" size="icon" title={label} aria-label={label} {...props}>
      {children}
    </Button>
  );
}
