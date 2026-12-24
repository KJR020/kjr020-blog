import { Pause, Play, Square, Volume2 } from "lucide-react";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  advanceFlow,
  describeFlowStep,
  FLOW_STEPS,
  FLOW_STRIDE,
  type FlowProgress,
  formatFlowStep,
  toggleFlow,
} from "@/lib/ttsFlow";
import { useLeaveViewport } from "../useLeaveViewport";
import { Slider } from "./Slider";
import { useStepAudio } from "./useStepAudio";

/** 40回を約4秒で見せる。実際の計算にかかる時間ではない */
const FRAME_INTERVAL_MS = 200;
const AUDIO_DIRECTORY = "/audio/posts/tts-finetuning-vs-reference-audio/flow";

export function FlowFigure() {
  const [{ step, isRunning }, setProgress] = useState<FlowProgress>({ step: 0, isRunning: false });
  const audio = useStepAudio(`${AUDIO_DIRECTORY}/${String(step).padStart(2, "0")}.mp3`);
  const { play: playAudio, stop: stopAudio } = audio;
  const isPlayingAudio = audio.status === "playing";
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => setProgress(advanceFlow), FRAME_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isRunning]);

  const pauseFlow = useCallback(
    () => setProgress((current) => ({ ...current, isRunning: false })),
    [],
  );

  useLeaveViewport(
    panelRef,
    useCallback(() => {
      pauseFlow();
      stopAudio();
    }, [pauseFlow, stopAudio]),
  );

  const toggleRunning = () => {
    stopAudio();
    setProgress(toggleFlow);
  };

  const toggleAudio = () => {
    if (isPlayingAudio) {
      stopAudio();
      return;
    }
    pauseFlow();
    playAudio();
  };

  const frame: CSSProperties & { "--tts-frame": number } = { "--tts-frame": step / FLOW_STRIDE };

  return (
    <div className="figure-panel" ref={panelRef}>
      <div className="tts-spectrogram" style={frame} aria-hidden="true" />
      <Slider
        label="進んだ回数"
        value={step}
        max={FLOW_STEPS}
        step={FLOW_STRIDE}
        valueText={formatFlowStep(step)}
        onChange={(next) => setProgress({ step: next, isRunning: false })}
      />
      <div className="figure-actions">
        <Button variant="outline" onClick={toggleRunning}>
          {isRunning ? (
            <Pause className="icon" aria-hidden="true" />
          ) : (
            <Play className="icon" aria-hidden="true" />
          )}
          {isRunning ? "止める" : "流す"}
        </Button>
        <Button variant="outline" onClick={toggleAudio}>
          {isPlayingAudio ? (
            <Square className="icon" aria-hidden="true" />
          ) : (
            <Volume2 className="icon" aria-hidden="true" />
          )}
          {isPlayingAudio ? "音を止める" : "この時点の音を聴く"}
        </Button>
      </div>
      <p className="figure-status" aria-live="polite">
        {describeFlowStep(step)}
        {audio.status === "error" && "音声を再生できません。もう一度押すと、読み込み直します。"}
      </p>
      <p className="figure-note">1コマで2回進む。流れる速さは、実際の計算の速さとは関係ない</p>
    </div>
  );
}
