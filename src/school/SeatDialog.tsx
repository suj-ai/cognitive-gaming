"use client";

import { useState, type FormEvent } from "react";

import { Button, Dialog, Field } from "@/brand";
import { errorMessage, isSampleSchool, studentStore, type Seated } from "@/data";
import { sampleCode } from "@/data/sample";
import { gradeName } from "@/lib/training/skills";
import type { Grade, Room } from "@/lib/training/types";

/** Two ways in: a login, or the class code for students who do not have one yet. */
export function SeatDialog({
  grade,
  onSeated,
  onOpen,
  onClose,
}: {
  /** Null when the student signs in without choosing a class first. The login knows it. */
  grade: Grade | null;
  onSeated: (seat: Seated) => void;
  onOpen: (room: Room) => void;
  onClose: () => void;
}) {
  const [useCode, setUseCode] = useState(isSampleSchool);
  return (
    <Dialog open title={useCode ? (grade ? `Open ${gradeName(grade)}` : "Open Your Class") : "Sign In to Class"} onClose={onClose}>
      {useCode ? <CodeForm grade={grade} onOpen={onOpen} /> : <SignInForm onSeated={onSeated} />}
      {isSampleSchool ? null : (
        <button
          type="button"
          className="body-sm mt-4 min-h-11 font-semibold text-violet-600 hover:text-violet-700"
          onClick={() => setUseCode(!useCode)}
        >
          {useCode ? "I have a username" : "I only have a class code"}
        </button>
      )}
    </Dialog>
  );
}

function SignInForm({ onSeated }: { onSeated: (seat: Seated) => void }) {
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(undefined);
    try {
      onSeated(await studentStore.signIn(String(form.get("username")), String(form.get("password"))));
    } catch (caught) {
      setError(errorMessage(caught));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <Field
        label="Username"
        name="username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="riya.8a"
        required
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        error={error}
        hint="Your teacher has these"
        required
      />
      <Button type="submit" loading={busy} loadingLabel="Signing in">
        Take My Seat
      </Button>
    </form>
  );
}

/** Asks for the class code, which is what lets a student see the names in a class. */
function CodeForm({ grade, onOpen }: { grade: Grade | null; onOpen: (room: Room) => void }) {
  const [code, setCode] = useState(isSampleSchool && grade ? sampleCode(grade) : "");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!code.trim()) return setError("Type the code your teacher gave you");
    setBusy(true);
    setError(undefined);
    try {
      onOpen(await studentStore.openClass(code));
    } catch (caught) {
      setError(errorMessage(caught));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <Field
        label="Class code"
        value={code}
        onChange={(event) => setCode(event.target.value.toUpperCase())}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={12}
        error={error}
        hint={isSampleSchool ? "This is the sample school, so the code is filled in" : "Your teacher has this code"}
      />
      <Button type="submit" loading={busy} loadingLabel="Opening the classroom">
        Open the Classroom
      </Button>
    </form>
  );
}
