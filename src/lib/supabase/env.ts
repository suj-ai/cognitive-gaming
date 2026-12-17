// NEXT_PUBLIC_ names must be written out in full: Next.js replaces them at build time.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Null when the app should run the sample school instead. */
export const supabaseEnv = url && key ? { url, key } : null;

export function requireSupabaseEnv() {
  if (!supabaseEnv) throw new Error("Set the Supabase values in .env.local. See .env.example.");
  return supabaseEnv;
}
