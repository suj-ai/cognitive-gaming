import { callAi } from "@/games/callAi";
import type { CompanionRequest, Direction, MissionRequest, Plan, WaveRequest } from "@/lib/ai/schemas";
import { measured } from "@/lib/training/metrics";
import type { Session } from "@/lib/training/types";

const DAY = 24 * 60 * 60 * 1000;

/** Results as Claude sees them: numbers only, with no name and no ids. */
export const forClaude = (sessions: Session[], now = Date.now()) =>
  measured(sessions).map(({ level, nextLevel, accuracy, finishedAt, metrics }) => ({
    daysAgo: Math.max(0, Math.round((now - Date.parse(finishedAt)) / DAY)),
    startLevel: level,
    endLevel: nextLevel,
    accuracy,
    processingSpeedMs: metrics.processingSpeedMs,
    rtVariability: metrics.rtVariability,
    selectiveAttention: metrics.selectiveAttention,
    impulseControl: metrics.impulseControl,
    endurance: metrics.endurance,
  }));

export const planMission = (request: MissionRequest, signal: AbortSignal) => callAi<Plan>("mission", request, signal);
export const directWave = (request: WaveRequest, signal: AbortSignal) => callAi<Direction>("wave", request, signal);
export const askNova = async (request: CompanionRequest) => (await callAi<{ reply: string }>("companion", request))?.reply ?? null;
