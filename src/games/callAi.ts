/** After this long the built-in coach takes over, so nobody is stuck waiting. */
const WAIT_MS = 15_000;

/** Set once the server says no key is set up, so later games do not wait for nothing. */
let off = false;

/** Null means there is no answer to use, for any reason. The game goes on without it. */
export async function callAi<T>(path: string, body: object, signal?: AbortSignal, waitMs = WAIT_MS): Promise<T | null> {
  if (off) return null;
  try {
    const limit = AbortSignal.timeout(waitMs);
    const response = await fetch(`/api/ai/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, limit]) : limit,
    });
    if (response.ok) return (await response.json()) as T;
    if (response.status === 503) off = ((await response.json()) as { error?: string }).error === "ai-off";
    return null;
  } catch {
    return null;
  }
}
