import type { Insight } from "@/lib/ai/schemas";
import { latestAndUsual, measured, variedMore } from "@/lib/training/metrics";
import type { Session } from "@/lib/training/types";

/** A summary from fixed rules, for when Claude is not connected. `sessions` is newest first. */
export function builtInInsight(sessions: Session[]): Insight {
  const missions = measured(sessions);
  const [now] = missions;
  if (!now) return { summary: "There are no missions to summarise yet.", strengths: [], watch: [], strategies: [] };
  const { metrics } = now;
  const first = missions[missions.length - 1];
  const count = missions.length === 1 ? "one mission" : `${missions.length} missions`;
  const moved = now.nextLevel - first.level;
  const early = missions.length < 3 ? " It is too early to see a pattern." : "";

  const strengths: string[] = [];
  const watch: string[] = [];
  const strategies: Insight["strategies"] = [];

  if (metrics.impulseControl >= 85) strengths.push(`Left ${metrics.impulseControl}% of decoys alone in the last mission.`);
  if (metrics.endurance >= 95) strengths.push("Finished the last mission as strongly as they started it.");
  if (moved > 0) strengths.push(`Moved up ${moved} ${moved === 1 ? "level" : "levels"} since the first mission here.`);

  if (metrics.impulseControl < 65) {
    watch.push(`Caught ${100 - metrics.impulseControl}% of the decoys, which often means answering before checking.`);
    strategies.push({ title: "Pause Before Answering", how: "Ask for a silent count of three before hands go up, so a first impulse gets a second look." });
  }
  if (variedMore(sessions)) {
    const { latest, usual } = latestAndUsual(sessions, "rtVariability");
    watch.push(`Response times varied more than their own usual (${latest} against ${usual}).`);
    strategies.push({ title: "Shorter Work Blocks", how: "Split longer tasks into parts of a few minutes, with a quick check-in between them." });
  }
  if (metrics.endurance < 75) {
    watch.push(`The last third of the mission held up at ${metrics.endurance}% of the first.`);
    strategies.push({ title: "Hard Things First", how: "Put the most demanding part of a lesson near the start, and leave routine work for the end." });
  }
  if (strategies.length === 0) {
    strategies.push({ title: "Keep the Rhythm", how: "Short, regular missions show more than one long session. Two or three a week is plenty." });
  }
  return {
    summary: `The student has played ${count}. The last one ended at level ${now.nextLevel} with ${now.accuracy}% right and a selective attention score of ${metrics.selectiveAttention}.${early}`,
    strengths,
    watch,
    strategies,
  };
}
