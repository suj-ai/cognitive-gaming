import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import type { Database } from "@/lib/supabase/database.types";
import { requireSupabaseEnv } from "@/lib/supabase/env";

/** For server components, route handlers and server actions. Create one per request. */
export async function getServerClient() {
  const { url, key } = requireSupabaseEnv();
  const store = await cookies();
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (items) => {
        try {
          for (const { name, value, options } of items) store.set(name, value, options);
        } catch {
          // Server components cannot set cookies. The proxy refreshes the session instead.
        }
      },
    },
  });
}

/** The signed-in member of staff, or null. Students are anonymous, or have a login marked as a student's. */
export async function getStaffUser() {
  const supabase = await getServerClient();
  const { data } = await supabase.auth.getUser();
  const { user } = data;
  return user && !user.is_anonymous && user.app_metadata.role !== "student" ? user : null;
}
