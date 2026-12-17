import type { Metadata } from "next";

import { Catalogue } from "@/app/games/Catalogue";
import { SiteNav } from "@/app/SiteNav";
import { GRADES } from "@/lib/training/types";

export const metadata: Metadata = {
  title: "Games",
  description: "Every game, the class it suits, and what its easiest and hardest levels ask for.",
};

/** `/games?grade=5` opens with that grade chosen. */
export default async function GamesPage({ searchParams }: PageProps<"/games">) {
  const { grade } = await searchParams;
  const chosen = GRADES.find((item) => String(item) === grade) ?? null;
  return (
    <>
      <SiteNav current="Games" />
      <Catalogue key={chosen} startGrade={chosen} />
    </>
  );
}
