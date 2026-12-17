"use client";

import { useState, type FormEvent } from "react";

import { BarList, Button, Dialog, EmptyState, Field, IconButton, ProgressTable } from "@/brand";
import { isSampleSchool, staffStore, type StaffClass, type StaffStudent } from "@/data";
import { overallScore, skillScore, weeklyChange } from "@/lib/training/progression";
import { SKILLS } from "@/lib/training/skills";
import type { Seat, Student } from "@/lib/training/types";
import { LoginDialog } from "@/staff/LoginDialog";
import { parseNames } from "@/staff/parseNames";

const CARD = "rounded-md bg-card p-6 shadow-card";
const TEXT_BUTTON = "body-sm min-h-11 font-semibold text-violet-600 hover:text-violet-700";
const WEEK = 7 * 24 * 60 * 60 * 1000;

const average = (values: number[]) => Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);

const playedThisWeek = (student: Student, now: number) =>
  student.sessions.some((session) => now - Date.parse(session.finishedAt) < WEEK);

export function ClassPanel({
  entry,
  onChange,
  onReport,
}: {
  entry: StaffClass;
  onReport: (studentId: string) => void;
  onChange: (work: () => Promise<void>, done: string) => Promise<boolean>;
}) {
  const [now] = useState(() => Date.now());
  const [removing, setRemoving] = useState<Seat | null>(null);
  const [loginFor, setLoginFor] = useState<StaffStudent | null>(null);
  const [busy, setBusy] = useState(false);
  const { students } = entry;

  const started = students.filter((student) => student.sessions.length > 0);
  const waiting = students.filter((student) => student.sessions.length === 0);
  const active = students.filter((student) => playedThisWeek(student, now));
  const skills = SKILLS.flatMap((skill) => {
    const scores = students.map((student) => skillScore(student.sessions, skill.id)).filter((score) => score !== null);
    return scores.length > 0 ? [{ label: skill.name, value: average(scores) }] : [];
  });

  const addStudents = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const names = parseNames(String(new FormData(form).get("names")));
    if (names.length === 0) return;
    setBusy(true);
    if (await onChange(() => staffStore.addStudents(entry.id, names), "Class list updated")) form.reset();
    setBusy(false);
  };

  const remove = async () => {
    if (!removing) return;
    setBusy(true);
    await onChange(() => staffStore.removeStudent(removing.id), `${removing.name} removed`);
    setBusy(false);
    setRemoving(null);
  };

  const pauseChat = ({ id, name, chatPaused }: StaffStudent) =>
    onChange(
      () => staffStore.setChatPaused(id, !chatPaused),
      chatPaused ? `${name} can chat again` : `Chat paused for ${name}`,
    );

  return (
    <div className="space-y-6">
      <dl className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Class code for students", value: entry.code },
          { label: "Students", value: String(students.length) },
          { label: "Played this week", value: String(active.length) },
        ].map((fact) => (
          <div key={fact.label} className={`${CARD} flex flex-col-reverse`}>
            <dt className="body-sm text-ink-muted">{fact.label}</dt>
            <dd className="heading-md select-all text-violet-600">{fact.value}</dd>
          </div>
        ))}
      </dl>

      {started.length > 0 ? (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <ProgressTable
            caption="Progress by student"
            rows={started.map((student) => ({
              name: student.name,
              score: overallScore(student.sessions) ?? 0,
              change: weeklyChange(student.sessions, now),
              status: playedThisWeek(student, now) ? "on-track" : "needs-attention",
            }))}
            note="Needs Attention means no games in the last 7 days. Scores measure progress in these games, not ability or health."
          />
          <BarList title="Class Average by Skill" measure="Score from 0 to 100" items={skills} />
        </div>
      ) : (
        <EmptyState
          space="cogni"
          title="Progress Will Show Here"
          text={
            students.length > 0
              ? "Share the class code so students can take a seat and play."
              : "Add your students, then share the class code."
          }
        />
      )}
      {started.length > 0 && waiting.length > 0 ? (
        <p className="body-sm text-ink-secondary">
          Not started yet: {waiting.map((student) => student.name).join(", ")}.
        </p>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <form onSubmit={addStudents} className={`${CARD} space-y-5`}>
          <h2 className="heading-sm">Add Students</h2>
          <Field
            label="Names"
            name="names"
            as="textarea"
            placeholder={"Riya\nAarav"}
            hint="One on each line. First names or nicknames only"
            required
          />
          <Button type="submit" loading={busy && !removing} loadingLabel="Adding students">
            Add to Class
          </Button>
        </form>
        <section className={CARD}>
          <h2 className="heading-sm">Class List</h2>
          {students.length === 0 ? <p className="body-sm mt-2 text-ink-muted">Nobody has been added yet.</p> : null}
          <ul className="mt-2 max-h-72 divide-y divide-line overflow-y-auto">
            {students.map((student) => (
              <li key={student.id} className="flex flex-wrap items-center justify-between gap-x-4 py-1">
                <span>
                  {student.name}
                  <span className="body-sm block text-ink-muted">
                    {student.username ? `${student.username}, ` : ""}
                    {student.xp} XP
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-x-3">
                  {student.sessions.length > 0 ? (
                    <button
                      type="button"
                      className={TEXT_BUTTON}
                      aria-label={`Report for ${student.name}`}
                      onClick={() => onReport(student.id)}
                    >
                      Report
                    </button>
                  ) : null}
                  {isSampleSchool ? null : (
                    <button
                      type="button"
                      className={TEXT_BUTTON}
                      aria-label={`${student.username ? "Change password for" : "Create login for"} ${student.name}`}
                      onClick={() => setLoginFor(student)}
                    >
                      {student.username ? "Password" : "Create Login"}
                    </button>
                  )}
                  <button
                    type="button"
                    className={TEXT_BUTTON}
                    aria-label={`${student.chatPaused ? "Resume" : "Pause"} chat for ${student.name}`}
                    onClick={() => void pauseChat(student)}
                  >
                    {student.chatPaused ? "Resume Chat" : "Pause Chat"}
                  </button>
                  <IconButton
                    icon="close"
                    tone="bare"
                    label={`Remove ${student.name}`}
                    onClick={() => setRemoving(student)}
                  />
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {loginFor ? <LoginDialog student={loginFor} onChange={onChange} onClose={() => setLoginFor(null)} /> : null}
      <Dialog
        open={removing !== null}
        title={`Remove ${removing?.name ?? ""}?`}
        onClose={() => setRemoving(null)}
        actions={
          <>
            <Button loading={busy} loadingLabel="Removing" onClick={() => void remove()}>
              Remove Student
            </Button>
            <Button variant="charcoal" onClick={() => setRemoving(null)}>
              Keep Student
            </Button>
          </>
        }
      >
        Their results are deleted too. This cannot be undone.
      </Dialog>
    </div>
  );
}
