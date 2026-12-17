import { isText, type PuzzleKind } from "@/games/climb/kind";
import { isQuestion, nearestFirst, pickOne } from "@/games/climb/quiz";
import { STUDIES } from "@/games/evidence-board/bank";
import { tierOf } from "@/games/flaw-finder/puzzle";
import type { Question } from "@/games/questions";
import { clampLevel } from "@/lib/training/progression";

export type EvidenceTask = "strengthen" | "weaken" | "assume" | "design";
export const TASK_PROMPT: Record<EvidenceTask, string> = {
  strengthen: "Which finding would support the claim most?",
  weaken: "Which finding would weaken the claim most?",
  assume: "What does the claim take for granted?",
  design: "Which study would test the claim best?",
};

/** A claim and the study behind it. The question comes from the task, so Claude cannot change it. */
export type EvidenceSpec = Omit<Question, "prompt"> & { title: string; claim: string; study: string; task: EvidenceTask };

export const evidenceTasks = (level: number): EvidenceTask[] =>
  ([["strengthen"], ["weaken"], ["strengthen", "weaken"], ["assume"], ["weaken"], ["assume", "strengthen"], ["design"], ["weaken", "assume"], ["design", "assume"], ["design", "weaken"]] satisfies EvidenceTask[][])[
    clampLevel(level) - 1
  ];

export const evidenceKind: PuzzleKind<EvidenceSpec> = {
  id: "evidence-board",
  rounds: 6,
  ladder: [
    "Find what supports a claim",
    "Find what weakens a claim",
    "Support or weaken",
    "Find the hidden assumption",
    "Spot the other explanation",
    "Hidden assumptions in real studies",
    "Choose the best study design",
    "Subtle weaknesses and assumptions",
    "Better designs for hard questions",
    "Research at the edge of what is known",
  ],
  builtIn: (level, { rng, seen }) => {
    const tasks = evidenceTasks(level);
    const tiers = nearestFirst(STUDIES, tierOf(level));
    const right = tiers.map((tier) => tier.filter((study) => tasks.includes(study.task))).filter((tier) => tier.length > 0);
    return pickOne(right, seen, rng);
  },
  fits: (spec, level) =>
    isText(spec.title, 60) &&
    isText(spec.claim, 220, 10) &&
    isText(spec.study, 700, 20) &&
    evidenceTasks(level).includes(spec.task) &&
    isQuestion({ ...spec, prompt: TASK_PROMPT[spec.task] }, { prompt: 160, option: 220 }),
  key: (spec) => spec.id || spec.title,
};
