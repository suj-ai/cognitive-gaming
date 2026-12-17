import type { InputKind, Metrics, Session, Trial } from "@/lib/training/types";

/**
 * What a mission measures. These describe play in these games. They are not a
 * test result and never a diagnosis, so nothing here names a condition.
 */

/** Below this many right catches, a spread says more about luck than attention. */
const ENOUGH_TIMES = 8;
/** One level climbed makes up for this many points of accuracy. */
const POINTS_PER_LEVEL = 5;

const clamp = (value: number) => Math.max(0, Math.min(100, value));
const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const share = (part: number, whole: number) => (whole === 0 ? 0 : (part / whole) * 100);

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

const levelOf = (trial: Trial) => Number(trial.detail?.level ?? 0);
const accuracyOf = (trials: Trial[]) => share(trials.filter((trial) => trial.correct).length, trials.length);

/** Works on the answers of a mission, which record `target`, `level` and `input` in `detail`. */
export function measure(trials: Trial[]): Metrics {
  const targets = trials.filter((trial) => trial.detail?.target === true);
  const decoys = trials.filter((trial) => trial.detail?.target === false);
  const hits = targets.filter((trial) => trial.correct);
  const decoysLeft = decoys.filter((trial) => trial.correct).length;
  const times = hits.flatMap((trial) => (trial.responseMs === null ? [] : [trial.responseMs]));
  const mean = times.length > 0 ? average(times) : 0;
  const spread = Math.sqrt(average(times.map((ms) => (ms - mean) ** 2)));

  const third = Math.floor(trials.length / 3);
  const first = trials.slice(0, third);
  const last = trials.slice(trials.length - third);
  const climbed = third > 0 ? average(last.map(levelOf)) - average(first.map(levelOf)) : 0;

  const inputs = new Map<InputKind, number>();
  for (const trial of trials) {
    const input = trial.detail?.input as InputKind | null | undefined;
    if (input) inputs.set(input, (inputs.get(input) ?? 0) + 1);
  }
  const levels = [...new Set(trials.map(levelOf))].sort((a, b) => a - b);

  return {
    processingSpeedMs: times.length > 0 ? Math.round(median(times)) : null,
    rtVariability: times.length >= ENOUGH_TIMES && mean > 0 ? Math.round((spread / mean) * 100) / 100 : null,
    selectiveAttention: Math.round(clamp(share(hits.length, targets.length) - (decoys.length > 0 ? 100 - share(decoysLeft, decoys.length) : 0))),
    impulseControl: Math.round(decoys.length > 0 ? share(decoysLeft, decoys.length) : 100),
    endurance: Math.round(clamp(100 + accuracyOf(last) - accuracyOf(first) + climbed * POINTS_PER_LEVEL)),
    input: [...inputs].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "tap",
    levels: levels.map((level) => {
      const played = trials.filter((trial) => levelOf(trial) === level);
      return { level, right: played.filter((trial) => trial.correct).length, total: played.length };
    }),
  };
}

export type Measured = Session & { metrics: Metrics };

/** Only the sessions that measured something, in the same order. */
export const measured = (sessions: Session[]): Measured[] =>
  sessions.filter((session): session is Measured => Boolean(session.metrics));

export type NumberMetric = Exclude<keyof Metrics, "input" | "levels"> | "accuracy";
const valueOf = (session: Measured, metric: NumberMetric) => (metric === "accuracy" ? session.accuracy : session.metrics[metric]);
const TIMED: NumberMetric[] = ["processingSpeedMs", "rtVariability"];

/**
 * The latest value of a metric, and the student's own usual one before it. Times are
 * compared only with the same game played the same way. `sessions` is newest first.
 */
export function latestAndUsual(sessions: Session[], metric: NumberMetric): { latest: number | null; usual: number | null } {
  const [now, ...before] = measured(sessions);
  if (!now) return { latest: null, usual: null };
  const values = before
    .filter(
      (session) =>
        !TIMED.includes(metric) || (session.gameId === now.gameId && session.metrics.input === now.metrics.input),
    )
    .slice(0, 5)
    .flatMap((session) => valueOf(session, metric) ?? []);
  return { latest: valueOf(now, metric), usual: values.length > 0 ? median(values) : null };
}

/** Differences this small come from chance: points for percentages, shares for times. */
const SAME_POINTS = 8;
const SAME_SHARE = 0.12;

/** How the latest compares with the usual. Null when there is nothing to compare. */
export function compare(sessions: Session[], metric: NumberMetric): "same" | "higher" | "lower" | null {
  const { latest, usual } = latestAndUsual(sessions, metric);
  if (latest === null || usual === null) return null;
  const margin = TIMED.includes(metric) ? usual * SAME_SHARE : SAME_POINTS;
  return Math.abs(latest - usual) <= margin ? "same" : latest > usual ? "higher" : "lower";
}

/**
 * True when attention moved around clearly more than this student's own usual. There
 * is no fixed limit, because the spread depends on the game and on age.
 */
export function variedMore(sessions: Session[]): boolean {
  const { latest, usual } = latestAndUsual(sessions, "rtVariability");
  return latest !== null && usual !== null && latest > usual * 1.25 && latest - usual >= 0.05;
}
