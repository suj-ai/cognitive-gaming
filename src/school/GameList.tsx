"use client";

import { Icon, SkillTag } from "@/brand";
import { gamesFor, isOwnGame } from "@/games/catalog";
import type { Game } from "@/games/types";
import { currentLevel } from "@/lib/training/progression";
import type { SkillId, Student } from "@/lib/training/types";

/** The games for one skill. Games that have not been moved over yet cannot be opened. */
export function GameList({ skill, student, onPlay }: { skill: SkillId; student: Student; onPlay: (game: Game) => void }) {
  return (
    <ul className="space-y-3">
      {gamesFor(skill, student.grade).map((game) => (
        <li key={game.id}>
          <button
            type="button"
            disabled={!game.load}
            onClick={() => onPlay(game)}
            className="flex w-full items-center justify-between gap-4 rounded-md border border-line bg-card px-4 py-3 text-left focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-violet-300 enabled:hover:border-violet-600 enabled:hover:bg-pill-ground disabled:bg-wash"
          >
            <span>
              <span className="title block text-ink">{game.title}</span>
              {isOwnGame(game) ? <span className="label block text-violet-600">Made for Grade {student.grade}</span> : null}
              <span className="body-sm block text-ink-muted">{game.description}</span>
              {game.load ? (
                <span className="label mt-1 block text-violet-600">
                  Level {currentLevel(student, game.id, isOwnGame(game))}, about {game.minutes} minutes
                </span>
              ) : null}
            </span>
            {game.load ? (
              <span className="shrink-0 text-violet-600">
                <Icon name="play" size={22} />
              </span>
            ) : (
              <SkillTag className="shrink-0">Coming soon</SkillTag>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}
