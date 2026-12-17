import { NextResponse, type NextRequest } from "next/server";

import { supabaseEnv } from "@/lib/supabase/env";
import { getServerClient } from "@/lib/supabase/server";

/** A relative redirect: behind a hosting proxy, request.url holds the server's own address, not the site's. */
const redirectTo = (path: string) => new NextResponse(null, { status: 307, headers: { Location: path } });

/** Where the link in a confirmation email lands. Always continues inside this app. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (supabaseEnv && code) {
    const supabase = await getServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return redirectTo("/staff");
  }
  return redirectTo("/staff/sign-in?error=link");
}
