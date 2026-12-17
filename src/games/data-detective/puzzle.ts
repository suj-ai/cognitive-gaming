import { allDifferent, isText, type PuzzleKind } from "@/games/climb/kind";
import { pick, randomInt, retry, shuffle, type Rng } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

/** A small set of data. Our code draws the chart and writes the statements. */
export type DataSpec = {
  title: string;
  story: string;
  /** What was counted, such as "books" or "minutes". */
  unit: string;
  rows: Array<{ label: string; value: number }>;
  /** True when the labels are in time order, such as months. */
  overTime: boolean;
};

const FACTS = ["order", "difference", "total", "times", "mean", "median", "share", "change", "mix", "above-mean"] as const;
type Fact = (typeof FACTS)[number];

export const dataPlan = (level: number): { rows: number; fact: Fact; largest: number; overTime: boolean } => {
  const safe = clampLevel(level);
  return {
    rows: [4, 4, 4, 5, 5, 5, 5, 6, 6, 7][safe - 1],
    fact: FACTS[safe - 1],
    largest: [20, 30, 40, 60, 60, 80, 100, 120, 150, 200][safe - 1],
    overTime: safe === 8,
  };
};

type Statement = { text: string; true: boolean; why: string };
const round = (value: number) => Math.round(value * 10) / 10;
const sumOf = (values: number[]) => values.reduce((sum, value) => sum + value, 0);

/** True and false statements of one kind. Wrong ones are built from likely mistakes. */
function statementsFor(fact: Fact, { rows, unit }: DataSpec): Statement[] {
  const values = rows.map((row) => row.value);
  const total = sumOf(values);
  const mean = total / values.length;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = values.length % 2 === 1 ? sorted[(values.length - 1) / 2] : (sorted[values.length / 2 - 1] + sorted[values.length / 2]) / 2;
  const pairs = rows.flatMap((a) => rows.filter((b) => b !== a).map((b) => [a, b] as const));
  const claim = (text: (value: string) => string, right: number, wrong: number[], why: string, suffix = ""): Statement[] => [
    { text: text(`${round(right)}${suffix}`), true: true, why },
    ...wrong.filter((value) => value >= 0 && round(value) !== round(right)).map((value) => ({ text: text(`${round(value)}${suffix}`), true: false, why })),
  ];
  switch (fact) {
    case "order": {
      const ranked = [...rows].sort((a, b) => b.value - a.value);
      const names = ["the highest", "the second highest", "the third highest", "the lowest"];
      const spot = (index: number) => (index === 3 ? ranked.length - 1 : index);
      return names.flatMap((name, index) =>
        rows.map((row) => ({
          text: `${row.label} has ${name} number of ${unit}.`,
          true: ranked[spot(index)] === row,
          why: `From highest to lowest: ${ranked.map((entry) => `${entry.label} ${entry.value}`).join(", ")}.`,
        })),
      );
    }
    case "difference":
      return pairs
        .filter(([a, b]) => a.value > b.value)
        .flatMap(([a, b]) =>
          claim((value) => `${a.label} has ${value} more ${unit} than ${b.label}.`, a.value - b.value, [a.value - b.value + 2, a.value - b.value - 1, a.value], `${a.value} − ${b.value} = ${a.value - b.value}.`),
        );
    case "total":
      return [
        ...claim((value) => `There are ${value} ${unit} in total.`, total, [total + 10, total - sorted[0], total - 2], `Adding all the bars gives ${total}.`),
        ...pairs.map(([a, b]) => ({
          text: `${a.label} and ${b.label} together make more than half of all ${unit}.`,
          true: (a.value + b.value) * 2 > total,
          why: `${a.value} + ${b.value} = ${a.value + b.value}, and half of ${total} is ${round(total / 2)}.`,
        })),
      ];
    case "times":
      return pairs
        .filter(([a, b]) => a.value > b.value)
        .flatMap(([a, b]) =>
          [2, 3, 4].map((times) => ({
            text: `${a.label} has exactly ${times === 2 ? "twice" : `${times} times`} as many ${unit} as ${b.label}.`,
            true: a.value === b.value * times,
            why: `${a.value} ÷ ${b.value} = ${round(a.value / b.value)}.`,
          })),
        );
    case "mean":
      return claim((value) => `The mean is ${value} ${unit}.`, mean, [middle, mean + 3, mean - 2, (sorted[0] + sorted.at(-1)!) / 2], `${total} ÷ ${values.length} = ${round(mean)}.`);
    case "median":
      return [
        ...claim((value) => `The median is ${value} ${unit}.`, middle, [mean, values[Math.floor(values.length / 2)], middle + 2], `In order: ${sorted.join(", ")}. The middle is ${round(middle)}.`),
        ...claim((value) => `The range is ${value} ${unit}.`, sorted.at(-1)! - sorted[0], [sorted.at(-1)!, sorted.at(-1)! - sorted[1]], `${sorted.at(-1)} − ${sorted[0]} = ${sorted.at(-1)! - sorted[0]}.`),
      ];
    case "share":
      return rows
        .filter((row) => Number.isInteger((row.value * 100) / total))
        .flatMap((row) => claim((value) => `${row.label} makes up ${value} of all ${unit}.`, (row.value * 100) / total, [row.value, (row.value * 100) / total + 5, (row.value * 100) / total + 10, (row.value * 50) / total], `${row.value} ÷ ${total} = ${round((row.value * 100) / total)}%.`, "%"));
    case "change":
      return rows.slice(1).flatMap((row, index) => {
        const before = rows[index];
        const change = ((row.value - before.value) * 100) / before.value;
        if (change === 0 || !Number.isInteger(change)) return [];
        const way = change > 0 ? "rose" : "fell";
        const amount = Math.abs(change);
        const wrongBase = (Math.abs(row.value - before.value) * 100) / row.value;
        return claim((value) => `From ${before.label} to ${row.label}, ${unit} ${way} by ${value}.`, amount, [Math.abs(row.value - before.value), wrongBase, amount + 10, amount / 2], `The change is ${Math.abs(row.value - before.value)}, and ${Math.abs(row.value - before.value)} ÷ ${before.value} = ${amount}%.`, "%");
      });
    case "mix":
      return [
        { text: "The mean is higher than the median.", true: mean > middle, why: `The mean is ${round(mean)} and the median is ${round(middle)}.` },
        { text: "The median is higher than the mean.", true: middle > mean, why: `The mean is ${round(mean)} and the median is ${round(middle)}.` },
        ...rows.map((row) => {
          const rest = values.filter((value) => value !== row.value);
          return {
            text: `Without ${row.label}, the mean would be higher.`,
            true: sumOf(rest) / rest.length > mean,
            why: `The mean is ${round(mean)}. Taking out ${row.label} (${row.value}) ${row.value < mean ? "lifts" : "does not lift"} it.`,
          };
        }),
        { text: `The highest bar is more than double the mean.`, true: sorted.at(-1)! > mean * 2, why: `Double the mean is ${round(mean * 2)}, and the highest bar is ${sorted.at(-1)}.` },
      ];
    case "above-mean": {
      const above = values.filter((value) => value > mean).length;
      const extra = round(mean);
      return [
        ...claim((value) => `The number of bars above the mean is ${value}.`, above, [above + 1, above - 1, Math.floor(values.length / 2)], `The mean is ${extra}, and ${above} bars are above it.`),
        ...rows.map((row) => ({
          text: `If ${row.label} went up by ${values.length * 2} ${unit}, the mean would go up by 2.`,
          true: true,
          why: `${values.length * 2} more, shared over ${values.length} bars, is 2 each.`,
        })),
        ...rows.map((row) => ({
          text: `If ${row.label} went up by ${values.length * 2} ${unit}, the mean would go up by ${values.length * 2}.`,
          true: false,
          why: `${values.length * 2} more, shared over ${values.length} bars, is only 2 each.`,
        })),
        { text: `If the highest bar doubled, the median would double too.`, true: false, why: "The median depends on the middle bar, so a taller highest bar does not move it." },
        { text: `If the highest bar doubled, the median would stay the same.`, true: true, why: "The median depends on the middle bar, so a taller highest bar does not move it." },
      ];
    }
  }
}

export type DataQuestion = { question: string; options: string[]; answer: string; explanation: string };

/** Four statements, one true. Null when the data gives too little to ask about. */
export function askData(spec: DataSpec, level: number, rng: Rng = Math.random): DataQuestion | null {
  const all = shuffle(rng, statementsFor(dataPlan(level).fact, spec));
  const right = all.find((statement) => statement.true);
  const wrong = all.filter((statement, index) => !statement.true && all.findIndex((other) => other.text === statement.text) === index);
  if (!right || wrong.length < 3) return null;
  return {
    question: "Which statement is true?",
    options: shuffle(rng, [right, ...wrong.slice(0, 3)]).map((statement) => statement.text),
    answer: right.text,
    explanation: right.why,
  };
}

const SETS = [
  { title: "Library Week", story: "The librarian counted the books borrowed each day.", unit: "books", labels: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], overTime: true },
  { title: "The Science Fair", story: "Visitors voted for the best project.", unit: "votes", labels: ["Volcano", "Robot Arm", "Solar Oven", "Bean Race", "Wind Tunnel", "Crystal Garden", "Slime Lab"], overTime: false },
  { title: "Rain Gauge", story: "The weather club measured the rain.", unit: "millimetres", labels: ["March", "April", "May", "June", "July", "August", "September"], overTime: true },
  { title: "Sports Day", story: "Each house collected points.", unit: "points", labels: ["Falcon", "Otter", "Tiger", "Heron", "Panda", "Cobra", "Bison"], overTime: false },
  { title: "The Canteen", story: "The canteen wants to know what to cook more of.", unit: "plates", labels: ["Pasta", "Rice Bowl", "Soup", "Wraps", "Salad", "Noodles", "Curry"], overTime: false },
  { title: "The School Garden", story: "The garden club counted what it picked.", unit: "vegetables", labels: ["Week 1", "Week 2", "Week 3", "Week 4", "Week 5", "Week 6", "Week 7"], overTime: true },
] as const;

export const dataKind: PuzzleKind<DataSpec> = {
  id: "data-detective",
  rounds: 6,
  ladder: [
    "Read which bar is highest and lowest",
    "Work out differences",
    "Totals, and more than half",
    "Twice or three times as many",
    "Find the mean",
    "Median and range",
    "Percentages of the total",
    "Percentage change over time",
    "Compare the mean with the median",
    "What would happen if a bar changed?",
  ],
  builtIn: (level, { rng }) => {
    const plan = dataPlan(level);
    return retry(() => {
      const set = pick(rng, plan.overTime ? SETS.filter((entry) => entry.overTime) : SETS);
      const step = plan.fact === "share" || plan.fact === "change" ? 10 : 1;
      const rows = set.labels.slice(0, plan.rows).map((label) => ({ label, value: randomInt(rng, Math.ceil(3 / step), Math.floor(plan.largest / step)) * step }));
      if (plan.fact === "times") rows[1].value = rows[0].value * pick(rng, [2, 3]);
      const spec = { title: set.title, story: set.story, unit: set.unit, overTime: set.overTime, rows };
      return dataKind.fits(spec, level) ? spec : null;
    });
  },
  fits: (spec, level) => {
    const plan = dataPlan(level);
    const values = spec.rows.map((row) => row.value);
    const mean = sumOf(values) / values.length;
    return (
      isText(spec.title, 60) &&
      isText(spec.story, 200) &&
      isText(spec.unit, 24) &&
      spec.rows.length === plan.rows &&
      allDifferent(spec.rows.map((row) => row.label)) &&
      spec.rows.every((row) => isText(row.label, 18)) &&
      values.every((value) => Number.isInteger(value) && value >= 1 && value <= plan.largest) &&
      // Equal bars make "the highest" unclear, and a mean with a long tail is no fun by hand.
      new Set(values).size === values.length &&
      (!["mean", "mix", "above-mean"].includes(plan.fact) || (Number.isInteger(mean) && !values.includes(mean))) &&
      (!plan.overTime || spec.overTime) &&
      // Options are drawn at random, so check a few draws.
      Array.from({ length: 6 }, () => askData(spec, level)).every((question) => question !== null)
    );
  },
  key: (spec) => `${spec.title} ${spec.rows.map((row) => row.value).join("-")}`,
};
