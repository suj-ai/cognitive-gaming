# Adding a game

A game takes a level from 1 to 10 and reports once when it ends. The app does the rest: choosing the level, saving the result and answers, moving the level, and showing progress. Use `src/games/robot-walk` as the example.

## Steps

1. Create `src/games/<id>/puzzle.ts` with the rules. Take randomness as an argument (`Rng`), so tests can check it. Put nothing from React here.
2. Create `src/games/<id>/<Name>.tsx` with a default export that takes `GameProps`. Use `useRun`, `GameFrame` and `Feedback`, and `Options` for answer buttons.
3. In `src/games/catalog.ts`, add `load: () => import("@/games/<id>/<Name>")` to the game. It stops showing as "Coming soon".
4. Add tests to `tests/games.test.ts`: every puzzle can be solved and has one answer, at every level.

## Games with a question bank

Put the questions in `src/games/<id>/bank.ts`, in three bands: `middle`, `high` and `senior`. `bandFor(level)` picks the band.

- Use `pickFresh(bank, seen, count)` to choose questions. `seen` comes in `GameProps` and lists what this student had in recent games.
- Save the id as `detail.question` on each answer. That is how the next game knows what was seen. Never change a question's id.
- For plain multiple choice, `Quiz` does all of this. `src/games/inference` is the shortest example.

## Saving

The database does not change for a new game. Anything specific to one game, such as hearts left, phase or exposure time, goes in `detail` on each answer.

**Never change a game's `id` after students have played it.** Results are stored under it.

## How the Hermes3D games were moved

All 13 are here. This is for comparing the two, or for moving a later change.

| Hermes3D | Here |
| --- | --- |
| Generator in `src/lib/cognitive/games.ts` or `puzzles.ts` | `src/games/<id>/puzzle.ts` |
| Question banks in `gameBank.ts` and `curriculum.ts` | `src/games/<id>/` |
| Component in `src/features/cognitive/games/*.tsx` | `src/games/<id>/<Name>.tsx` |
| `clampDrillLevel` | `clampLevel` |
| `avgReactionMs` in the result | Leave out. It is worked out from the answers |
| `summary` as an object | A sentence |
| `questionIds`, to avoid repeats | `detail.question` on each answer, and `seen` in `GameProps` |
| `correctIndex` | `answer`, as text |
| Dark panels and cyan buttons | Components from `@/brand`, with one violet button in each view |
| `lucide-react` icons | `Icon` from `@/brand` |

Ids use dashes here: `robot_walk` became `robot-walk`, and `verbal_analogy` became `analogies`.
