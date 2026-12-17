"use client";

import { useState } from "react";

import { Button, tokens } from "@/brand";
import { useClimb } from "@/games/climb/useClimb";
import { Feedback, GameFrame } from "@/games/GameFrame";
import { buildMachineRound, switchName, type MachineRound } from "@/games/mystery-machine/puzzle";
import { Options } from "@/games/Options";
import type { GameProps } from "@/games/types";
import type { Run } from "@/games/useRun";

const ROUNDS = 6;

type Test = { on: boolean[]; lit: boolean };

export default function MysteryMachine({ level, onFinish }: GameProps) {
  const { run, round } = useClimb({
    total: ROUNDS,
    start: level,
    first: () => buildMachineRound(level),
    make: buildMachineRound,
    onFinish,
    summarize: (correct) => `Worked out ${correct} of ${ROUNDS} machines.`,
  });
  return (
    <GameFrame run={run} rule="Set the switches, run tests, and find the rule that lights the lamp">
      <Machine key={run.index} round={round} run={run} />
    </GameFrame>
  );
}

function Lamp({ lit }: { lit: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className="mx-auto h-24 w-24" aria-hidden>
      {lit ? <circle cx="32" cy="27" r="27" fill={tokens["chart-3"]} opacity="0.2" /> : null}
      <path
        d="M32 8a19 19 0 0 0-11 34.5c1.6 1.2 2 2.6 2 4.5h18c0-1.9.4-3.3 2-4.5A19 19 0 0 0 32 8z"
        fill={lit ? tokens["chart-3"] : tokens.disabled}
      />
      <rect x="23" y="49" width="18" height="4" rx="2" fill={tokens.charcoal} />
      <rect x="26" y="55" width="12" height="4" rx="2" fill={tokens.charcoal} />
    </svg>
  );
}

const describeSwitches = (on: boolean[]) => {
  const names = on.flatMap((value, index) => (value ? [switchName(index)] : []));
  return names.length > 0 ? `${names.join(" + ")} on` : "All off";
};

function Machine({ round, run }: { round: MachineRound; run: Run }) {
  const { switchCount, rules, answer, budget } = round;
  const [on, setOn] = useState<boolean[]>(() => Array.from({ length: switchCount }, () => false));
  const [tests, setTests] = useState<Test[]>([]);
  /** Null once a switch moves, until the next test. */
  const [lamp, setLamp] = useState<boolean | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const left = budget - tests.length;
  const revealed = run.lastCorrect !== null;

  return (
    <>
      <div className="grid gap-6 md:grid-cols-[1.2fr_1fr]">
        <div className="rounded-md bg-tag p-5 text-center">
          <Lamp lit={lamp === true} />
          <p role="status" className="body-sm mt-2 font-semibold text-ink">
            {lamp === null ? "Not tested yet" : lamp ? "The lamp is on" : "The lamp stays off"}
          </p>
          <div className="my-5 flex flex-wrap justify-center gap-2">
            {on.map((value, index) => (
              <button
                key={index}
                type="button"
                role="switch"
                aria-checked={value}
                aria-label={`Switch ${switchName(index)}`}
                disabled={revealed}
                onClick={() => {
                  setOn(on.map((current, at) => (at === index ? !current : current)));
                  setLamp(null);
                }}
                className={`flex h-16 w-12 flex-col items-center justify-between rounded-sm border-2 py-2 text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-violet-300 ${
                  value ? "border-violet-600 bg-violet-100" : "border-field-line bg-card"
                }`}
              >
                <span className="title">{switchName(index)}</span>
                <span className="label">{value ? "On" : "Off"}</span>
              </button>
            ))}
          </div>
          {revealed ? null : (
            <Button
              disabled={left <= 0}
              onClick={() => {
                const lit = answer.test(on);
                setLamp(lit);
                setTests([...tests, { on, lit }]);
              }}
            >
              {left > 0 ? `Run a Test (${left} Left)` : "No Tests Left"}
            </Button>
          )}
        </div>
        <div>
          <h2 className="title text-ink">Your Test Notes</h2>
          {tests.length === 0 ? (
            <p className="body-sm mt-2 text-ink-secondary">
              Choose tests that would come out differently for different rules.
            </p>
          ) : (
            <ol className="body-sm mt-3 space-y-2">
              {tests.map((test, index) => (
                <li key={index} className="flex justify-between gap-3 rounded-sm bg-wash px-4 py-2 text-ink">
                  <span>{describeSwitches(test.on)}</span>
                  <span className={test.lit ? "font-semibold text-violet-600" : "text-ink-muted"}>
                    {test.lit ? "Lamp on" : "Lamp off"}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
      <p className="title mb-4 mt-6 text-ink">One of these is the rule. Answer when you know.</p>
      <Options
        options={rules.map((rule) => rule.text)}
        answer={answer.text}
        chosen={chosen}
        revealed={revealed}
        onChoose={(option) => {
          setChosen(option);
          const notes = tests.map((test) => `${describeSwitches(test.on)}, lamp ${test.lit ? "on" : "off"}`);
          run.submit({
            correct: option === answer.text,
            prompt: `Tests: ${notes.join("; ") || "none"}`,
            answer: option,
            expected: answer.text,
            detail: { tests: tests.length, budget },
          });
        }}
      />
      <Feedback run={run}>
        The rule was “{answer.text}”. You used {tests.length} of {budget} tests.
      </Feedback>
    </>
  );
}
