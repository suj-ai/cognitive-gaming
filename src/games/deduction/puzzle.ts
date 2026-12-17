import { randomInt, shuffle, type Rng } from "@/games/random";
import type { Question } from "@/games/questions";

/** A question with clues to work from, one on each line. */
export type ClueQuestion = Question & { clues?: string[] };

const RUNNERS = ["Ananya", "Kabir", "Rhea", "Dev", "Meera", "Arjun", "Zara", "Ishaan", "Tara", "Rohan"];
const PLACES = ["1st", "2nd", "3rd", "4th", "5th"];

type Clue = { text: string; holds: (order: readonly string[]) => boolean };

function permutations<T>(items: readonly T[]): T[][] {
  if (items.length <= 1) return [[...items]];
  return items.flatMap((item, index) =>
    permutations([...items.slice(0, index), ...items.slice(index + 1)]).map((rest) => [item, ...rest]),
  );
}

/** Every true clue about a finishing order. */
function cluesFor(order: string[]): Clue[] {
  const last = order.length - 1;
  return order.flatMap((name, i) => {
    const clues: Clue[] = [];
    if (i !== 0) clues.push({ text: `${name} did not finish 1st.`, holds: (o) => o[0] !== name });
    if (i !== last) clues.push({ text: `${name} did not finish last.`, holds: (o) => o[last] !== name });
    for (let j = i + 1; j <= last; j += 1) {
      const other = order[j];
      clues.push({
        text: `${name} finished ahead of ${other}.`,
        holds: (o) => o.indexOf(name) < o.indexOf(other),
      });
      if (j - i === 1) {
        clues.push({
          text: `${other} finished immediately after ${name}.`,
          holds: (o) => o.indexOf(other) - o.indexOf(name) === 1,
        });
      }
      if (j - i === 2) {
        clues.push({
          text: `Exactly one person finished between ${name} and ${other}.`,
          holds: (o) => Math.abs(o.indexOf(other) - o.indexOf(name)) === 2,
        });
      }
    }
    return clues;
  });
}

/**
 * A race with exactly one possible finishing order. Clues are added until only one
 * order fits, then any clue that was not needed is taken out.
 */
export function buildOrderingQuestion(level: number, rng: Rng = Math.random): ClueQuestion {
  const size = level <= 2 ? 4 : 5;
  const order = shuffle(rng, RUNNERS).slice(0, size);
  const everyOrder = permutations(order);
  const fitting = (clues: Clue[]) =>
    everyOrder.filter((candidate) => clues.every((clue) => clue.holds(candidate))).length;

  let chosen: Clue[] = [];
  let remaining = everyOrder.length;
  for (const clue of shuffle(rng, cluesFor(order))) {
    if (remaining === 1) break;
    const count = fitting([...chosen, clue]);
    if (count < remaining) {
      chosen.push(clue);
      remaining = count;
    }
  }
  for (const clue of [...chosen]) {
    const without = chosen.filter((entry) => entry !== clue);
    if (fitting(without) === 1) chosen = without;
  }

  const place = randomInt(rng, 0, size - 1);
  const answer = order[place];
  return {
    id: "ordering",
    prompt: `${size} students finished a race with no ties. Who finished ${PLACES[place]}?`,
    clues: shuffle(rng, chosen).map((clue) => clue.text),
    answer,
    wrong: shuffle(
      rng,
      order.filter((name) => name !== answer),
    ).slice(0, 3),
    hint: `Draw ${size} blanks for the places. Put in the student with the strictest clue first.`,
    explanation: `Only one order fits every clue: ${order.join(", ")}.`,
  };
}
