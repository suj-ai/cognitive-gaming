import type { Metadata } from "next";

import { SchoolScreen } from "@/school/SchoolScreen";

export const metadata: Metadata = { title: "School" };

/** `/school?game=robot-walk` opens that game once the student is seated. */
export default async function SchoolPage({ searchParams }: PageProps<"/school">) {
  const { game } = await searchParams;
  return <SchoolScreen wantedId={typeof game === "string" ? game : null} />;
}
