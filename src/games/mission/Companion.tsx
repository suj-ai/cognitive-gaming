"use client";

import Image from "next/image";
import { useState, type FormEvent, type ReactNode } from "react";

import { Button, Field, SkillTag, assets } from "@/brand";
import { askNova } from "@/games/mission/ai";
import type { CompanionRequest } from "@/lib/ai/schemas";

export type Coach = "ai" | "built-in";

/** Nova the dragon and what she is saying now. */
export function Companion({ says, coach, children }: { says: string; coach: Coach; children?: ReactNode }) {
  return (
    <aside aria-label="Nova, your coach" className="rounded-xl bg-card p-4 shadow-card sm:p-5">
      <div className="flex items-start gap-4 lg:flex-col">
        <Image src={assets.dragon} alt="" loading="eager" width={1017} height={753} sizes="160px" className="w-20 shrink-0 sm:w-24 lg:w-36" />
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2">
            <span className="title text-ink">Nova</span>
            <SkillTag>{coach === "ai" ? "AI coach" : "Built-in coach"}</SkillTag>
          </p>
          <p role="status" data-testid="nova-says" className="body mt-2 text-ink-secondary">
            {says}
          </p>
        </div>
      </div>
      {children}
    </aside>
  );
}

const QUESTIONS = [
  { label: "How Does This Work?", ask: "How does this rule work?", from: "rule" },
  { label: "Why Did It Change?", ask: "Why did the level change?", from: "lastChange" },
  { label: "Give Me a Tip", ask: "Can you give me a tip?", from: "hint" },
] as const;

const CHIP =
  "body-sm min-h-11 rounded-pill bg-tag px-4 font-semibold text-tag-ink hover:bg-violet-100 disabled:opacity-60 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-violet-300";

/** Questions for Nova between waves. Without AI, the three buttons still answer from what the game knows. */
export function AskNova({ coach, context, onAnswer }: { coach: Coach; context: Omit<CompanionRequest, "question">; onAnswer: (answer: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [question, setQuestion] = useState("");

  const ask = async (text: string, otherwise: string) => {
    setBusy(true);
    const answer = coach === "ai" ? await askNova({ ...context, question: text }) : null;
    onAnswer(answer ?? otherwise);
    setBusy(false);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = question.trim();
    if (!text) return;
    setQuestion("");
    void ask(text, "I did not catch that. Try one of the buttons, or ask me after the next wave.");
  };

  return (
    <div className="mt-5 border-t border-line pt-4">
      <h3 className="title text-ink">Ask Nova</h3>
      <div className="mt-3 flex flex-wrap gap-2">
        {QUESTIONS.map(({ label, ask: text, from }) => (
          <button key={label} type="button" disabled={busy} className={CHIP} onClick={() => void ask(text, context[from])}>
            {label}
          </button>
        ))}
      </div>
      {coach === "ai" ? (
        <form onSubmit={submit} className="mt-4 space-y-3">
          <Field
            label="Your question"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            maxLength={200}
            autoComplete="off"
            hint="Nova is an AI. Do not share names or private things"
          />
          <Button type="submit" variant="charcoal" loading={busy} loadingLabel="Nova is thinking">
            Ask
          </Button>
        </form>
      ) : null}
    </div>
  );
}
