# Adding a game

A game takes a level from 1 to 10 and reports once when it ends. The app does the rest: choosing the level, saving the result and answers, moving the level, and showing progress.

## Steps

1. Create `src/games/<id>/puzzle.ts` with a `PuzzleKind`. Take randomness as an argument (`Rng`), so tests can check it. Put nothing from React here.
2. Create `src/games/<id>/<Name>.tsx` with a default export that takes `GameProps` and returns `<Climb>`. Write a `Board` that draws one puzzle.
3. Add the game to `src/games/catalog.ts`, with its `grades` and what its first and last `levels` ask for. The catalogue page and the class lists read it from there.
4. Add a recipe to `src/lib/ai/recipes.ts`, so Claude can write puzzles for it.
5. Add the kind to `tests/climb.test.ts`: built-in puzzles must pass `fits` at every level.

`src/games/word-soup` is a short example.

## A puzzle kind

| Part | What it does |
| --- | --- |
| `ladder` | What each of the ten levels asks for. Students see it, so it must not give an answer away |
| `builtIn` | A puzzle without AI, for a level |
| `fits` | Whether a puzzle can be solved, has one answer and belongs at this level |
| `key` | What makes two puzzles the same, so none comes back |

- **Each level should ask for a new kind of thinking.** More items alone soon feels the same.
- **Keep `fits` strict.** Claude's puzzles go through it on the server and again in the browser.
- Work out the answer in code where you can. Let Claude write an answer only when it depends on words, and then give the recipe `checks`, so a second call has to solve the puzzle without seeing it.
- `levels` in the catalogue must match the first and last steps of the `ladder`. A test checks this.

## Games without AI

When code can make endless puzzles, use `useClimb` on its own, as in `src/games/robot-walk`. Set `content: "generated"` in the catalogue.

## Question banks

Built-in questions live in `src/games/<id>/bank.ts`. `pickOne` takes what the student has not seen yet, from the bank nearest the level. Never change a question's id.

## Missions

The three missions share `src/games/mission`. `rules.ts` builds waves and instructions, `engine.ts` scores and moves the level, and `Mission.tsx` runs the waves. To add one, add a rule kind there, a schema for it in `src/lib/ai/schemas.ts` and a short prompt in `src/lib/ai/prompts.ts`.

- Keep `isPlayable` strict. It is what stops a rule from Claude that nobody can solve.
- Always give a built-in wave and hint, so the mission works without AI.
- Students must never need a camera.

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
