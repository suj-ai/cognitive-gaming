import { describe, expect, it } from "vitest";

import {
  currentLevel,
  nextLevel,
  overallScore,
  skillScore,
  startingLevel,
  toSession,
  weeklyChange,
} from "@/lib/training/progression";
import type { Session } from "@/lib/training/types";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse("2026-12-17T10:00:00Z");

const session = (accuracy: number, level: number, daysAgo = 0, gameId = "robot-walk"): Session =>
  toSession({
    id: `${gameId}-${daysAgo}`,
    gameId,
    skill: "spatial",
    level,
    startedAt: new Date(NOW - daysAgo * DAY - 1000).toISOString(),
    finishedAt: new Date(NOW - daysAgo * DAY).toISOString(),
    result: {
      score: 10,
      accuracy,
      bestStreak: 2,
      summary: "",
      trials: [
        { prompt: "", answer: "", expected: "", correct: true, responseMs: 1000 },
        { prompt: "", answer: "", expected: "", correct: true, responseMs: null },
      ],
    },
  });

describe("levels", () => {
  it("start from the grade and stay between 1 and 10", () => {
    expect(startingLevel(6)).toBe(1);
    expect(startingLevel(12)).toBe(7);
    expect(nextLevel(10, 100)).toBe(10);
    expect(nextLevel(1, 0)).toBe(1);
  });

  it("move up at 80% and down below 60%", () => {
    expect([79, 80].map((accuracy) => nextLevel(4, accuracy))).toEqual([4, 5]);
    expect([59, 60].map((accuracy) => nextLevel(4, accuracy))).toEqual([3, 4]);
  });

  it("come from the newest result for that game", () => {
    const sessions = [session(90, 5), session(90, 4, 1), session(20, 9, 0, "gear-works")];
    expect(currentLevel({ grade: 8, sessions }, "robot-walk")).toBe(6);
    expect(currentLevel({ grade: 8, sessions }, "secret-keeper")).toBe(3);
  });

  it("start at 1 in a game made for one grade, and for Grades 1 to 6", () => {
    expect(currentLevel({ grade: 12, sessions: [] }, "evidence-board", true)).toBe(1);
    expect(([1, 5, 6] as const).map((grade) => startingLevel(grade))).toEqual([1, 1, 1]);
  });
});

describe("results and scores", () => {
  it("averages only the times that were measured", () => {
    expect(session(80, 4).avgResponseMs).toBe(1000);
  });

  it("invents nothing for skills that were never trained", () => {
    expect(skillScore([], "spatial")).toBeNull();
    expect(skillScore([session(80, 4)], "memory")).toBeNull();
    expect(overallScore([])).toBeNull();
    expect(weeklyChange([session(80, 4)], NOW)).toBe(0);
  });

  it("weighs the level at 70% and accuracy at 30%", () => {
    expect(skillScore([session(79, 5)], "spatial")).toBe(Math.round(35 + 23.7));
  });

  it("compares with a week ago", () => {
    expect(weeklyChange([session(90, 5), session(90, 4, 10)], NOW)).toBe(7);
  });
});
