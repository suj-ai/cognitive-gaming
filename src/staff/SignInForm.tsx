"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button, Field, Notice, QuestionPanel } from "@/brand";
import { getBrowserClient } from "@/lib/supabase/client";

export function SignInForm({ linkFailed }: { linkFailed: boolean }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(
    linkFailed ? "That link has expired or was already used. Sign in, or create the account again." : null,
  );
  const [sentTo, setSentTo] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    setBusy(true);
    setError(null);
    const { auth } = getBrowserClient();
    const { data, error: failed } = creating
      ? await auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        })
      : await auth.signInWithPassword({ email, password });
    if (failed) {
      setError(failed.message);
      setBusy(false);
    } else if (!data.session) {
      setSentTo(email);
      setBusy(false);
    } else {
      router.replace("/staff");
      router.refresh();
    }
  };

  return (
    <QuestionPanel title={creating ? "Set Up\nYour School" : "Welcome\nBack"} onSubmit={submit}>
      {sentTo ? (
        <Notice title="Check your email">Open the link we sent to {sentTo} to finish.</Notice>
      ) : (
        <>
          {error ? (
            <Notice status="needs-attention" title="That did not work">
              {error}
            </Notice>
          ) : null}
          <Field label="Work email" name="email" type="email" autoComplete="email" required />
          <Field
            label="Password"
            name="password"
            type="password"
            autoComplete={creating ? "new-password" : "current-password"}
            minLength={creating ? 8 : undefined}
            hint={creating ? "Use 8 or more characters" : undefined}
            required
          />
          <Button type="submit" loading={busy} loadingLabel="Signing in">
            {creating ? "Create My Account" : "Sign In"}
          </Button>
          <button
            type="button"
            className="body-sm min-h-11 self-start font-semibold text-violet-600 hover:text-violet-700"
            onClick={() => {
              setCreating(!creating);
              setError(null);
            }}
          >
            {creating ? "I already have an account" : "I am new here"}
          </button>
        </>
      )}
    </QuestionPanel>
  );
}
