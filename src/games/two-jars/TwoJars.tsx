"use client";

import { useState } from "react";

import { Button, tokens } from "@/brand";
import { Feedback, GameFrame } from "@/games/GameFrame";
import { blueJarChance, buildJarRun, JAR_TARGET, type JarRun } from "@/games/two-jars/puzzle";
import type { GameProps } from "@/games/types";
import { useRun, type Run } from "@/games/useRun";

/** Blue and orange stay apart for students with colour blindness. */
const marble = (blue: boolean) => ({ background: blue ? tokens["chart-4"] : tokens["chart-3"] });

export default function TwoJars({ level, onFinish }: GameProps) {
  const [game] = useState(() => buildJarRun(level));
  const [left, setLeft] = useState(game.budget);
  const run = useRun({
    total: game.rounds.length,
    onFinish,
    summarize: (correct) => `Made ${correct} of ${game.rounds.length} well-judged decisions.`,
  });
  return (
    <GameFrame run={run} rule="One jar was picked in secret. Draw marbles to work out which">
      <Round
        key={run.index}
        share={game.share}
        round={game.rounds[run.index]}
        left={left}
        onDraw={() => setLeft(left - 1)}
        run={run}
      />
    </GameFrame>
  );
}

/** A jar with twenty marbles that show its mix. */
function Jar({ blue, name, mix }: { blue: number; name: string; mix: string }) {
  return (
    <figure className="flex flex-col items-center gap-2">
      <div
        aria-hidden
        className="grid w-28 grid-cols-5 gap-1.5 rounded-b-xl rounded-t-sm border-2 border-field-line bg-wash p-3"
      >
        {Array.from({ length: 20 }, (_, index) => (
          // Spreads the rarer colour through the jar.
          <span
            key={index}
            className="aspect-square rounded-full"
            style={marble(Math.floor((index + 1) * blue + 1e-9) > Math.floor(index * blue + 1e-9))}
          />
        ))}
      </div>
      <figcaption className="text-center">
        <span className="title block text-ink">{name}</span>
        <span className="body-sm text-ink-muted">{mix}</span>
      </figcaption>
    </figure>
  );
}

function Round({
  share,
  round,
  left,
  onDraw,
  run,
}: {
  share: number;
  round: JarRun["rounds"][number];
  left: number;
  onDraw: () => void;
  run: Run;
}) {
  const [drawn, setDrawn] = useState(0);
  const [choice, setChoice] = useState<"blue" | "orange" | null>(null);
  const seen = round.marbles.slice(0, drawn);
  const blue = seen.filter(Boolean).length;
  const orange = drawn - blue;
  const chanceOf = (jar: "blue" | "orange") => {
    const chance = blueJarChance(blue, orange, share);
    return jar === "blue" ? chance : 1 - chance;
  };
  const percent = Math.round(share * 100);
  const chosenChance = choice ? chanceOf(choice) : 0;
  const secret = round.mostlyBlue ? "blue" : "orange";

  const decide = (jar: "blue" | "orange") => {
    const chance = chanceOf(jar);
    setChoice(jar);
    run.submit({
      // Judges the decision, not the luck. A good call can still meet the wrong jar.
      correct: chance >= JAR_TARGET,
      credit: Math.min(1, chance / JAR_TARGET),
      prompt: `Drew ${blue} blue and ${orange} orange from a ${percent}% jar`,
      answer: `${jar === "blue" ? "Blue" : "Orange"} jar, ${Math.round(chance * 100)}% likely`,
      expected: "Decide at about 90% sure",
      detail: { blue, orange, secret, drawsLeft: left },
    });
  };

  return (
    <>
      <div className="flex items-end justify-center gap-8 sm:gap-14">
        <Jar blue={share} name="Blue Jar" mix={`${percent}% blue`} />
        <Jar blue={1 - share} name="Orange Jar" mix={`${percent}% orange`} />
      </div>
      <div
        role="img"
        aria-label={`Drawn so far: ${blue} blue and ${orange} orange`}
        className="mx-auto mt-6 flex min-h-16 max-w-xl flex-wrap items-center justify-center gap-2 rounded-md bg-tag p-4"
      >
        {drawn === 0 ? (
          <span className="body-sm text-ink-muted">No marbles drawn yet</span>
        ) : (
          seen.map((isBlue, index) => <span key={index} className="h-7 w-7 rounded-full" style={marble(isBlue)} />)
        )}
      </div>
      {choice === null ? (
        <div className="mt-6 flex flex-col items-center gap-5">
          <Button
            disabled={left <= 0}
            onClick={() => {
              setDrawn(drawn + 1);
              onDraw();
            }}
          >
            Draw a Marble
          </Button>
          <p className="body-sm text-center text-ink-secondary">
            {left > 0
              ? `${left} ${left === 1 ? "draw" : "draws"} left for the whole game. Decide when you are about 90% sure.`
              : "No draws left. Decide with what you know."}
          </p>
          <div className="flex flex-wrap justify-center gap-4 pb-1">
            <Button variant="charcoal" onClick={() => decide("blue")}>
              It Is the Blue Jar
            </Button>
            <Button variant="charcoal" onClick={() => decide("orange")}>
              It Is the Orange Jar
            </Button>
          </div>
        </div>
      ) : (
        <Feedback run={run} title={run.lastCorrect ? "Well judged" : chosenChance < 0.5 ? "Look again" : "Too soon"}>
          The marbles made your jar {Math.round(chosenChance * 100)}% likely. It was the {secret} jar
          {run.lastCorrect && choice !== secret
            ? ". Bad luck, but still a good decision."
            : !run.lastCorrect && choice === secret
              ? ", so you got lucky this time."
              : "."}
        </Feedback>
      )}
    </>
  );
}
