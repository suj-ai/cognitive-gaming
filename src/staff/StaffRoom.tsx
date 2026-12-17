"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";

import { Button, EmptyState, Field, Headline, Notice, Skeleton, Tabs, Toast } from "@/brand";
import { ChatPanel } from "@/chat/ChatPanel";
import { useChat } from "@/chat/useChat";
import { errorMessage, isSampleSchool, staffStore, type StaffSchool } from "@/data";
import { getBrowserClient } from "@/lib/supabase/client";
import { gradeName } from "@/lib/training/skills";
import { GRADES, type Grade } from "@/lib/training/types";
import { ClassPanel } from "@/staff/ClassPanel";
import { StudentReport } from "@/staff/StudentReport";

const CARD = "rounded-md bg-card p-6 shadow-card";
const TOAST_MS = 5000;

type Loaded = { status: "loading" } | { status: "failed"; message: string } | { status: "ready"; school: StaffSchool | null };

export function StaffRoom() {
  const router = useRouter();
  const [state, setState] = useState<Loaded>({ status: "loading" });
  const [classId, setClassId] = useState<string | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    () =>
      staffStore.getSchool().then(
        (school) => setState({ status: "ready", school }),
        (caught: unknown) => setState({ status: "failed", message: errorMessage(caught) }),
      ),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  /** Runs a change, reloads the school and says what happened. True when it worked. */
  const change = useCallback(
    async (work: () => Promise<void>, done: string) => {
      setError(null);
      try {
        await work();
        await load();
        setToast(done);
        return true;
      } catch (caught) {
        setError(errorMessage(caught));
        return false;
      }
    },
    [load],
  );

  const signOut = async () => {
    await getBrowserClient().auth.signOut();
    router.replace("/staff/sign-in");
    router.refresh();
  };

  const school = state.status === "ready" ? state.school : null;
  // Joins again when a class is added, so the new class has a room.
  const chat = useChat("staff", school ? school.classes.map((entry) => entry.id).join() : null);
  const inChat = chat.openRoomId !== null;
  const selected = school?.classes.find((entry) => entry.id === classId) ?? school?.classes[0];
  const reported = selected?.students.find((student) => student.id === reportId);

  return (
    <main className="min-h-[calc(100dvh-76px)]" style={{ background: "var(--gradient-wash)" }}>
      <div className="mx-auto max-w-6xl space-y-8 px-5 py-12 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Headline as="h1" first="Staff Room" second={school?.name} />
          {isSampleSchool ? null : (
            <Button variant="charcoal" onClick={() => void signOut()}>
              Sign Out
            </Button>
          )}
        </div>

        {isSampleSchool ? (
          <Notice status="needs-attention" title="This is a sample school">
            Names and results are made up, and changes stay in this browser. Connect Supabase to use real classes: see
            the README.
          </Notice>
        ) : null}
        {error ? (
          <Notice status="needs-attention" title="That did not work" onClose={() => setError(null)}>
            {error}
          </Notice>
        ) : null}

        {state.status === "loading" ? <Skeleton preset="table" label="Loading your school" /> : null}
        {state.status === "failed" ? (
          <Notice
            status="needs-attention"
            title="Your school did not load"
            action={<Button onClick={() => void load()}>Load Again</Button>}
          >
            {state.message}
          </Notice>
        ) : null}
        {state.status === "ready" && !school ? (
          <CreateSchool onCreate={(name) => change(() => staffStore.createSchool(name), "School created")} />
        ) : null}

        {school && chat.member ? (
          <Tabs
            label="Staff Room"
            items={[
              { id: "classes", label: "Classes" },
              { id: "chat", label: chat.unreadTotal > 0 ? `Chat (${chat.unreadTotal} New)` : "Chat" },
            ]}
            value={inChat ? "chat" : "classes"}
            onChange={(id) => chat.show(id === "chat" ? (chat.member?.rooms[0].id ?? null) : null)}
          />
        ) : null}
        {school && inChat ? (
          <section aria-label="Chat" className={`${CARD} h-[70dvh] min-h-120`}>
            <ChatPanel chat={chat} />
          </section>
        ) : null}

        {reported && !inChat ? <StudentReport key={reported.id} student={reported} onClose={() => setReportId(null)} /> : null}
        {school && !inChat && !reported ? (
          <>
            {selected ? (
              <>
                <div className="overflow-x-auto pb-1">
                  <Tabs
                    label="Classes"
                    className="flex-wrap"
                    items={school.classes.map((entry) => ({ id: entry.id, label: gradeName(entry.grade, entry.section) }))}
                    value={selected.id}
                    onChange={setClassId}
                  />
                </div>
                <ClassPanel key={selected.id} entry={selected} onChange={change} onReport={setReportId} />
              </>
            ) : (
              <EmptyState space="cogni" title="Your Classes Will Show Here" text="Add the first one below." />
            )}
            <AddClass onAdd={(grade, section) => change(() => staffStore.addClass(grade, section), "Class added")} />
          </>
        ) : null}
      </div>
      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2">
          <Toast onClose={() => setToast(null)}>{toast}</Toast>
        </div>
      ) : null}
    </main>
  );
}

function CreateSchool({ onCreate }: { onCreate: (name: string) => Promise<boolean> }) {
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name")).trim();
    if (!name) return;
    setBusy(true);
    if (!(await onCreate(name))) setBusy(false);
  };
  return (
    <form onSubmit={submit} className={`${CARD} max-w-lg space-y-5`}>
      <h2 className="heading-sm">Name Your School</h2>
      <Field label="School name" name="name" maxLength={120} required />
      <Button type="submit" loading={busy} loadingLabel="Creating your school">
        Create My School
      </Button>
    </form>
  );
}

function AddClass({ onAdd }: { onAdd: (grade: Grade, section: string) => Promise<boolean> }) {
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const grade = GRADES.find((item) => gradeName(item) === data.get("grade")) ?? GRADES[0];
    setBusy(true);
    if (await onAdd(grade, String(data.get("section")).trim().toUpperCase())) form.reset();
    setBusy(false);
  };
  return (
    <form onSubmit={submit} className={CARD}>
      <h2 className="heading-sm">Add a Class</h2>
      <div className="mt-4 grid items-end gap-5 sm:grid-cols-[1fr_1fr_auto]">
        <Field label="Grade" name="grade" as="select" options={GRADES.map((grade) => gradeName(grade))} />
        <Field label="Section, if you use them" name="section" maxLength={12} placeholder="A" />
        <Button type="submit" variant="charcoal" className="mb-1" loading={busy} loadingLabel="Adding the class">
          Add Class
        </Button>
      </div>
    </form>
  );
}
