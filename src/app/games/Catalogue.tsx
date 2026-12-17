"use client";

import Link from "next/link";
import { useState } from "react";

import { Button, Headline, SkillTag, tokens } from "@/brand";
import { GAMES, gradesText, isFor, isOwnGame } from "@/games/catalog";
import type { Game } from "@/games/types";
import { gradeName, SKILLS, getSkill } from "@/lib/training/skills";
import { GRADES, type Grade, type SkillId } from "@/lib/training/types";

const FOCUS = "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-violet-300";

function Filter({ label, chosen, onChoose }: { label: string; chosen: boolean; onChoose: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={chosen}
      onClick={onChoose}
      className={`min-h-11 min-w-11 rounded-pill border px-4 text-sm font-semibold ${FOCUS} ${
        chosen ? "border-violet-600 bg-violet-100 text-violet-700" : "border-line bg-card text-ink hover:border-violet-600"
      }`}
    >
      {label}
    </button>
  );
}

/** The twelve grades, with the ones a game suits filled in. */
function GradeStrip({ game }: { game: Game }) {
  return (
    <span aria-hidden className="mt-2 grid grid-cols-12 gap-0.5">
      {GRADES.map((grade) => (
        <span
          key={grade}
          className={`rounded-sm py-1 text-center text-xs font-semibold tabular-nums ${
            isFor(game, grade) ? "bg-violet-100 text-violet-700" : "bg-wash text-ink-muted"
          }`}
        >
          {grade}
        </span>
      ))}
    </span>
  );
}

function GameCard({ game }: { game: Game }) {
  const skill = getSkill(game.skill);
  return (
    <Link
      href={`/school?game=${game.id}`}
      className={`flex h-full flex-col rounded-md border border-line bg-card p-5 shadow-card hover:border-violet-600 hover:bg-pill-ground ${FOCUS}`}
    >
      <span className="label flex items-center gap-2 text-ink-secondary">
        <span className="h-1.5 w-8 rounded-pill" style={{ background: tokens[skill.accent] }} />
        {skill.name}, about {game.minutes} minutes
      </span>
      <h3 className="heading-sm mt-3 text-ink">{game.title}</h3>
      <span className="body-sm mt-1 text-ink-secondary">{game.description}</span>
      <span className="mt-4 block">
        <span className="title text-violet-700">{isOwnGame(game) ? `Made for ${gradesText(game)}` : gradesText(game)}</span>
        <GradeStrip game={game} />
      </span>
      <span className="mt-4 mb-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        <span className="label text-ink-muted">Level 1</span>
        <span className="body-sm text-ink">{game.levels[0]}</span>
        <span className="label text-ink-muted">Level 10</span>
        <span className="body-sm text-ink">{game.levels[1]}</span>
      </span>
      <span className="mt-auto">
        <SkillTag>{game.content === "claude" ? "Written by AI" : "New each time"}</SkillTag>
      </span>
    </Link>
  );
}

const GROUPS: Array<{ title: string; text: string; has: (game: Game) => boolean }> = [
  { title: "One Made for Each Class", text: "Only that grade gets it, so every class has a game of its own.", has: isOwnGame },
  { title: "Daily Missions", text: "The first game offered each day. It adapts to speed as well as accuracy.", has: (game) => Boolean(game.mission) },
  { title: "Shared Games", text: "Several grades play these, each starting at its own level.", has: (game) => !isOwnGame(game) && !game.mission },
];

/** Every game, and the classes it suits. */
export function Catalogue({ startGrade }: { startGrade: Grade | null }) {
  const [grade, setGrade] = useState(startGrade);
  const [skill, setSkill] = useState<SkillId | null>(null);
  const shown = GAMES.filter((game) => (grade === null || isFor(game, grade)) && (skill === null || game.skill === skill));
  return (
    <main className="mx-auto max-w-(--page-max) px-5 py-12 md:px-10 lg:px-20">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <Headline as="h1" first="Every Game," second="Grades 1 to 12" />
          <p className="body-lg mt-4 max-w-2xl text-ink-secondary">
            Every game has ten levels. In most of them, two right answers in a row move a student up, and the next puzzle is harder.
          </p>
        </div>
        <Button icon="arrow" href="/school">
          Enter the School
        </Button>
      </div>

      <div className="mt-10 space-y-4">
        <div role="group" aria-label="Grade" className="flex flex-wrap gap-2">
          <Filter label="All Grades" chosen={grade === null} onChoose={() => setGrade(null)} />
          {GRADES.map((item) => (
            <Filter key={item} label={gradeName(item)} chosen={grade === item} onChoose={() => setGrade(item)} />
          ))}
        </div>
        <div role="group" aria-label="Skill" className="flex flex-wrap gap-2">
          <Filter label="All Skills" chosen={skill === null} onChoose={() => setSkill(null)} />
          {SKILLS.map((item) => (
            <Filter key={item.id} label={item.name} chosen={skill === item.id} onChoose={() => setSkill(item.id)} />
          ))}
        </div>
        <p role="status" className="body-sm text-ink-muted">
          {shown.length} {shown.length === 1 ? "game" : "games"}
          {grade ? ` for ${gradeName(grade)}` : ""}
        </p>
      </div>

      {GROUPS.map(({ title, text, has }) => {
        const games = shown.filter(has);
        return games.length > 0 ? (
          <section key={title} className="mt-12">
            <h2 className="heading-md text-ink">{title}</h2>
            <p className="body mt-1 text-ink-secondary">{text}</p>
            <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {games.map((game) => (
                <li key={game.id}>
                  <GameCard game={game} />
                </li>
              ))}
            </ul>
          </section>
        ) : null;
      })}
    </main>
  );
}
