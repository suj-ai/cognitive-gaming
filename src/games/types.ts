import type { ComponentType } from "react";

import type { GameResult, Grade, Session, SkillId } from "@/lib/training/types";

/** Every game takes a level and reports once when it ends. Saving and levels are handled outside. */
export type GameProps = {
  /** 1 to 10. */
  level: number;
  /** Keys of puzzles this student has had in this game, newest first. Empty for a new student. */
  seen: readonly string[];
  grade: Grade;
  /** This student's earlier results in this game, newest first. */
  history: Session[];
  onFinish: (result: GameResult) => void;
};

export type Game = {
  /** Stored with every result, so never change it. Lower case with dashes. */
  id: string;
  title: string;
  skill: SkillId;
  description: string;
  minutes: number;
  /** The grades it suits, youngest first. Only they get it. One grade alone means it was made for them. */
  grades: readonly Grade[];
  /** What the first and the last level ask for. */
  levels: readonly [easiest: string, hardest: string];
  /** Who makes the content: Claude writes it, or our code builds it. Either way it is new each time. */
  content: "claude" | "generated";
  /** A mission: it changes its level while the student plays. */
  mission?: boolean;
  /** Left out while a game is being built. It then shows as "Coming soon". */
  load?: () => Promise<{ default: ComponentType<GameProps> }>;
};
