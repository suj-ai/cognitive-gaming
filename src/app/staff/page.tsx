import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SiteNav } from "@/app/SiteNav";
import { supabaseEnv } from "@/lib/supabase/env";
import { getStaffUser } from "@/lib/supabase/server";
import { StaffRoom } from "@/staff/StaffRoom";

export const metadata: Metadata = { title: "Staff Room" };

export default async function StaffPage() {
  if (supabaseEnv && !(await getStaffUser())) redirect("/staff/sign-in");
  return (
    <>
      <SiteNav current="Staff Room" />
      <StaffRoom />
    </>
  );
}
