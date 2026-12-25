import { useCallback, useEffect, useRef, useState } from "react";
import { takeOverPlayback, unlockAudio } from "@/lib/audioPlayback";
import { collectReadableBlocks, type ReadableBlock } from "@/lib/readableBlocks";
import { loadSpeech } from "./loadSpeech";

export type ReadAloudStatus = "idle" | "loading" | "playing" | "paused" | "error";

type Session = {
  audio: HTMLAudioElement;
  blocks: ReadableBlock[];
  /** 読み込み済み、または読み込み中の音声のURL。位置から引く */
  speech: Map<number, Promise<string>>;
  /** 読み込みが終わった位置 */
  ready: Set<number>;
  /** 再生している位置。本文の再生が始まるまではnull */
  playingIndex: number | null;
};

const ACTIVE_CLASS = "read-aloud-active";

/** 記事本文の音声を先頭から順に読み込み、読んでいる段落を示しながら再生する。 */
export function useReadAloud(articleSelector: string) {
  const [status, setStatus] = useState<ReadAloudStatus>("idle");
  const [position, setPosition] = useState(0);
  const [total, setTotal] = useState(0);
  const [rate, setRate] = useState(1);
  const sessionRef = useRef<Session | null>(null);
  const rateRef = useRef(1);
  /** 再生の指示ごとに増やし、読み込みを待つ間に別の指示が来たかを見分ける */
  const requestRef = useRef(0);

  const stop = useCallback(() => {
    requestRef.current++;
    const session = sessionRef.current;
    sessionRef.current = null;
    if (session) {
      session.audio.pause();
      for (const speech of session.speech.values()) {
        speech.then(URL.revokeObjectURL, () => {});
      }
      for (const { element } of session.blocks) element.classList.remove(ACTIVE_CLASS);
    }
    setStatus("idle");
    setPosition(0);
  }, []);

  useEffect(() => stop, [stop]);

  /** 一時停止する。ほかの音声が始まったときにも呼ばれる */
  const pause = useCallback(() => {
    const session = sessionRef.current;
    if (!session) return;
    // 読み込みや、鳴り始めるのを待っている指示を取り消す
    requestRef.current++;
    session.audio.pause();
    // 読み上げできないことは、ほかの音声が始まっても示し続ける
    setStatus((current) => (current === "error" ? current : "paused"));
  }, []);

  const playAt = useCallback(
    async (index: number) => {
      const session = sessionRef.current;
      if (!session) return;
      if (index >= session.blocks.length) {
        stop();
        return;
      }

      takeOverPlayback(pause);
      const request = ++requestRef.current;
      session.audio.pause();
      session.playingIndex = null;
      setPosition(index);
      const isReady = session.ready.has(index);
      // 読み込み済みなら、操作部をそのまま使えるようにする。前の段落の失敗は引き継がない
      setStatus((current) => (isReady && current !== "error" ? current : "loading"));
      markActive(session.blocks, index);

      try {
        const url = await loadSpeechAt(session, index);
        if (request !== requestRef.current) return;
        session.audio.src = url;
        session.audio.playbackRate = rateRef.current;
        await session.audio.play();
        if (request !== requestRef.current) return;
        session.playingIndex = index;
        setStatus("playing");
        // 段落の切れ目で待たせないよう、次の段落を先に読み込む。失敗は再生するときに扱う
        if (index + 1 < session.blocks.length) loadSpeechAt(session, index + 1).catch(() => {});
      } catch {
        if (request === requestRef.current) setStatus("error");
      }
    },
    [pause, stop],
  );

  const start = useCallback(() => {
    stop();
    const article = document.querySelector(articleSelector);
    const blocks = article ? collectReadableBlocks(article) : [];
    if (blocks.length === 0) return;

    const audio = new Audio();
    const session: Session = {
      audio,
      blocks,
      speech: new Map(),
      ready: new Set(),
      playingIndex: null,
    };
    audio.addEventListener("ended", () => {
      if (sessionRef.current === session && session.playingIndex !== null) {
        void playAt(session.playingIndex + 1);
      }
    });
    unlockAudio(audio);
    sessionRef.current = session;
    setTotal(blocks.length);
    void playAt(0);
  }, [articleSelector, playAt, stop]);

  /** 止めた位置から再開する。段落が鳴り始める前に止めたときは、その段落の先頭から始める */
  const resume = useCallback(async () => {
    const session = sessionRef.current;
    if (!session) return;
    if (session.playingIndex === null) {
      await playAt(position);
      return;
    }

    takeOverPlayback(pause);
    const request = ++requestRef.current;
    try {
      await session.audio.play();
      if (request === requestRef.current) setStatus("playing");
    } catch {
      if (request === requestRef.current) setStatus("error");
    }
  }, [pause, playAt, position]);

  const toggle = useCallback(() => {
    if (status === "playing") pause();
    else if (status === "paused") void resume();
  }, [pause, resume, status]);

  const changeRate = useCallback((nextRate: number) => {
    rateRef.current = nextRate;
    if (sessionRef.current) sessionRef.current.audio.playbackRate = nextRate;
    setRate(nextRate);
  }, []);

  return { status, position, total, rate, start, stop, toggle, playAt, changeRate };
}

function loadSpeechAt(session: Session, index: number): Promise<string> {
  const existing = session.speech.get(index);
  if (existing) return existing;
  const speech = loadSpeech(session.blocks[index].text).then((url) => {
    session.ready.add(index);
    return url;
  });
  session.speech.set(index, speech);
  return speech;
}

function markActive(blocks: readonly ReadableBlock[], index: number): void {
  const previous = blocks.find(({ element }) => element.classList.contains(ACTIVE_CLASS))?.element;
  // 読者が別の場所を見ているときは、画面を動かさない
  const isFollowing = !previous || isInViewport(previous);
  previous?.classList.remove(ACTIVE_CLASS);

  const { element } = blocks[index];
  element.classList.add(ACTIVE_CLASS);
  if (previous && isFollowing && !isInViewport(element))
    element.scrollIntoView({ block: "center" });
}

function isInViewport(element: Element): boolean {
  const { top, bottom } = element.getBoundingClientRect();
  return bottom > 0 && top < window.innerHeight;
}
