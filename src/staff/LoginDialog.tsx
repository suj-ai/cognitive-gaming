"use client";

import { useState, type FormEvent } from "react";

import { Button, Dialog, Field, Notice } from "@/brand";
import { errorMessage, staffStore, type StaffStudent } from "@/data";

/** Gives a student a username and password, or changes the password. */
export function LoginDialog({
  student,
  onChange,
  onClose,
}: {
  student: StaffStudent;
  onChange: (work: () => Promise<void>, done: string) => Promise<boolean>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [ready, setReady] = useState<{ username: string; password: string } | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password"));
    setBusy(true);
    setError(undefined);
    try {
      const username = await staffStore.setLogin(student.id, password);
      setReady({ username, password });
      await onChange(async () => {}, `Login ready for ${student.name}`);
    } catch (caught) {
      setError(errorMessage(caught));
    }
    setBusy(false);
  };

  return (
    <Dialog open title={student.username ? `New Password for ${student.name}` : `Login for ${student.name}`} onClose={onClose}>
      {ready ? (
        <Notice title="Give these to the student">
          Username: <strong className="select-all">{ready.username}</strong>
          <br />
          Password: <strong className="select-all">{ready.password}</strong>
          <br />
          The password is not shown again.
        </Notice>
      ) : (
        <form onSubmit={submit} className="space-y-6">
          {student.username ? <p className="body-sm text-ink-secondary">Username: {student.username}</p> : null}
          <Field
            label="Password"
            name="password"
            autoComplete="off"
            spellCheck={false}
            minLength={8}
            maxLength={72}
            error={error}
            hint="Use 8 or more characters"
            required
          />
          <Button type="submit" loading={busy} loadingLabel="Saving the login">
            Save Login
          </Button>
        </form>
      )}
    </Dialog>
  );
}
