import { NextResponse, type NextRequest } from "next/server";

import { supabaseEnv } from "@/lib/supabase/env";
import { getServerClient } from "@/lib/supabase/server";

/** Where the link in a confirmation email lands. Always continues inside this app. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (supabaseEnv && code) {
    const supabase = await getServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/staff", request.url));
  }
  return NextResponse.redirect(new URL("/staff/sign-in?error=link", request.url));
}
