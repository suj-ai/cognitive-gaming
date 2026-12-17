import type { z } from "zod";

import { AiOffError } from "@/lib/ai/claude";
import { supabaseEnv } from "@/lib/supabase/env";
import { getServerClient, getStaffUser } from "@/lib/supabase/server";

const MAX_BODY = 20_000;
const HOUR = 60 * 60 * 1000;
/** For the sample school, which has no accounts. With Supabase, the database counts for each person. */
const SAMPLE_LIMIT = 200;

let sample = { from: 0, count: 0 };

function claimSampleCall(now = Date.now()): boolean {
  if (now - sample.from > HOUR) sample = { from: now, count: 0 };
  sample.count += 1;
  return sample.count <= SAMPLE_LIMIT;
}

const refuse = (status: number, error: string) => Response.json({ error }, { status });

/**
 * Every AI route goes through here: who is asking, how often, and whether the request
 * makes sense. Each call costs money, so nobody signed out can make one.
 */
export async function answerWith<Schema extends z.ZodType>(
  request: Request,
  { schema, staffOnly = false, work }: { schema: Schema; staffOnly?: boolean; work: (input: z.infer<Schema>) => Promise<object | null> },
): Promise<Response> {
  const body = await request.text();
  if (body.length > MAX_BODY) return refuse(413, "too-long");
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return refuse(400, "bad-request");
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) return refuse(400, "bad-request");

  if (supabaseEnv) {
    const supabase = await getServerClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) return refuse(401, "sign-in");
    if (staffOnly && !(await getStaffUser())) return refuse(403, "staff-only");
    const { data: allowed, error } = await supabase.rpc("claim_ai_call");
    if (error) {
      console.error("[ai] Could not count the call", error);
      return refuse(503, "ai-busy");
    }
    if (!allowed) return refuse(429, "ai-busy");
  } else if (!claimSampleCall()) {
    return refuse(429, "ai-busy");
  }

  try {
    const answer = await work(parsed.data);
    return answer ? Response.json(answer) : refuse(502, "no-answer");
  } catch (error) {
    if (error instanceof AiOffError) return refuse(503, "ai-off");
    throw error;
  }
}
