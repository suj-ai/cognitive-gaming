"use client";

import { Dialog, Meter } from "@/brand";
import { gameTitle } from "@/games/catalog";
import { skillScore } from "@/lib/training/progression";
import { SKILLS } from "@/lib/training/skills";
import type { Student } from "@/lib/training/types";

const date = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });

export function ProgressDialog({ student, onClose }: { student: Student; onClose: () => void }) {
  return (
    <Dialog open title={`${student.name}'s Progress`} onClose={onClose}>
      <div className="space-y-5">
        {SKILLS.map((skill) => {
          const score = skillScore(student.sessions, skill.id);
          return (
            <Meter
              key={skill.id}
              label={skill.name}
              value={score ?? 0}
              display={score === null ? "Not started" : String(score)}
            />
          );
        })}
      </div>
      <h3 className="title mt-8 text-ink">Recent Games</h3>
      {student.sessions.length === 0 ? (
        <p className="body-sm mt-1 text-ink-muted">Finished games will show here.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {student.sessions.slice(0, 5).map((session) => (
            <li key={session.id} className="body-sm flex justify-between gap-4 py-2 text-ink">
              <span>{gameTitle(session.gameId)}</span>
              <span className="whitespace-nowrap text-ink-muted">
                Level {session.level}, {session.accuracy}%, {date.format(new Date(session.finishedAt))}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="body-sm mt-6 text-ink-muted">
        Scores run from 0 to 100 and measure progress in these games. They are not a test result or a diagnosis.
      </p>
    </Dialog>
  );
}
