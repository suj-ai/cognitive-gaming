import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SiteNav } from "@/app/SiteNav";
import { supabaseEnv } from "@/lib/supabase/env";
import { getStaffUser } from "@/lib/supabase/server";
import { SignInForm } from "@/staff/SignInForm";

export const metadata: Metadata = { title: "Staff Sign In" };

export default async function SignInPage({ searchParams }: PageProps<"/staff/sign-in">) {
  if (!supabaseEnv || (await getStaffUser())) redirect("/staff");
  const { error } = await searchParams;
  return (
    <>
      <SiteNav current="Staff Room" />
      <main className="px-5 py-12 md:px-10 lg:px-20" style={{ background: "var(--gradient-wash)" }}>
        <div className="mx-auto max-w-6xl">
          <SignInForm linkFailed={error === "link"} />
        </div>
      </main>
    </>
  );
}
