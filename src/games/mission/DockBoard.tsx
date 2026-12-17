"use client";

import { useEffect, useEffectEvent, useRef, useState, type PointerEvent, type RefObject } from "react";

import type { HandFrame } from "@/games/hand/gesture";
import type { DockRule } from "@/games/mission/rules";
import { DockArt, ShapeArt } from "@/games/mission/ShapeArt";
import type { WaveRun } from "@/games/mission/useWave";

/** Positions are shares of the board, 0 to 1. */
type Spot = { x: number; y: number };
export type HandListener = RefObject<((frame: HandFrame | null) => void) | null>;

const DOCKS_FROM = 0.7;
/** Generous, because a hand in the air is hard to place exactly. */
const HAND_REACH = 0.2;

const said = (run: WaveRun) => {
  const { result, stimulus } = run;
  if (!result || !stimulus) return null;
  if (result.correct) return stimulus.target ? "Nice" : "Good call";
  if (!stimulus.target) return "That one stays";
  return result.choice === null ? "Too late" : "Wrong dock";
};

/** Shape Dock. Drag with a finger, mouse or hand, tap a dock, or press its number. */
export function DockBoard({ rule, run, running, handRef }: { rule: DockRule; run: WaveRun; running: boolean; handRef: HandListener | null }) {
  const board = useRef<HTMLDivElement>(null);
  const shape = useRef<HTMLDivElement>(null);
  const [carried, setCarried] = useState<{ index: number; at: Spot } | null>(null);
  const [cursor, setCursor] = useState<HandFrame | null>(null);
  /** How far the shape had fallen when it was let go, so it carries on from there. */
  const [fallen, setFallen] = useState<{ index: number; ms: number } | null>(null);
  const grabbed = useRef(false);
  const shownAt = useRef(0);
  const { stimulus, index, result, reply, hold, allowedMs } = run;
  const open = running && stimulus !== null && result === null;
  const at = carried?.index === index ? carried.at : null;

  useEffect(() => {
    shownAt.current = performance.now();
  }, [index, running]);

  const onBoard = (event: { clientX: number; clientY: number }): Spot => {
    const box = board.current!.getBoundingClientRect();
    return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
  };
  const shapeSpot = (): Spot | null => {
    const box = shape.current?.getBoundingClientRect();
    return box ? onBoard({ clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 }) : null;
  };

  const carry = (spot: Spot) => {
    hold(true);
    setCarried({ index, at: spot });
  };
  const drop = (spot: Spot | null, input: "drag" | "hand") => {
    hold(false);
    setCarried(null);
    setFallen({ index, ms: performance.now() - shownAt.current });
    if (!spot || spot.y < DOCKS_FROM || spot.x < 0 || spot.x > 1 || spot.y > 1.1) return;
    reply(Math.min(rule.docks.length - 1, Math.floor(spot.x * rule.docks.length)), input);
  };

  const pointer = {
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      if (!open || event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      carry(onBoard(event));
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      if (open && at && event.currentTarget.hasPointerCapture(event.pointerId)) carry(onBoard(event));
    },
    onPointerUp: (event: PointerEvent<HTMLDivElement>) => {
      if (open && at) drop(onBoard(event), "drag");
    },
    onPointerCancel: () => {
      if (at) drop(null, "drag");
    },
  };

  const followHand = useEffectEvent((frame: HandFrame | null) => {
    setCursor(frame);
    const closed = frame?.grabbing ?? false;
    // A fist that is still closed has to open before it can pick up the next shape.
    const justClosed = closed && !grabbed.current;
    grabbed.current = closed;
    if (!open) return;
    if (at) {
      if (frame && closed) carry(frame);
      else drop(frame ? { x: frame.x, y: frame.y } : null, "hand");
      return;
    }
    const spot = shapeSpot();
    if (frame && justClosed && spot && Math.hypot(frame.x - spot.x, frame.y - spot.y) < HAND_REACH) carry(frame);
  });
  useEffect(() => {
    if (!handRef) return;
    handRef.current = (frame) => followHand(frame);
    return () => {
      handRef.current = null;
    };
  }, [handRef]);

  const pressKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    const dock = Number(event.key) - 1;
    if (open && Number.isInteger(dock) && dock >= 0 && dock < rule.docks.length) reply(dock, "keys");
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => pressKey(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  const tone = (dock: number) => {
    if (result && stimulus?.dock === dock) return "border-success bg-success-tint";
    if (result && !result.correct && result.choice === dock) return "border-risk bg-risk-tint";
    const over = at && at.y >= DOCKS_FROM && Math.floor(at.x * rule.docks.length) === dock;
    return over ? "border-violet-600 bg-violet-100" : "border-line bg-card enabled:hover:border-violet-600";
  };

  return (
    <div
      ref={board}
      data-testid="dock-board"
      className="relative h-[56dvh] max-h-[34rem] min-h-80 w-full touch-none select-none overflow-hidden rounded-xl bg-gradient-to-b from-violet-100 to-info-tint"
    >
      <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden className="absolute inset-x-0 bottom-0 h-[34%] w-full text-card">
        <path d="M0 2q6-2 12.500 0t12.500 0 12.500 0 12.500 0 12.500 0 12.500 0 12.500 0 12.500 0V10H0z" fill="currentColor" opacity="0.600" />
      </svg>
      {stimulus && (!result || at) ? (
        <div
          ref={shape}
          key={`${index}-${running}`}
          data-testid="falling-shape"
          {...pointer}
          className={`absolute z-10 w-[24%] max-w-28 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none sm:w-[15%] ${at ? "scale-110 cursor-grabbing" : "mission-fall"}`}
          style={
            at
              ? { left: `${at.x * 100}%`, top: `${at.y * 100}%` }
              : {
                  left: "50%",
                  animationDuration: `${allowedMs}ms`,
                  animationDelay: fallen?.index === index ? `-${fallen.ms}ms` : "0ms",
                  animationPlayState: running ? "running" : "paused",
                }
          }
        >
          <ShapeArt item={stimulus.item} className="pointer-events-none w-full drop-shadow-lg" />
        </div>
      ) : null}
      {index < 0 && running ? (
        <p className="heading-md absolute inset-x-0 top-1/3 text-center text-violet-700">Get ready</p>
      ) : null}
      {result ? (
        <p
          className={`heading-md absolute inset-x-0 top-1/3 text-center ${result.correct ? "text-success" : "text-risk"}`}
        >
          {said(run)}
        </p>
      ) : null}
      <div
        className="absolute inset-x-0 bottom-0 grid h-[30%] gap-2 p-2 sm:gap-3 sm:p-3"
        style={{ gridTemplateColumns: `repeat(${rule.docks.length}, minmax(0, 1fr))` }}
      >
        {rule.docks.map((dock, position) => (
          <button
            key={dock}
            type="button"
            disabled={!open}
            onClick={() => reply(position, "tap")}
            className={`flex min-h-11 flex-col items-center justify-center rounded-md border-2 text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-violet-300 ${tone(position)}`}
          >
            <DockArt value={dock} className="h-3/5 max-h-16" />
            <span className="label capitalize">
              {position + 1}. {dock}
            </span>
          </button>
        ))}
      </div>
      {handRef && cursor ? (
        <span
          data-testid="hand-cursor"
          data-grabbing={cursor.grabbing}
          aria-hidden
          className={`pointer-events-none absolute z-20 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-violet-600 ${cursor.grabbing ? "scale-75 bg-violet-300/60" : "bg-card/40"}`}
          style={{ left: `${cursor.x * 100}%`, top: `${cursor.y * 100}%` }}
        />
      ) : null}
    </div>
  );
}
