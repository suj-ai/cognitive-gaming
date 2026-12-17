import type { Metadata } from "next";

import { SchoolScreen } from "@/school/SchoolScreen";

export const metadata: Metadata = { title: "School" };

export default function SchoolPage() {
  return <SchoolScreen />;
}
