import type { ComponentType } from "react";

import type { GameResult, SkillId } from "@/lib/training/types";

/** Every game takes a level and reports once when it ends. Saving and levels are handled outside. */
export type GameProps = {
  /** 1 to 10. */
  level: number;
  /** Ids of bank questions this student has had in this game, newest first. Empty for a new student. */
  seen: readonly string[];
  onFinish: (result: GameResult) => void;
};

export type Game = {
  /** Stored with every result, so never change it. Lower case with dashes. */
  id: string;
  title: string;
  skill: SkillId;
  description: string;
  minutes: number;
  /** Left out while a game is being built. It then shows as "Coming soon". */
  load?: () => Promise<{ default: ComponentType<GameProps> }>;
};
