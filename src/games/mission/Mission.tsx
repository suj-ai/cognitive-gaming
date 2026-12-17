"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";

import { Button, Notice, PetalLoader, ProgressBar } from "@/brand";
import type { HandFrame } from "@/games/hand/gesture";
import { useHand, type HandStatus } from "@/games/hand/useHand";
import { directWave, forClaude, planMission } from "@/games/mission/ai";
import { AskNova, Companion, type Coach } from "@/games/mission/Companion";
import { DockBoard, type HandListener } from "@/games/mission/DockBoard";
import {
  answer,
  coachLevel,
  explainMove,
  finishMission,
  HINT_AFTER,
  startMission,
  waveStats,
  type Answer,
  type Mission as MissionState,
} from "@/games/mission/engine";
import { PressBoard } from "@/games/mission/PressBoard";
import {
  buildDeck,
  builtInTitle,
  builtInWave,
  clutter,
  ruleText,
  THEMES,
  timeAllowed,
  WAVES,
  type MissionKind,
  type Stimulus,
  type Wave,
} from "@/games/mission/rules";
import { useWave } from "@/games/mission/useWave";
import type { GameProps } from "@/games/types";
import type { Plan } from "@/lib/ai/schemas";
import { missionStart, type Calibration } from "@/lib/training/progression";

const CARD = "rounded-xl bg-card p-5 shadow-card sm:p-8";
const STREAK_TO_PRAISE = 6;

const WELCOME: Record<Calibration["because"], (level: number) => string> = {
  new: () => "Hello, I am Nova. We start at the level for your grade, and I change the pace as you play.",
  steady: (level) => `Welcome back. We pick up at level ${level}, where you left off.`,
  rising: (level) => `You climbed last time, so we start at level ${level}.`,
  struggled: (level) => `The last two were tough, so we start a step easier, at level ${level}.`,
  "long-break": (level) => `It has been a while, so we warm up a step easier, at level ${level}.`,
};

type Ready = {
  title: string;
  mission: MissionState;
  waveIndex: number;
  wave: Wave;
  /** The level when the wave was set up. The rule stays put while the pace moves. */
  waveLevel: number;
  deck: Stimulus[];
};

export function Mission({ kind, grade, history, onFinish }: GameProps & { kind: MissionKind }) {
  const [theme] = useState(() => Math.floor(Math.random() * THEMES));
  const [calibration] = useState(() => missionStart(grade, history));
  const [phase, setPhase] = useState<"planning" | "brief" | "play" | "break">("planning");
  const [ready, setReady] = useState<Ready | null>(null);
  const [says, setSays] = useState("I am planning your mission.");
  const [lastChange, setLastChange] = useState(() => WELCOME[calibration.because](calibration.level));
  const [coach, setCoach] = useState<Coach>("built-in");
  const [camera, setCamera] = useState(false);
  const waiting = useRef<AbortController | null>(null);

  const setUp = (title: string, mission: MissionState, waveIndex: number, wave: Wave) =>
    setReady({ title, mission, waveIndex, wave, waveLevel: mission.level, deck: buildDeck(wave.rule, mission.level) });

  // ---------------------------------------------------------------- planning

  const startBuiltIn = () => {
    const { level, because } = calibration;
    setCoach("built-in");
    setSays(WELCOME[because](level));
    setUp(builtInTitle(kind, theme), startMission(level), 0, builtInWave(kind, 0, level, theme));
    setPhase("brief");
  };

  const askForPlan = useEffectEvent((signal: AbortSignal) => {
    const { level, because } = calibration;
    return planMission({ kind, grade, level, because, history: forClaude(history).slice(0, 5) }, signal);
  });
  const settlePlan = useEffectEvent((found: Plan | null) => {
    if (!found) return startBuiltIn();
    setCoach("ai");
    setSays([found.greeting, found.reason].filter(Boolean).join(" "));
    if (found.reason) setLastChange(found.reason);
    setUp(found.title, startMission(found.level), 0, found.wave);
    setPhase("brief");
  });

  useEffect(() => {
    const controller = new AbortController();
    waiting.current = controller;
    void askForPlan(controller.signal).then((found) => {
      if (!controller.signal.aborted) settlePlan(found);
    });
    return () => controller.abort();
  }, []);

  // ---------------------------------------------------------------- between waves

  /** A different rule from the last one, so every wave asks for a fresh start. */
  const builtInNext = (mission: MissionState, waveIndex: number, last: Wave) => {
    for (let tries = 0; ; tries += 1) {
      const wave = builtInWave(kind, waveIndex, mission.level, theme);
      if (tries > 20 || JSON.stringify(wave.rule) !== JSON.stringify(last.rule)) return wave;
    }
  };

  const nextBuiltIn = (now: Ready) => {
    const next = now.waveIndex + 1;
    const stats = waveStats(now.mission, now.waveIndex);
    setSays(`${stats.right} of ${stats.total} right. ${stats.right === stats.total ? "That was spotless." : "The next wave has a new rule, so clear your head."}`);
    setUp(now.title, now.mission, next, builtInNext(now.mission, next, now.wave));
    setPhase("brief");
  };

  const finishWave = async (now: Ready) => {
    if (now.waveIndex + 1 === WAVES) {
      onFinish(finishMission(now.mission));
      return;
    }
    if (coach === "built-in") {
      nextBuiltIn(now);
      return;
    }
    setPhase("break");
    setSays("Let me look at how that went.");
    const controller = new AbortController();
    waiting.current = controller;
    const found = await directWave(
      {
        kind,
        grade,
        startLevel: now.mission.start,
        level: now.mission.level,
        nextWave: now.waveIndex + 2,
        mission: now.title,
        lastRule: ruleText(now.wave.rule, now.waveLevel),
        waves: Array.from({ length: now.waveIndex + 1 }, (_, index) => waveStats(now.mission, index)),
      },
      controller.signal,
    );
    if (controller.signal.aborted) return;
    if (!found) {
      nextBuiltIn(now);
      return;
    }
    const mission = coachLevel(now.mission, found.shift);
    setSays(found.message);
    setLastChange(found.message);
    setUp(now.title, mission, now.waveIndex + 1, found.wave);
    setPhase("brief");
  };

  const skipWaiting = () => {
    waiting.current?.abort();
    if (phase === "planning") startBuiltIn();
    else if (ready) nextBuiltIn(ready);
  };

  useEffect(() => () => waiting.current?.abort(), []);

  // ---------------------------------------------------------------- the camera

  const video = useRef<HTMLVideoElement>(null);
  const handListener = useRef<((frame: HandFrame | null) => void) | null>(null);
  const hand = useHand(camera, video, (frame) => handListener.current?.(frame));
  const cameraFailed = hand === "blocked" || hand === "no-camera" || hand === "failed";
  const withHand = camera && !cameraFailed;

  // ---------------------------------------------------------------- drawing

  const companion = (
    <Companion says={says} coach={coach}>
      {withHand ? <CameraView video={video} status={hand} /> : null}
      {phase === "brief" && ready && ready.waveIndex > 0 ? (
        <AskNova
          coach={coach}
          onAnswer={setSays}
          context={{
            kind,
            grade,
            level: ready.mission.level,
            rule: ruleText(ready.wave.rule, ready.waveLevel),
            hint: ready.wave.hint,
            lastChange: lastChange.slice(0, 240),
            stats: waveStats(ready.mission, ready.waveIndex - 1),
          }}
        />
      ) : null}
    </Companion>
  );

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="order-2 min-w-0 lg:order-1">
        {(phase === "planning" || phase === "break" || !ready) ? (
          <section className={`${CARD} flex flex-col items-center gap-6 py-16`}>
            <PetalLoader space="cogni" label={phase === "break" ? "Nova is planning the next wave" : "Nova is planning your mission"} />
            <Button variant="charcoal" onClick={skipWaiting}>
              Start Without Waiting
            </Button>
          </section>
        ) : phase === "brief" ? (
          <Brief
            kind={kind}
            ready={ready}
            camera={camera}
            hand={hand}
            onCamera={setCamera}
            onStart={() => {
              setSays(ready.wave.hint);
              setPhase("play");
            }}
          />
        ) : (
          <Play
            key={ready.waveIndex}
            ready={ready}
            timeFor={(level) => timeAllowed(kind, level, grade, withHand ? "hand" : "tap")}
            handRef={withHand ? handListener : null}
            onSay={setSays}
            onMove={setLastChange}
            onDone={(mission) => {
              const now = { ...ready, mission };
              setReady(now);
              void finishWave(now);
            }}
          />
        )}
      </div>
      <div className="order-1 min-w-0 lg:order-2">{companion}</div>
    </div>
  );
}

const STATUS: Partial<Record<HandStatus, string>> = {
  starting: "Starting the camera",
  searching: "Hold one open hand up to the camera",
  tracking: "I can see your hand",
};

function CameraView({ video, status }: { video: React.RefObject<HTMLVideoElement | null>; status: HandStatus }) {
  return (
    <figure className="mt-4">
      <video ref={video} muted playsInline aria-label="Your camera" className="aspect-[4/3] w-full max-w-60 -scale-x-100 rounded-md bg-picture object-cover" />
      <figcaption role="status" data-testid="hand-status" className="body-sm mt-2 text-ink-secondary">
        {STATUS[status]}. The video stays on this device.
      </figcaption>
    </figure>
  );
}

function Brief({
  kind,
  ready: { title, mission, waveIndex, wave, waveLevel },
  camera,
  hand,
  onCamera,
  onStart,
}: {
  kind: MissionKind;
  ready: Ready;
  camera: boolean;
  hand: HandStatus;
  onCamera: (on: boolean) => void;
  onStart: () => void;
}) {
  const last = waveIndex > 0 ? waveStats(mission, waveIndex - 1) : null;
  const failed = camera && (hand === "blocked" || hand === "no-camera" || hand === "failed");
  const waitingForHand = camera && !failed && hand !== "tracking";
  return (
    <section className={CARD}>
      <p className="label text-violet-600">
        Wave {waveIndex + 1} of {WAVES}, level {mission.level}
      </p>
      <h2 className="heading-md mt-1 text-ink">{waveIndex === 0 ? title : wave.title}</h2>
      {last ? (
        <dl className="mt-4 flex flex-wrap gap-3">
          {[
            { label: "Last wave", value: `${last.right} of ${last.total}` },
            { label: "Usual time", value: last.averageMs === null ? "None yet" : `${(last.averageMs / 1000).toFixed(1)} s` },
            { label: "Levels so far", value: mission.path.map((step) => step.level).join(", ") },
          ].map((fact) => (
            <div key={fact.label} className="rounded-md bg-pill-ground px-4 py-2">
              <dt className="body-sm text-ink-muted">{fact.label}</dt>
              <dd className="title text-violet-600">{fact.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <p className="body mt-4 text-ink-secondary">{wave.story}</p>
      <div className="mt-5 rounded-md border-2 border-violet-300 bg-violet-100 p-4 sm:p-5">
        <h3 className="label text-violet-700">Your Rule</h3>
        <p data-testid="rule" className="heading-sm mt-1 text-ink">
          {ruleText(wave.rule, waveLevel)}
        </p>
      </div>
      {kind === "dock" ? (
        <fieldset className="mt-6">
          <legend className="title text-ink">How Do You Want to Play?</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {[
              { on: false, name: "Touch, Mouse or Keys", text: "Drag each shape, tap a dock, or press its number." },
              { on: true, name: "Hand Camera", text: "Optional. Close your hand to grab, open it to drop." },
            ].map((way) => (
              <label
                key={way.name}
                className={`flex min-h-11 cursor-pointer gap-3 rounded-md border-2 p-4 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-violet-300 ${camera === way.on ? "border-violet-600 bg-violet-100" : "border-line bg-card"}`}
              >
                <input type="radio" name="input" checked={camera === way.on} onChange={() => onCamera(way.on)} className="mt-1 accent-violet-600" />
                <span>
                  <span className="title block text-ink">{way.name}</span>
                  <span className="body-sm text-ink-secondary">{way.text}</span>
                </span>
              </label>
            ))}
          </div>
          {failed ? (
            <Notice className="mt-4" status="needs-attention" title="The camera is not ready">
              {hand === "blocked"
                ? "This site may not use the camera. You can allow it in the browser, or play with touch, mouse or keys."
                : hand === "no-camera"
                  ? "No camera was found. You can play with touch, mouse or keys."
                  : "Hand control did not start here. You can play with touch, mouse or keys."}
            </Notice>
          ) : null}
        </fieldset>
      ) : (
        <p className="body-sm mt-4 text-ink-muted">Tap the board, or press the space bar.</p>
      )}
      <div className="mt-6 pb-1">
        <Button size="lg" icon="arrow" onClick={onStart} disabled={waitingForHand}>
          {waitingForHand ? "Show Your Hand First" : `Start Wave ${waveIndex + 1}`}
        </Button>
      </div>
    </section>
  );
}

function Play({
  ready,
  timeFor,
  handRef,
  onSay,
  onMove,
  onDone,
}: {
  ready: Ready;
  timeFor: (level: number) => number;
  handRef: HandListener | null;
  onSay: (text: string) => void;
  onMove: (text: string) => void;
  onDone: (mission: MissionState) => void;
}) {
  const { wave, waveIndex, waveLevel, deck } = ready;
  const [mission, setMission] = useState(ready.mission);
  const [paused, setPaused] = useState(false);
  const area = useRef<HTMLElement>(null);

  const score = useCallback(
    (stimulus: Stimulus, allowedMs: number, reply: Answer) => {
      if (stimulus.lead) return true;
      const step = answer(mission, { wave, waveIndex, stimulus, allowedMs, reply });
      setMission(step.mission);
      if (step.moved) {
        const why = explainMove(step.moved.reason, step.moved.level > mission.level);
        onSay(why);
        onMove(why);
      } else if (step.mission.missesInARow === HINT_AFTER) {
        onSay(wave.hint);
      } else if (step.mission.streak === STREAK_TO_PRAISE) {
        onSay("Six in a row. You have found your rhythm.");
      }
      return step.correct;
    },
    [mission, onMove, onSay, wave, waveIndex],
  );

  const run = useWave({
    deck,
    running: !paused,
    timeAllowed: () => timeFor(mission.level),
    onReply: score,
    onDone: () => onDone(mission),
  });

  useEffect(() => {
    area.current?.focus();
    // Nobody should lose points for a shape they could not see.
    const hide = () => document.hidden && setPaused(true);
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);

  const { rule } = wave;
  return (
    <section ref={area} tabIndex={-1} aria-label={`Wave ${waveIndex + 1}`} className="rounded-xl bg-card p-4 shadow-card outline-none sm:p-6">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p data-testid="rule" className="title min-w-0 text-ink">
          {ruleText(rule, waveLevel)}
        </p>
        <Button variant="charcoal" className="shrink-0" disabled={paused} onClick={() => setPaused(true)}>
          Pause
        </Button>
      </div>
      <ProgressBar
        space="cogni"
        label={`Wave ${waveIndex + 1} of ${WAVES}`}
        value={(Math.max(0, run.index) / deck.length) * 100}
        detail={`Level ${mission.level}, streak ${mission.streak}`}
      />
      <div className="relative mt-4">
        <div inert={paused}>
          {rule.kind === "dock" ? (
            <DockBoard rule={rule} run={run} running={!paused} handRef={handRef} />
          ) : (
            <PressBoard
              run={run}
              running={!paused}
              label={rule.kind === "echo" ? "Match" : "Catch"}
              spread={rule.kind === "signal"}
              clutter={rule.kind === "signal" ? clutter(waveLevel) : 0}
            />
          )}
        </div>
        {paused ? (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-5 rounded-xl bg-card/95">
            <p className="heading-md text-ink">Paused</p>
            <Button autoFocus onClick={() => setPaused(false)}>
              Keep Playing
            </Button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
