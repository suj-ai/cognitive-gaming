import Image from "next/image";
import Link from "next/link";

import { Button, Headline, Logo, PetalCover, assets, tokens } from "@/brand";
import { SiteNav } from "@/app/SiteNav";
import { GAMES, gamesFor, isOwnGame } from "@/games/catalog";
import { SKILLS } from "@/lib/training/skills";

export default function HomePage() {
  return (
    <>
      <SiteNav current="Home" />
      <main style={{ background: "var(--gradient-wash)" }}>
        <section className="relative overflow-hidden">
          <Image
            src={assets["scene-portal"]}
            alt="The white dragon holding a UR Health headset"
            width={1393}
            height={784}
            priority
            sizes="100vw"
            className="w-full object-cover object-right lg:absolute lg:inset-0 lg:h-full"
          />
          <div className="relative mx-auto max-w-(--page-max) px-5 py-12 md:px-10 lg:flex lg:min-h-[calc(100dvh-76px)] lg:items-center lg:px-20">
            <div className="max-w-2xl">
              <p className="eyebrow uppercase text-violet-500">Cogni Space</p>
              <div className="mt-4">
                <Headline as="h1" size="display" first="Train your mind." second="Walk into class." />
              </div>
              <p className="body-lg mt-6 max-w-lg text-ink-secondary">
                A 3D school of short thinking games. Choose your class, take your seat and meet five coaches, one for
                each skill.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Button variant="hero" size="lg" icon="arrow" href="/school">
                  Enter the School
                </Button>
                <Button variant="charcoal" size="lg" href="/games">
                  See All Games
                </Button>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-(--page-max) px-5 py-24 md:px-10 lg:px-20">
          <Headline first="Five Skills," second="One Classroom" />
          <p className="body-lg mt-4 max-w-2xl text-ink-secondary">
            Levels climb while a student plays, and the puzzles are new every time.
          </p>
          <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {SKILLS.map((skill) => (
              <li key={skill.id} className="rounded-md bg-card p-6 shadow-card">
                <span
                  aria-hidden
                  className="block h-1.5 w-12 rounded-pill"
                  style={{ background: tokens[skill.accent] }}
                />
                <h3 className="heading-sm mt-4 text-ink">{skill.name}</h3>
                <p className="body-sm text-ink-muted">with {skill.coach}</p>
                <p className="body-sm mt-3 text-ink-secondary">{skill.tagline}</p>
                <p className="label mt-4 text-violet-600">{gamesFor(skill.id).length} games</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mx-auto max-w-(--page-max) px-5 pb-24 md:px-10 lg:px-20">
          <Headline first="Grades 1 to 12," second="A Game Made for Each" />
          <ol className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {GAMES.filter(isOwnGame).map((game) => (
              <li key={game.id}>
                <Link
                  href={`/games?grade=${game.grades[0]}`}
                  className="block h-full rounded-md border border-line bg-card p-5 shadow-card hover:border-violet-600 hover:bg-pill-ground focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-violet-300"
                >
                  <span className="label block text-violet-600">Grade {game.grades[0]}</span>
                  <span className="title mt-1 block text-ink">{game.title}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto grid max-w-(--page-max) items-center gap-10 px-5 pb-24 md:px-10 lg:grid-cols-2 lg:px-20">
          <PetalCover space="cogni" height={300} radius="var(--radius-xl)">
            Cogni Space
          </PetalCover>
          <div>
            <Headline first="Play They Enjoy," second="Progress You Can See" />
            <p className="body mt-5 max-w-xl text-ink-secondary">
              Teachers see each student&apos;s games, levels and scores in the Staff Room. Scores measure progress in
              these games. They support monitoring, and they are not a diagnosis.
            </p>
          </div>
        </section>
      </main>
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line bg-card px-5 py-8 md:px-10 lg:px-20">
        <Logo src={assets.logo} height={24} />
        <p className="body-sm text-ink-muted">Use first names or nicknames only.</p>
      </footer>
    </>
  );
}
