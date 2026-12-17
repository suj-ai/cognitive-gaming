"use client";

import { useEffect, useState, type ComponentType } from "react";

import { Button, DoneMark, IconButton, Notice, PetalLoader } from "@/brand";
import { errorMessage, studentStore } from "@/data";
import { isOwnGame } from "@/games/catalog";
import { questionsIn } from "@/games/questions";
import type { Game, GameProps } from "@/games/types";
import { currentLevel, toSession } from "@/lib/training/progression";
import { getSkill } from "@/lib/training/skills";
import type { GameResult, Session, Student, Trial } from "@/lib/training/types";

type Finished = { session: Session; trials: Trial[] };
type SaveState = { status: "saving" | "saved" } | { status: "failed"; message: string };

/** Runs one game, then works out the result, saves it and shows it. */
export function GameScreen({
  game,
  student,
  onSaved,
  onClose,
}: {
  game: Game;
  student: Student;
  onSaved: (student: Student) => void;
  onClose: () => void;
}) {
  const [Play, setPlay] = useState<ComponentType<GameProps> | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [seen, setSeen] = useState<string[]>([]);
  const [level, setLevel] = useState(() => currentLevel(student, game.id, isOwnGame(game)));
  const [round, setRound] = useState(0);
  const [finished, setFinished] = useState<Finished | null>(null);
  const [save, setSave] = useState<SaveState>({ status: "saving" });

  useEffect(() => {
    let live = true;
    if (!game.load) return;
    Promise.all([
      game.load(),
      // Without this list a question may repeat early, which is better than no game.
      studentStore.seenQuestions(student.id, game.id).catch(() => []),
    ]).then(
      ([loaded, questions]) => {
        if (!live) return;
        setSeen(questions);
        setPlay(() => loaded.default);
      },
      () => live && setLoadFailed(true),
    );
    return () => {
      live = false;
    };
  }, [game, student.id]);

  const store = async ({ session, trials }: Finished) => {
    setSave({ status: "saving" });
    try {
      onSaved(await studentStore.saveSession(student, session, trials));
      setSave({ status: "saved" });
    } catch (error) {
      setSave({ status: "failed", message: errorMessage(error) });
    }
  };

  const finish = (result: GameResult) => {
    const now = new Date();
    const played = result.trials.reduce((sum, trial) => sum + (trial.responseMs ?? 0), 0);
    const done = {
      session: toSession({
        id: crypto.randomUUID(),
        gameId: game.id,
        skill: game.skill,
        level,
        startedAt: new Date(now.getTime() - played).toISOString(),
        finishedAt: now.toISOString(),
        result,
      }),
      trials: result.trials,
    };
    setFinished(done);
    void store(done);
  };

  const again = () => {
    if (finished) {
      setLevel(finished.session.nextLevel);
      setSeen([...questionsIn(finished.trials), ...seen]);
    }
    setFinished(null);
    setRound(round + 1);
  };

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-wash" style={{ background: "var(--gradient-wash)" }}>
      <div className={`mx-auto px-5 py-6 sm:py-10 ${game.mission && !finished ? "max-w-6xl" : "max-w-4xl"}`}>
        <header className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h1 className="heading-md text-ink">{game.title}</h1>
            <p className="body-sm text-ink-muted">
              {getSkill(game.skill).name}, starting at level {level}
            </p>
          </div>
          <IconButton icon="close" label="Back to class" onClick={onClose} />
        </header>
        {finished ? (
          <Result finished={finished} save={save} onRetry={() => void store(finished)} onAgain={again} onClose={onClose} />
        ) : loadFailed ? (
          <Notice
            status="needs-attention"
            title={`${game.title} did not open`}
            action={<Button onClick={() => window.location.reload()}>Open Again</Button>}
          >
            Check the connection. Saved results are safe.
          </Notice>
        ) : Play ? (
          <Play
            key={round}
            level={level}
            seen={seen}
            grade={student.grade}
            history={student.sessions.filter((session) => session.gameId === game.id)}
            onFinish={finish}
          />
        ) : (
          <div className="flex justify-center py-24">
            <PetalLoader space="cogni" label={`Opening ${game.title}`} />
          </div>
        )}
      </div>
    </div>
  );
}

function Result({
  finished: { session },
  save,
  onRetry,
  onAgain,
  onClose,
}: {
  finished: Finished;
  save: SaveState;
  onRetry: () => void;
  onAgain: () => void;
  onClose: () => void;
}) {
  const move = session.nextLevel - session.level;
  const facts = [
    { label: "Accuracy", value: `${session.accuracy}%` },
    { label: "Best streak", value: String(session.bestStreak) },
    { label: "XP earned", value: `+${session.xp}` },
    { label: move > 0 ? "Level up" : move < 0 ? "Next time, level" : "Level", value: String(session.nextLevel) },
  ];
  return (
    <section className="rounded-xl bg-card p-6 shadow-card sm:p-10">
      <DoneMark space="cogni" label="Game complete" hint={session.summary} />
      <dl className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {facts.map((fact) => (
          <div key={fact.label} className="flex flex-col-reverse rounded-md bg-pill-ground p-4 text-center">
            <dt className="body-sm text-ink-muted">{fact.label}</dt>
            <dd className="heading-md text-violet-600">{fact.value}</dd>
          </div>
        ))}
      </dl>
      {save.status === "failed" ? (
        <Notice
          className="mt-6"
          status="needs-attention"
          title="Your result is not saved yet"
          action={
            <Button variant="charcoal" onClick={onRetry}>
              Save Again
            </Button>
          }
        >
          {save.message}
        </Notice>
      ) : (
        <p role="status" className="body-sm mt-6 text-center text-ink-muted">
          {save.status === "saving" ? "Saving your result" : "Result saved"}
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-center gap-4 pb-2">
        <Button onClick={onAgain} disabled={save.status === "saving"}>
          Play Again
        </Button>
        <Button variant="charcoal" onClick={onClose}>
          Back to Class
        </Button>
      </div>
    </section>
  );
}
