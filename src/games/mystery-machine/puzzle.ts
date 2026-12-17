import { pick, randomInt, retry, shuffle, type Rng } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

export type MachineRule = { text: string; test: (on: boolean[]) => boolean };

export type MachineRound = {
  switchCount: number;
  rules: MachineRule[];
  /** The one that lights the lamp. */
  answer: MachineRule;
  /** Tests the player may run. Always enough when they are chosen well. */
  budget: number;
};

export const switchName = (index: number) => "ABCDEF"[index];

/** Fewest tests that always settle which rule is true, with the best choices. */
export function countTestsNeeded(rules: MachineRule[], switchCount: number): number {
  const settings = Array.from({ length: 1 << switchCount }, (_, mask) =>
    Array.from({ length: switchCount }, (__, index) => Boolean(mask & (1 << index))),
  );
  const memo = new Map<number, number>();
  const solve = (group: number): number => {
    const members = rules.map((_, index) => index).filter((index) => group & (1 << index));
    if (members.length <= 1) return 0;
    const known = memo.get(group);
    if (known !== undefined) return known;
    let best = Number.POSITIVE_INFINITY;
    for (const setting of settings) {
      const lit = members
        .filter((index) => rules[index].test(setting))
        .reduce((total, index) => total | (1 << index), 0);
      if (lit === 0 || lit === group) continue;
      best = Math.min(best, 1 + Math.max(solve(lit), solve(group & ~lit)));
    }
    memo.set(group, best);
    return best;
  };
  return solve((1 << rules.length) - 1);
}

export function buildMachineRound(level: number, rng: Rng = Math.random): MachineRound {
  const safe = clampLevel(level);
  const switchCount = safe <= 2 ? 3 : safe <= 5 ? 4 : safe <= 8 ? 5 : 6;
  const makeRule = (): MachineRule => {
    const [a, b] = shuffle(
      rng,
      Array.from({ length: switchCount }, (_, index) => index),
    );
    const [first, second] = a < b ? [a, b] : [b, a];
    const kind = safe <= 3 ? 0 : safe <= 6 ? randomInt(rng, 0, 1) : randomInt(rng, 0, 3);
    if (kind === 0) return { text: `Only ${switchName(a)} matters`, test: (on) => on[a] };
    if (kind === 1) {
      return {
        text: `Needs ${switchName(first)} and ${switchName(second)} together`,
        test: (on) => on[first] && on[second],
      };
    }
    if (kind === 2) {
      return {
        text: `Either ${switchName(first)} or ${switchName(second)} works`,
        test: (on) => on[first] || on[second],
      };
    }
    return {
      text: `${switchName(a)} works, unless ${switchName(b)} is on`,
      test: (on) => on[a] && !on[b],
    };
  };

  const rules = retry(() => {
    const byText = new Map<string, MachineRule>();
    const wanted = Math.min(4, safe <= 3 ? switchCount : 4);
    for (let i = 0; i < 40 && byText.size < wanted; i += 1) {
      const rule = makeRule();
      byText.set(rule.text, rule);
    }
    return byText.size === wanted ? [...byText.values()] : null;
  });
  const spare = safe <= 3 ? 2 : safe <= 8 ? 1 : 0;
  return {
    switchCount,
    rules,
    answer: pick(rng, rules),
    budget: countTestsNeeded(rules, switchCount) + spare,
  };
}
