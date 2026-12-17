"use client";

import { useState } from "react";

import { BarList, Button, EmptyState, Headline, LineChart, Notice, SkillTag } from "@/brand";
import { gameTitle } from "@/games/catalog";
import { forClaude } from "@/games/mission/ai";
import type { Insight, InsightRequest } from "@/lib/ai/schemas";
import { compare, latestAndUsual, measured, variedMore, type NumberMetric } from "@/lib/training/metrics";
import { currentLevel, overallScore, skillScore } from "@/lib/training/progression";
import { SKILLS } from "@/lib/training/skills";
import type { InputKind, Student } from "@/lib/training/types";
import { builtInInsight } from "@/staff/insight";

const CARD = "rounded-md bg-card p-6 shadow-card";
const CHART_POINTS = 8;
const TABLE_ROWS = 12;

const day = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });
const seconds = (ms: number | null) => (ms === null ? "None yet" : `${(ms / 1000).toFixed(2)} s`);
const percent = (value: number | null) => (value === null ? "None yet" : `${Math.round(value)}%`);
const ratio = (value: number | null) => (value === null ? "Too few answers" : value.toFixed(2));

const MEASURES: Array<{ id: NumberMetric; name: string; means: string; show: (value: number | null) => string; words?: { higher: string; lower: string } }> = [
  { id: "accuracy", name: "Accuracy Index", means: "Answers that were right.", show: percent },
  { id: "processingSpeedMs", name: "Processing Speed", means: "Typical time to a right answer.", show: seconds, words: { higher: "slower this time", lower: "faster this time" } },
  { id: "rtVariability", name: "Response Time Variability", means: "How much those times spread. Lower is steadier.", show: ratio, words: { higher: "less even this time", lower: "steadier this time" } },
  { id: "selectiveAttention", name: "Selective Attention", means: "Targets caught, less decoys caught.", show: percent },
  { id: "impulseControl", name: "Impulse Control Index", means: "Decoys left alone.", show: percent },
  { id: "endurance", name: "Cognitive Endurance Index", means: "How well the end held up against the start.", show: percent },
];

const PLAYED_WITH: Record<InputKind, string> = { tap: "Tapping", drag: "Dragging", keys: "Keyboard", hand: "Hand camera" };

async function writeSummary(request: InsightRequest): Promise<Insight | null> {
  try {
    const response = await fetch("/api/ai/insight", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(45_000),
    });
    return response.ok ? ((await response.json()) as Insight) : null;
  } catch {
    return null;
  }
}

/** Everything one student's missions show, for a teacher. */
export function StudentReport({ student, onClose }: { student: Student; onClose: () => void }) {
  const missions = measured(student.sessions);
  const [last] = missions;
  const charted = missions.slice(0, CHART_POINTS).reverse();
  const facts = [
    { label: "Overall score", value: String(overallScore(student.sessions) ?? "None yet") },
    { label: "Missions played", value: String(missions.length) },
    { label: "Mission level now", value: last ? String(currentLevel(student, last.gameId)) : "None yet" },
    { label: "Last played", value: student.sessions[0] ? day.format(new Date(student.sessions[0].finishedAt)) : "Not yet" },
  ];
  const path = last?.path ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Headline as="h2" size="lg" first={student.name} second="Student Report" />
        <Button variant="charcoal" onClick={onClose}>
          Back to Class
        </Button>
      </div>
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {facts.map((fact) => (
          <div key={fact.label} className={`${CARD} flex flex-col-reverse`}>
            <dt className="body-sm text-ink-muted">{fact.label}</dt>
            <dd className="heading-md text-violet-600">{fact.value}</dd>
          </div>
        ))}
      </dl>

      {last ? (
        <>
          {variedMore(student.sessions) ? (
            <Notice status="information" title="Attention moved around more than usual">
              Response times in the last mission were less even than this student&apos;s own earlier ones. One session can
              have many reasons, such as a late night or a noisy room.
            </Notice>
          ) : null}
          <section aria-labelledby="measures">
            <h3 id="measures" className="heading-sm text-ink">
              Six Measures
            </h3>
            <p className="body-sm mt-1 text-ink-secondary">
              From the last mission, next to this student&apos;s own usual. Never compared with classmates.
            </p>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {MEASURES.map((measure) => (
                <Measure
                  key={measure.id}
                  measure={measure}
                  {...latestAndUsual(student.sessions, measure.id)}
                  change={compare(student.sessions, measure.id)}
                />
              ))}
            </ul>
          </section>
          <Summary student={student} />
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
            {charted.length > 1 ? (
              <LineChart
                title="Attention Over Time"
                measure="Percent, for each mission"
                unit="mission on"
                labels={charted.map((session) => day.format(new Date(session.finishedAt)))}
                series={[
                  { name: "Accuracy", values: charted.map((session) => session.accuracy) },
                  { name: "Attention", values: charted.map((session) => session.metrics.selectiveAttention) },
                  { name: "Control", values: charted.map((session) => session.metrics.impulseControl) },
                ]}
              />
            ) : null}
            {charted.length > 1 ? (
              <LineChart
                title="Level Over Time"
                measure="Level at the end of each mission, 1 to 10"
                unit="mission on"
                max={10}
                labels={charted.map((session) => day.format(new Date(session.finishedAt)))}
                series={[{ name: "Level", values: charted.map((session) => session.nextLevel) }]}
              />
            ) : null}
            {path.length > 1 ? (
              <LineChart
                title="Level During the Last Mission"
                measure="Level after each change, by number of answers"
                unit="answer"
                max={10}
                labels={path.map((step) => step.at)}
                series={[{ name: "Level", values: path.map((step) => step.level) }]}
              />
            ) : null}
            <BarList
              title="Right Answers by Level"
              measure="Percent, in the last mission"
              items={last.metrics.levels.map(({ level, right, total }) => ({
                label: `Level ${level}`,
                value: Math.round((right / Math.max(1, total)) * 100),
              }))}
            />
          </div>
        </>
      ) : (
        <EmptyState space="cogni" title="Missions Will Show Here" text="This student has played puzzle games, but no mission yet." />
      )}

      <section className={CARD}>
        <h3 className="heading-sm text-ink">Recent Games</h3>
        <div className="mt-4 overflow-x-auto" tabIndex={0} role="group" aria-label="Recent games">
          <table className="body-sm w-full min-w-xl text-left text-ink">
            <thead className="text-ink-muted">
              <tr className="border-b border-line">
                {["Date", "Game", "Level", "Right", "Usual time", "Played with"].map((name) => (
                  <th key={name} scope="col" className="py-2 pr-4 font-semibold">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {student.sessions.slice(0, TABLE_ROWS).map((session) => (
                <tr key={session.id}>
                  <td className="py-2 pr-4 whitespace-nowrap">{day.format(new Date(session.finishedAt))}</td>
                  <td className="py-2 pr-4">{gameTitle(session.gameId)}</td>
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {session.level === session.nextLevel ? session.level : `${session.level} to ${session.nextLevel}`}
                  </td>
                  <td className="py-2 pr-4">{session.accuracy}%</td>
                  <td className="py-2 pr-4 whitespace-nowrap">{seconds(session.metrics?.processingSpeedMs ?? session.avgResponseMs)}</td>
                  <td className="py-2 pr-4">{session.metrics ? PLAYED_WITH[session.metrics.input] : "Puzzle"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <p className="body-sm text-ink-muted">
        These numbers describe play in these games. They support monitoring. They are not a diagnosis, and they should not
        be used for marks.
      </p>
    </div>
  );
}

function Measure({
  measure,
  latest,
  usual,
  change,
}: {
  measure: (typeof MEASURES)[number];
  latest: number | null;
  usual: number | null;
  change: ReturnType<typeof compare>;
}) {
  const words = { higher: "higher this time", lower: "lower this time", same: "about the same", ...measure.words };
  return (
    <li className={CARD}>
      <h4 className="title text-ink">{measure.name}</h4>
      <p className="heading-md mt-1 text-violet-600">{measure.show(latest)}</p>
      <p className="body-sm text-ink-secondary">{measure.means}</p>
      <p className="label mt-3 text-ink-muted">
        {usual === null ? "No usual yet to compare with" : `Usual ${measure.show(usual)}${change ? `, ${words[change]}` : ""}`}
      </p>
    </li>
  );
}

function Summary({ student }: { student: Student }) {
  const [state, setState] = useState<{ insight: Insight; byAi: boolean } | "writing" | null>(null);

  const write = async () => {
    setState("writing");
    const missions = measured(student.sessions).slice(0, 12);
    const insight = await writeSummary({
      grade: student.grade,
      sessions: forClaude(missions).map((session, index) => ({
        ...session,
        game: gameTitle(missions[index].gameId),
        input: missions[index].metrics.input,
      })),
      skills: SKILLS.flatMap((skill) => {
        const score = skillScore(student.sessions, skill.id);
        return score === null ? [] : [{ skill: skill.name, score }];
      }),
    });
    setState({ insight: insight ?? builtInInsight(student.sessions), byAi: insight !== null });
  };

  const done = state !== null && state !== "writing" ? state : null;
  return (
    <section className={CARD}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="heading-sm text-ink">Summary for the Teacher</h3>
          <p className="body-sm text-ink-secondary">
            Nova reads the numbers above, without the student&apos;s name, and suggests what to try in class.
          </p>
        </div>
        {done ? (
          <SkillTag>{done.byAi ? "Written by AI" : "Built-in summary"}</SkillTag>
        ) : (
          <Button loading={state === "writing"} loadingLabel="Writing the summary" onClick={() => void write()}>
            Write a Summary
          </Button>
        )}
      </div>
      {done ? (
        <div role="status" className="mt-5 space-y-5">
          <p className="body text-ink">{done.insight.summary}</p>
          <div className="grid gap-5 md:grid-cols-2">
            <Points title="Going Well" items={done.insight.strengths} none="Nothing stands out yet." />
            <Points title="Keep an Eye On" items={done.insight.watch} none="Nothing stands out." />
          </div>
          <div>
            <h4 className="title text-ink">Try in Class</h4>
            <ul className="mt-2 grid gap-3 md:grid-cols-3">
              {done.insight.strategies.map((strategy) => (
                <li key={strategy.title} className="rounded-md bg-pill-ground p-4">
                  <p className="title text-ink">{strategy.title}</p>
                  <p className="body-sm mt-1 text-ink-secondary">{strategy.how}</p>
                </li>
              ))}
            </ul>
          </div>
          <p className="body-sm text-ink-muted">
            {done.byAi ? "AI can be wrong. Check it against what you see in class." : "AI is not connected, so this comes from fixed rules."}
          </p>
        </div>
      ) : null}
    </section>
  );
}

function Points({ title, items, none }: { title: string; items: string[]; none: string }) {
  return (
    <div>
      <h4 className="title text-ink">{title}</h4>
      {items.length === 0 ? (
        <p className="body-sm mt-1 text-ink-muted">{none}</p>
      ) : (
        <ul className="body-sm mt-1 list-disc space-y-1 pl-5 text-ink-secondary">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
