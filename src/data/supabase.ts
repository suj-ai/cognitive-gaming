import type { ChatChange, ChatMember, ChatMessage } from "@/chat/types";
import { StoreError, type ChatStore, type Seated, type StaffStore, type StudentStore } from "@/data/types";
import { questionsIn } from "@/games/questions";
import { getBrowserClient } from "@/lib/supabase/client";
import { studentEmail } from "@/lib/supabase/logins";
import { gradeName } from "@/lib/training/skills";
import type { Grade, Room, Session, Student } from "@/lib/training/types";

const RECENT_SESSIONS = 200;
/** Enough games to go through any question bank before it repeats. */
const SEEN_SESSIONS = 5;
const SESSION_COLUMNS =
  "id, game_id, skill, level, next_level, score, accuracy, avg_response_ms, best_streak, xp, summary, started_at, finished_at, metrics, path";

type SessionRow = {
  id: string;
  game_id: string;
  skill: Session["skill"];
  level: number;
  next_level: number;
  score: number;
  accuracy: number;
  avg_response_ms: number | null;
  best_streak: number;
  xp: number;
  summary: string;
  started_at: string;
  finished_at: string;
  metrics: unknown;
  path: unknown;
};

const toSession = (row: SessionRow): Session => ({
  id: row.id,
  gameId: row.game_id,
  skill: row.skill,
  level: row.level,
  nextLevel: row.next_level,
  score: row.score,
  accuracy: row.accuracy,
  avgResponseMs: row.avg_response_ms,
  bestStreak: row.best_streak,
  xp: row.xp,
  summary: row.summary,
  startedAt: row.started_at,
  finishedAt: row.finished_at,
  metrics: row.metrics as Session["metrics"],
  path: row.path as Session["path"],
});

/** Messages raised by our own database functions are written for people. Others are not. */
function toStoreError(error: { code?: string; message: string }): StoreError {
  const ours =
    ["42501", "PT404", "23505", "22023"].includes(error.code ?? "") &&
    !/row-level security|permission denied|duplicate key/i.test(error.message);
  if (ours) return new StoreError(error.message);
  if (error.code === "23505") return new StoreError("That is already on the list.");
  console.error("[supabase]", error);
  return new StoreError("The school could not be reached. Check the connection and try again.");
}

async function must<T>(request: PromiseLike<{ data: T; error: { code?: string; message: string } | null }>): Promise<T> {
  const { data, error } = await request;
  if (error) throw toStoreError(error);
  return data;
}

async function signInAsStudent() {
  const { auth } = getBrowserClient();
  const { data } = await auth.getSession();
  if (data.session) return;
  const { error } = await auth.signInAnonymously();
  if (error?.code === "anonymous_provider_disabled") {
    throw new StoreError("Class codes are turned off. Sign in with your username instead.");
  }
  if (error) throw toStoreError(error);
}

/** The seat of whoever is signed in, or null for staff and for students who have not sat down. */
async function currentSeat(login: boolean): Promise<Seated | null> {
  const seat = (await must(getBrowserClient().rpc("current_seat"))) as unknown as {
    room: Room;
    studentId: string;
  } | null;
  return seat && { room: seat.room, student: await loadStudent(seat.room, seat.studentId), login };
}

async function loadStudent(room: Room, studentId: string): Promise<Student> {
  const supabase = getBrowserClient();
  const [total, sessions] = await Promise.all([
    must(supabase.from("student_totals").select("xp").eq("student_id", studentId).maybeSingle()),
    must(
      supabase
        .from("game_sessions")
        .select(SESSION_COLUMNS)
        .eq("student_id", studentId)
        .order("finished_at", { ascending: false })
        .limit(RECENT_SESSIONS),
    ),
  ]);
  return {
    id: studentId,
    name: room.students.find((seat) => seat.id === studentId)?.name ?? "",
    grade: room.grade,
    xp: total?.xp ?? 0,
    sessions: (sessions ?? []).map(toSession),
  };
}

export const supabaseStudentStore: StudentStore = {
  async signIn(username, password) {
    const { auth } = getBrowserClient();
    const { error } = await auth.signInWithPassword({ email: studentEmail(username), password });
    if (error) {
      if (error.code === "invalid_credentials") {
        throw new StoreError("That username and password do not match. Check both, or ask your teacher.");
      }
      if (error.status === 429) throw new StoreError("Too many tries. Wait a minute, then try again.");
      throw toStoreError(error);
    }
    const seat = await currentSeat(true);
    if (seat) return seat;
    await auth.signOut({ scope: "local" });
    throw new StoreError("That login is not for a student.");
  },

  async openClass(code) {
    await signInAsStudent();
    return (await must(getBrowserClient().rpc("open_class", { code }))) as unknown as Room;
  },

  async takeSeat(room, studentId) {
    await signInAsStudent();
    await must(getBrowserClient().rpc("take_seat", { code: room.code, student: studentId }));
    return loadStudent(room, studentId);
  },

  async resume() {
    const { data } = await getBrowserClient().auth.getSession();
    return data.session && currentSeat(!data.session.user.is_anonymous);
  },

  async leaveSeat() {
    const supabase = getBrowserClient();
    const { data } = await supabase.auth.getSession();
    if (!data.session) return;
    if (data.session.user.is_anonymous) {
      // The anonymous user is kept, so the next student on this device reuses it.
      await must(supabase.from("seats").delete().eq("user_id", data.session.user.id));
      return;
    }
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) throw toStoreError(error);
  },

  async saveSession(student, session, trials) {
    await must(getBrowserClient().rpc("record_session", { session, trials }));
    return { ...student, xp: student.xp + session.xp, sessions: [session, ...student.sessions] };
  },

  async seenQuestions(studentId, gameId) {
    const rows = await must(
      getBrowserClient()
        .from("game_sessions")
        .select("game_trials(detail)")
        .eq("student_id", studentId)
        .eq("game_id", gameId)
        .order("finished_at", { ascending: false })
        .limit(SEEN_SESSIONS),
    );
    return (rows ?? []).flatMap((row) => questionsIn(row.game_trials));
  },
};

export const supabaseStaffStore: StaffStore = {
  async getSchool() {
    const supabase = getBrowserClient();
    const school = await must(supabase.from("schools").select("name").maybeSingle());
    if (!school) return null;
    const [classes, totals] = await Promise.all([
      must(
        supabase
          .from("classes")
          .select(`id, grade, section, join_code, students(id, display_name, chat_paused, student_logins(username), game_sessions(${SESSION_COLUMNS}))`)
          .order("grade")
          .order("section")
          .order("display_name", { referencedTable: "students" })
          .order("finished_at", { referencedTable: "students.game_sessions", ascending: false })
          .limit(RECENT_SESSIONS, { referencedTable: "students.game_sessions" }),
      ),
      must(supabase.from("student_totals").select("student_id, xp")),
    ]);
    const xp = new Map((totals ?? []).map((row) => [row.student_id, row.xp ?? 0]));
    return {
      name: school.name,
      classes: (classes ?? []).map((row) => ({
        id: row.id,
        grade: row.grade as Grade,
        section: row.section,
        code: row.join_code,
        students: row.students.map((student) => ({
          id: student.id,
          name: student.display_name,
          grade: row.grade as Grade,
          xp: xp.get(student.id) ?? 0,
          sessions: student.game_sessions.map(toSession),
          username: student.student_logins?.username ?? null,
          chatPaused: student.chat_paused,
        })),
      })),
    };
  },

  async createSchool(name) {
    await must(getBrowserClient().rpc("create_school", { school_name: name }));
  },

  async addClass(grade, section) {
    const supabase = getBrowserClient();
    const school = await must(supabase.from("schools").select("id").single());
    await must(supabase.from("classes").insert({ school_id: school!.id, grade, section }));
  },

  async addStudents(classId, names) {
    await must(
      getBrowserClient()
        .from("students")
        .upsert(
          names.map((name) => ({ class_id: classId, display_name: name })),
          { onConflict: "class_id,display_name", ignoreDuplicates: true },
        ),
    );
  },

  async removeStudent(studentId) {
    await must(getBrowserClient().from("students").delete().eq("id", studentId));
  },

  async setLogin(studentId, password) {
    return must(getBrowserClient().rpc("set_student_login", { student: studentId, password })) as Promise<string>;
  },

  async setChatPaused(studentId, paused) {
    await must(getBrowserClient().from("students").update({ chat_paused: paused }).eq("id", studentId));
  },
};

// ---------------------------------------------------------------- chat

const HISTORY = 60;

type MessageRow = {
  id: string;
  room_id: string;
  student_id: string | null;
  staff_id: string | null;
  author_name: string;
  author_label: string;
  kind: ChatMessage["kind"];
  body: string;
  cheers: number;
  hidden_at: string | null;
  created_at: string;
};

const toMessage = (row: MessageRow) => ({
  id: row.id,
  roomId: row.room_id,
  authorId: row.student_id ?? row.staff_id ?? "",
  author: row.author_name,
  label: row.author_label,
  kind: row.kind,
  body: row.body,
  cheers: row.cheers,
  hidden: row.hidden_at !== null,
  createdAt: row.created_at,
});

/** The database sends whole rows, except for a hidden message, where it sends only the id. */
const toChange = (row: MessageRow): ChatChange =>
  row.hidden_at
    ? { type: "hidden", id: row.id, roomId: row.room_id }
    : { type: "message", message: toMessage(row) };

export const supabaseChatStore: ChatStore = {
  async join(role) {
    const supabase = getBrowserClient();
    const { data } = await supabase.auth.getSession();
    if (!data.session) return null;
    const me = (await must(supabase.rpc("my_chat"))) as unknown as
      | (Omit<ChatMember, "rooms"> & { rooms: Array<{ id: string; grade?: Grade; section?: string }> })
      | null;
    if (me?.role !== role) return null;
    return {
      ...me,
      rooms: me.rooms.map(({ id, grade, section }) => ({
        id,
        name: grade ? gradeName(grade, section) : "Whole School",
      })),
    };
  },

  async history(roomId) {
    const rows = await must(
      getBrowserClient()
        .from("chat_messages")
        .select("*, chat_cheers(user_id), chat_reports(user_id)")
        .eq("room_id", roomId)
        .order("created_at", { ascending: false })
        .limit(HISTORY),
    );
    return (rows ?? [])
      .map((row) => ({
        ...toMessage(row),
        // Row-level security answers with this person's own cheers only.
        cheered: row.chat_cheers.length > 0,
        reported: row.chat_reports.length > 0,
      }))
      .reverse();
  },

  async post(roomId, body, announce) {
    await must(getBrowserClient().rpc("post_message", { room: roomId, body, announce }));
  },

  async cheer(messageId, cheering) {
    await must(getBrowserClient().rpc("cheer_message", { message: messageId, cheering }));
  },

  async report(messageId) {
    await must(getBrowserClient().rpc("report_message", { message: messageId }));
  },

  async moderate(messageId, hide) {
    await must(getBrowserClient().rpc("moderate_message", { message: messageId, hide }));
  },

  listen(member, events) {
    const supabase = getBrowserClient();
    const channels = member.rooms.map((room) => {
      const channel = supabase.channel(`chat:${room.id}`, {
        config: { private: true, presence: { key: member.id } },
      });
      channel
        .on("broadcast", { event: "message" }, ({ payload }) => events.onChange(toChange(payload as MessageRow)))
        .on("presence", { event: "sync" }, () => events.onHere(room.id, Object.keys(channel.presenceState()).length));
      return {
        channel,
        onLive: () => {
          void channel.track({ at: new Date().toISOString() });
          events.onLive(room.id);
        },
      };
    });
    const school = member.role === "staff" ? member.rooms[0] : undefined;
    if (school) {
      const channel = supabase
        .channel(`staff:${school.id}`, { config: { private: true } })
        .on("broadcast", { event: "report" }, ({ payload }) => events.onReport(String(payload.id)));
      channels.push({ channel, onLive: () => {} });
    }

    let live = true;
    void supabase.realtime.setAuth().then(() => {
      if (!live) return;
      for (const { channel, onLive } of channels) {
        channel.subscribe((status) => status === "SUBSCRIBED" && live && onLive());
      }
    });
    return () => {
      live = false;
      for (const { channel } of channels) void supabase.removeChannel(channel);
    };
  },
};
