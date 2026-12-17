import { joinNames, PEOPLE } from "@/games/people";
import { pick, randomInt, retry, shuffle, type Rng } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

export type TruthRound = {
  people: string[];
  fact: string | null;
  statements: string[];
  options: string[];
  answer: string;
  explanation: string;
};

type Claim = { text: string; holds: (liars: boolean[]) => boolean };

/** Every way to label people as liars that fits what they said. */
export function solveTruthTellers(claims: Claim[], liarCount: number | null): boolean[][] {
  const solutions: boolean[][] = [];
  for (let mask = 0; mask < 1 << claims.length; mask += 1) {
    const liars = claims.map((_, index) => Boolean(mask & (1 << index)));
    if (liarCount !== null && liars.filter(Boolean).length !== liarCount) continue;
    if (claims.every((claim, index) => claim.holds(liars) !== liars[index])) solutions.push(liars);
  }
  return solutions;
}

const describeLiars = (people: string[], liars: boolean[]) => {
  const names = people.filter((_, index) => liars[index]);
  if (names.length === 0) return "Nobody lies";
  return names.length === 1 ? `Only ${names[0]} lies` : `${joinNames(names)} lie`;
};

export function buildTruthRound(level: number, rng: Rng = Math.random): TruthRound {
  const safe = clampLevel(level);
  const count = safe <= 8 ? 3 : 4;
  const liarCount = safe <= 3 ? 1 : safe <= 5 ? randomInt(rng, 1, 2) : null;

  return retry(() => {
    const people = shuffle(rng, PEOPLE).slice(0, count);
    const claims = people.map((_, speaker): Claim => {
      const other = pick(
        rng,
        people.map((__, index) => index).filter((index) => index !== speaker),
      );
      const kind = safe <= 5 ? randomInt(rng, 0, 1) : randomInt(rng, 0, 3);
      if (kind === 0) return { text: `${people[other]} is a liar.`, holds: (l) => l[other] };
      if (kind === 1) return { text: `${people[other]} tells the truth.`, holds: (l) => !l[other] };
      if (kind === 2) {
        return {
          text: `${people[other]} and I are the same type.`,
          holds: (l) => l[other] === l[speaker],
        };
      }
      const number = randomInt(rng, 1, count - 1);
      return {
        text: `Exactly ${number} of us ${number === 1 ? "is a liar" : "are liars"}.`,
        holds: (l) => l.filter(Boolean).length === number,
      };
    });
    const solutions = solveTruthTellers(claims, liarCount);
    if (solutions.length !== 1) return null;
    const answer = solutions[0];
    const all: boolean[][] = [];
    for (let mask = 0; mask < 1 << count; mask += 1) {
      const liars = people.map((_, index) => Boolean(mask & (1 << index)));
      const isAnswer = liars.every((value, index) => value === answer[index]);
      if (isAnswer || (liarCount !== null && liars.filter(Boolean).length !== liarCount)) continue;
      all.push(liars);
    }
    const options = shuffle(
      rng,
      [answer, ...shuffle(rng, all).slice(0, 3)].map((liars) => describeLiars(people, liars)),
    );
    return {
      people,
      fact:
        liarCount === null
          ? null
          : `Exactly ${liarCount === 1 ? "one person lies" : "two people lie"}.`,
      statements: claims.map((claim) => claim.text),
      options,
      answer: describeLiars(people, answer),
      explanation: people
        .map((name, index) =>
          answer[index]
            ? `${name} lies, so “${claims[index].text}” is false.`
            : `${name} is truthful, so “${claims[index].text}” is true.`,
        )
        .join(" "),
    };
  });
}
