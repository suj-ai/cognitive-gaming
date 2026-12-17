import type { Game } from "@/games/types";
import type { Session, SkillId } from "@/lib/training/types";

/** Every game, grouped by skill. A game without `load` shows as "Coming soon". See docs/adding-a-game.md. */
export const GAMES: readonly Game[] = [
  {
    id: "secret-keeper",
    title: "Secret Keeper",
    skill: "memory",
    description: "Follow who saw what, then say what each person believes.",
    minutes: 3,
    load: () => import("@/games/secret-keeper/SecretKeeper"),
  },
  {
    id: "errand-runner",
    title: "Errand Runner",
    skill: "memory",
    description: "Keep a plan in mind while you are busy with something else.",
    minutes: 2,
    load: () => import("@/games/errand-runner/ErrandRunner"),
  },
  {
    id: "truth-tellers",
    title: "Truth Tellers",
    skill: "logic",
    description: "Some people always lie. Work out who from what they say.",
    minutes: 4,
    load: () => import("@/games/truth-tellers/TruthTellers"),
  },
  {
    id: "mystery-machine",
    title: "Mystery Machine",
    skill: "logic",
    description: "Design your own tests to find out what switches on the lamp.",
    minutes: 4,
    load: () => import("@/games/mystery-machine/MysteryMachine"),
  },
  {
    id: "deduction",
    title: "Constraint Lab",
    skill: "logic",
    description: "Solve ordering and deduction puzzles from a few clues.",
    minutes: 4,
    load: () => import("@/games/deduction/Deduction"),
  },
  {
    id: "two-jars",
    title: "Two Jars",
    skill: "focus",
    description: "Collect just enough evidence, then decide. Not too soon, not too late.",
    minutes: 2,
    load: () => import("@/games/two-jars/TwoJars"),
  },
  {
    id: "sure-or-not",
    title: "Sure or Not",
    skill: "focus",
    description: "Answer, then say how sure you are. Knowing what you know scores most.",
    minutes: 2,
    load: () => import("@/games/sure-or-not/SureOrNot"),
  },
  {
    id: "gear-works",
    title: "Gear Works",
    skill: "spatial",
    description: "Follow the motion through gears and belts to the last wheel.",
    minutes: 2,
    load: () => import("@/games/gear-works/GearWorks"),
  },
  {
    id: "robot-walk",
    title: "Robot Walk",
    skill: "spatial",
    description: "Run the robot's program in your head and tap where it stops.",
    minutes: 3,
    load: () => import("@/games/robot-walk/RobotWalk"),
  },
  {
    id: "bridge-word",
    title: "Bridge Word",
    skill: "verbal",
    description: "Find the one word that joins onto three others.",
    minutes: 2,
    load: () => import("@/games/bridge-word/BridgeWord"),
  },
  {
    id: "story-scramble",
    title: "Story Scramble",
    skill: "verbal",
    description: "Put a jumbled story back in the only order that makes sense.",
    minutes: 3,
    load: () => import("@/games/story-scramble/StoryScramble"),
  },
  {
    id: "analogies",
    title: "Analogy Matrix",
    skill: "verbal",
    description: "Match how ideas relate across science, stories and daily life.",
    minutes: 3,
    load: () => import("@/games/analogies/Analogies"),
  },
  {
    id: "inference",
    title: "Micro-Passage Inference",
    skill: "verbal",
    description: "Read a short passage and choose what must be true.",
    minutes: 4,
    load: () => import("@/games/inference/Inference"),
  },
];

export const gamesFor = (skill: SkillId) => GAMES.filter((game) => game.skill === skill);

export const gameTitle = (id: string) => GAMES.find((game) => game.id === id)?.title ?? id;

/** The playable game this student has left longest. */
export function pickNextGame(sessions: Session[]): Game | null {
  const playable = GAMES.filter((game) => game.load);
  const fresh = playable.find((game) => !sessions.some((session) => session.gameId === game.id));
  if (fresh) return fresh;
  // Sessions are newest first, so the last id seen belongs to the game left longest.
  const played = [...new Set(sessions.map((session) => session.gameId))];
  const oldest = played.findLast((id) => playable.some((game) => game.id === id));
  return playable.find((game) => game.id === oldest) ?? null;
}
