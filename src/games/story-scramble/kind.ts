import { allDifferent, isText, type PuzzleKind } from "@/games/climb/kind";
import { pickOne } from "@/games/climb/quiz";
import { STORIES, type Story } from "@/games/story-scramble/bank";

export const storyKind: PuzzleKind<Story> = {
  id: "story-scramble",
  rounds: 5,
  ladder: [
    "Four events",
    "Four events, less obvious",
    "Four events with small clues",
    "Five events",
    "Five events with small clues",
    "Five events, and a problem to solve",
    "Five events, and one that tempts you",
    "Six events",
    "Six events with small clues",
    "Six events where every word counts",
  ],
  builtIn: (_, { rng, seen }) => pickOne([STORIES], seen, rng),
  // Short levels use the first events only, so every story has all six.
  fits: ({ title, events }) => isText(title, 60) && events.length === 6 && allDifferent(events) && events.every((event) => isText(event, 160, 8)),
  key: ({ id, title }) => id || title,
};
