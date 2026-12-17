import { allDifferent, isText, type PuzzleKind } from "@/games/climb/kind";
import { pick, shuffle, type Rng } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

/** What one person did. Written in time order, and our code sets the clock. */
export type Note = { who: string; did: string; where: string };
export type CaseSpec = { title: string; story: string; notes: Note[] };
export type CaseAsk = "who" | "where" | "did" | "when" | "before" | "after" | "there";

const STEP_MINUTES = 10;
export const timeOf = (index: number) => {
  const minutes = index * STEP_MINUTES;
  return `${9 + Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
};

export const casePlan = (level: number): { notes: number; seconds: number; asks: CaseAsk[] } => {
  const safe = clampLevel(level);
  return {
    notes: [3, 4, 4, 5, 5, 5, 6, 6, 7, 8][safe - 1],
    seconds: [20, 24, 22, 28, 26, 24, 30, 28, 32, 36][safe - 1],
    asks: (
      [["who"], ["who"], ["where"], ["where", "did"], ["when"], ["when", "did"], ["before"], ["before", "after"], ["there", "after"], ["there", "before"]] satisfies CaseAsk[][]
    )[safe - 1],
  };
};

export const noteText = ({ who, did, where }: Note, index: number) => `At ${timeOf(index)}, ${who} ${did} ${where}.`;

export type CaseQuestion = { question: string; options: string[]; answer: string; explanation: string };

/** Asks about one note, chosen when the notes are already hidden. */
export function askCase({ notes }: CaseSpec, level: number, rng: Rng = Math.random): CaseQuestion {
  const ask = pick(rng, casePlan(level).asks);
  const index = ask === "before" ? 1 + Math.floor(rng() * (notes.length - 1)) : ask === "after" ? Math.floor(rng() * (notes.length - 1)) : Math.floor(rng() * notes.length);
  const note = notes[index];
  const about = {
    who: { question: `Who ${note.did}?`, of: (entry: Note) => entry.who, at: index },
    where: { question: `Where was ${note.who}?`, of: (entry: Note) => entry.where, at: index },
    did: { question: `What did ${note.who} do?`, of: (entry: Note) => entry.did, at: index },
    when: { question: `What time is the note about ${note.who}?`, of: (entry: Note) => timeOf(notes.indexOf(entry)), at: index },
    before: { question: `Who acted just before ${note.who}?`, of: (entry: Note) => entry.who, at: index - 1 },
    after: { question: `Who acted just after ${note.who}?`, of: (entry: Note) => entry.who, at: index + 1 },
    there: { question: `At ${timeOf(index)}, someone was ${note.where}. What did they do?`, of: (entry: Note) => entry.did, at: index },
  }[ask];
  const right = notes[about.at];
  const others = shuffle(rng, notes.filter((entry) => entry !== right && (ask !== "before" && ask !== "after" ? true : entry !== note)));
  return {
    question: about.question,
    options: shuffle(rng, [right, ...others.slice(0, 3)].map(about.of)),
    answer: about.of(right),
    explanation: (ask === "before" || ask === "after" ? [about.at, index].sort((a, b) => a - b) : [index]).map((at) => noteText(notes[at], at)).join(" "),
  };
}

const PEOPLE = ["Mia", "Dev", "Zoya", "Sam", "Tara", "Omar", "Leela", "Ben", "Noor", "Kai"];
const CASES = [
  {
    title: "The Missing Trophy",
    story: "The school trophy has gone. These are the notes from the morning.",
    did: ["polished a spoon", "fed the fish", "dropped a glove", "read a comic", "carried a red box", "tuned a guitar", "hid a letter", "watered the fern"],
    where: ["in the library", "by the stairs", "in the music room", "at the front gate", "in the kitchen", "on the roof garden", "in the art room", "near the lockers"],
  },
  {
    title: "The Museum Alarm",
    story: "An alarm rang in the museum. Read what the guard wrote down.",
    did: ["sketched a vase", "lost a ticket", "ate an apple", "took a photo", "tied a shoe", "asked for a map", "counted coins", "opened an umbrella"],
    where: ["in the dinosaur hall", "by the old clock", "in the gift shop", "under the whale", "at the ticket desk", "in the space room", "by the fountain", "near the mummies"],
  },
  {
    title: "The Swapped Suitcase",
    story: "Two suitcases were swapped at the station. Somebody saw everything.",
    did: ["bought a newspaper", "waved a scarf", "dropped a key", "wrote a postcard", "hummed a tune", "carried a cake", "checked a watch", "folded a map"],
    where: ["on platform one", "in the cafe", "by the ticket machine", "in the waiting room", "on the footbridge", "at the taxi stand", "beside the lift", "under the big clock"],
  },
  {
    title: "The Secret Surprise",
    story: "Someone planned a surprise party. Follow the morning step by step.",
    did: ["blew up balloons", "hid a present", "baked a pie", "cut paper stars", "moved the chairs", "made a phone call", "lit a lantern", "wrapped a parcel"],
    where: ["in the garage", "behind the sofa", "in the garden", "at the neighbour's house", "in the hallway", "on the balcony", "in the cellar", "by the gate"],
  },
];

export const caseKind: PuzzleKind<CaseSpec> = {
  id: "case-notes",
  rounds: 6,
  ladder: [
    "Three notes. Who did it?",
    "Four notes",
    "Where was everyone?",
    "Five notes, and where or what",
    "Remember the times",
    "Times and actions, with less time to read",
    "Who came just before?",
    "Just before or just after",
    "Seven notes, and link the time, place and action",
    "Eight notes",
  ],
  builtIn: (level, { rng }) => {
    const { title, story, did, where } = pick(rng, CASES);
    const [who, acts, places] = [shuffle(rng, PEOPLE), shuffle(rng, did), shuffle(rng, where)];
    return { title, story, notes: Array.from({ length: casePlan(level).notes }, (_, index) => ({ who: who[index], did: acts[index], where: places[index] })) };
  },
  fits: ({ title, story, notes }, level) =>
    isText(title, 60) &&
    isText(story, 200) &&
    notes.length === casePlan(level).notes &&
    allDifferent(notes.map((note) => note.who)) &&
    allDifferent(notes.map((note) => note.did)) &&
    allDifferent(notes.map((note) => note.where)) &&
    notes.every(({ who, did, where }) => /^\p{Lu}[\p{L}-]{1,11}$/u.test(who) && isText(did, 40, 3) && isText(where, 40, 3) && !/[.?!]$/.test(did + where)),
  key: ({ title, notes }) => `${title} ${notes.map((note) => note.who).join(" ")}`,
};
