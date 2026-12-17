# Cogni Space School

Cognitive training for students in Grades 6 to 12, played inside a 3D school. It uses the UR Health design system and a Supabase backend. The school and the game model come from Hermes3D.

The school, sign-in, saving, levels, staff room and all 13 games work.

## The games

| Skill | Games |
| --- | --- |
| Memory | Secret Keeper, Errand Runner |
| Logic | Truth Tellers, Mystery Machine, Constraint Lab |
| Focus | Two Jars, Sure or Not |
| Spatial | Gear Works, Robot Walk |
| Verbal | Bridge Word, Story Scramble, Analogy Matrix, Micro-Passage Inference |

- Every game has levels 1 to 10. A score of 85% or more moves up a level, and below 60% moves down.
- Most puzzles are generated, and tests check that each has one answer.
- Five games use question banks, and Story Scramble uses a set of stories. Students get what they have not seen yet first.

## Run it

You need Node.js 22 or newer.

```bash
npm install
npm run dev        # http://localhost:3200
```

With no settings, the app runs a **sample school**: made-up names and results, kept in your browser. Class codes are filled in for you.

## Connect Supabase

**On your computer** (needs Docker):

```bash
npm run db:start   # prints API_URL and PUBLISHABLE_KEY
npm run db:reset   # applies the migrations and adds the sample school
cp .env.example .env.local
```

Put the two values in `.env.local` and restart `npm run dev`. 

The sample school has a class in every grade, and a login for each teacher and student. Every password is `Flyers@123`:

| Who | Where | Login |
| --- | --- | --- |
| Students | `/school` | `riya.8a`, `zoya.9a` and so on: first name, dot, grade, section |
| Teachers | `/staff` | `teacher.6a@cognispace.example` to `teacher.12a@cognispace.example` |

**On a hosted project:**

1. `npx supabase login`, then `npx supabase link --project-ref <your ref>`.
2. `npx supabase db push` to create the tables. Add `--include-seed` for the sample school, but only on a demo project: its password is written above.
3. In the dashboard, under Authentication:
   - Raise the **sign-in rate limit**. It counts by IP address, and a whole school often shares one.
   - If students without a login should play with a class code, turn on **anonymous sign-ins** and raise that limit too.
   - Set the site URL, and add `https://<your site>/auth/callback` as a redirect URL.
4. Put the project URL and the **publishable** key in your host's environment. Never use the secret key: both values are sent to browsers. They are read when the app is built, so build again after changing them.

## How it fits together

| Folder | What is in it |
| --- | --- |
| `src/brand`, `public/brand` | UR Health tokens, fonts, 48 components and artwork. Generated, so do not edit |
| `src/school` | Student screens. The 3D scene is in `scene/` |
| `src/games` | The game list, the shared game frame, and one folder for each game |
| `src/staff` | The staff room |
| `src/chat` | Chat for students and staff |
| `src/lib/training` | Grades, skills, and the rules for levels, XP and scores |
| `src/data` | Reading and writing. `supabase.ts` and `sample.ts` offer the same functions |
| `supabase` | Migration, access tests and local settings |

To add a game, read [docs/adding-a-game.md](docs/adding-a-game.md).

### Brand

- Import components and artwork from `@/brand`. `/brand` shows all of them.
- Only brand colours exist as Tailwind classes: `bg-violet-600` works and `bg-red-500` does nothing.
- To take a newer UR Health export: `npm run brand:sync -- "/path/to/UR Health"`.

### Who can see what

- **Staff** sign in with email. They see only their own school. Creating an account lets someone set up a new, separate school.
- **Students** sign in with a username such as `riya.8a` and a password. Teachers create these in the Staff Room. The database lets students read only their own results.
- **Students without a login** can enter the class code and choose their name. They can play, but they cannot chat. This needs anonymous sign-ins.
- Supabase row-level security enforces this, and `npm run db:test` checks it.

Two limits to know about:

- Anyone with a class code can choose any student in that class who has no login. Treat the code as private to the class.
- Games are scored in the browser, so a determined student could send a false score for the name they chose. Do not use scores for grades.

### Chat

Each class has a room, and the whole school has one. Messages, cheers and who is here arrive through private Supabase Realtime channels. The database sends every message, so a browser cannot fake one.

- There are no private messages. Staff can read every room in their school.
- Students can report a message. Staff can hide it, or pause chat for one student.
- Finishing a game tells the class which game it was, never the score.

Store first names or nicknames only. Scores measure progress in these games. They are for monitoring, and never a diagnosis.

## Checks

```bash
npm run typecheck && npm run lint && npm test
npm run e2e        # browser tests on the sample school
npm run db:test    # access rules, needs db:start
npm run e2e:live   # logins and realtime chat, needs db:start
```

After changing the database, run `npm run db:types`.

## Not built yet

- Inviting more staff to a school, and resetting a staff password
- From Hermes3D: the weekly class story, badges, demo classmates, CSV export and Gemini drafting

## Credits

The 3D school, the progression rules and the games are adapted from Hermes3D. See [THIRD_PARTY.md](THIRD_PARTY.md).
