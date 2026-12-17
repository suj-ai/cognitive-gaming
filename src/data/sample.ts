import type { ChatChange, ChatMessage, ChatRoom } from "@/chat/types";
import {
  StoreError,
  type ChatStore,
  type StaffClass,
  type StaffSchool,
  type StaffStore,
  type StaffStudent,
  type StudentStore,
} from "@/data/types";
import { gamesFor } from "@/games/catalog";
import { questionsIn } from "@/games/questions";
import { toSession } from "@/lib/training/progression";
import { gradeName, SKILLS } from "@/lib/training/skills";
import { GRADES, type Grade, type Room, type Session } from "@/lib/training/types";

/**
 * A made-up school kept in this browser, so the app works before Supabase is
 * connected. Names and results are invented.
 */

const STORAGE_KEY = "ur-cognitive.sample.v1";
const NAMES = ["Aarav", "Diya", "Ishaan", "Kavya", "Meera", "Nikhil", "Riya", "Rohan", "Sara", "Vihaan", "Zoya", "Dev"];
const DAY = 24 * 60 * 60 * 1000;

type Saved = {
  school: StaffSchool;
  seat: { classId: string; studentId: string } | null;
  /** Bank questions by student and game, newest first. Missing in samples saved before this existed. */
  seen?: Record<string, string[]>;
};

const SEEN_LIMIT = 40;
const seenKey = (studentId: string, gameId: string) => `${studentId}/${gameId}`;

export const sampleCode = (grade: Grade) => `GRADE${grade}AA`;

/** The same made-up results for the same student every time. */
function inventSessions(seed: number, grade: Grade, now: number): Session[] {
  const count = seed % 4 === 3 ? 0 : 3 + (seed % 5);
  return Array.from({ length: count }, (_, index) => {
    const skill = SKILLS[(seed + index) % SKILLS.length];
    const finished = now - index * 2 * DAY - (seed % 9) * DAY;
    return toSession({
      id: `sample-${grade}-${seed}-${index}`,
      gameId: gamesFor(skill.id)[index % 2].id,
      skill: skill.id,
      level: Math.max(1, grade - 5 + ((seed + index) % 3) - 1),
      startedAt: new Date(finished - 150_000).toISOString(),
      finishedAt: new Date(finished).toISOString(),
      result: {
        score: 100,
        accuracy: 52 + ((seed * 17 + index * 23) % 48),
        bestStreak: 2,
        summary: "Sample result.",
        trials: [],
      },
    });
  });
}

function createSample(now: number): Saved {
  const classes = GRADES.map((grade): StaffClass => {
    const students = NAMES.slice(0, 8 + (grade % 5)).map((name, index): StaffStudent => {
      const sessions = inventSessions(grade * 3 + index, grade, now);
      return {
        id: `sample-${grade}-${name.toLowerCase()}`,
        name,
        grade,
        xp: sessions.reduce((sum, session) => sum + session.xp, 0),
        sessions,
        username: null,
        chatPaused: false,
      };
    });
    return { id: `sample-${grade}`, grade, section: "A", code: sampleCode(grade), students };
  });
  return { school: { name: "Sample School", classes }, seat: null };
}

let memory: Saved | null = null;

function load(): Saved {
  if (memory) return memory;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) memory = JSON.parse(stored) as Saved;
  } catch {
    // Storage can be blocked or damaged. Start again with a fresh sample.
  }
  memory ??= createSample(Date.now());
  return memory;
}

function save(next: Saved) {
  memory = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Changes still apply until the page closes.
  }
}

const toRoom = (school: StaffSchool, entry: StaffClass): Room => ({
  id: entry.id,
  school: school.name,
  grade: entry.grade,
  section: entry.section,
  code: entry.code,
  students: entry.students.map(({ id, name }) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name)),
});

const updateClasses = (saved: Saved, change: (entry: StaffClass) => StaffClass): Saved => ({
  ...saved,
  school: { ...saved.school, classes: saved.school.classes.map(change) },
});

const NO_LOGINS = "The sample school has no logins. Connect Supabase to use them.";

export const sampleStudentStore: StudentStore = {
  async signIn() {
    throw new StoreError(NO_LOGINS);
  },

  async openClass(code) {
    const { school } = load();
    const entry = school.classes.find((item) => item.code === code.trim().toUpperCase());
    if (!entry) throw new StoreError("No class has that code.");
    return toRoom(school, entry);
  },

  async takeSeat(room, studentId) {
    const saved = load();
    const student = saved.school.classes.find((item) => item.id === room.id)?.students.find((item) => item.id === studentId);
    if (!student) throw new StoreError("That student is not in this class.");
    save({ ...saved, seat: { classId: room.id, studentId } });
    return student;
  },

  async resume() {
    const { school, seat } = load();
    const entry = school.classes.find((item) => item.id === seat?.classId);
    const student = entry?.students.find((item) => item.id === seat?.studentId);
    return entry && student ? { room: toRoom(school, entry), student, login: false } : null;
  },

  async leaveSeat() {
    save({ ...load(), seat: null });
  },

  async saveSession(student, session, trials) {
    if (student.sessions.some((item) => item.id === session.id)) return student;
    const next = { ...student, xp: student.xp + session.xp, sessions: [session, ...student.sessions] };
    const saved = updateClasses(load(), (entry) => ({
      ...entry,
      students: entry.students.map((item) => (item.id === student.id ? { ...item, ...next } : item)),
    }));
    const key = seenKey(student.id, session.gameId);
    const seen = [...questionsIn(trials), ...(saved.seen?.[key] ?? [])].slice(0, SEEN_LIMIT);
    save({ ...saved, seen: { ...saved.seen, [key]: seen } });
    return next;
  },

  async seenQuestions(studentId, gameId) {
    return load().seen?.[seenKey(studentId, gameId)] ?? [];
  },
};

export const sampleStaffStore: StaffStore = {
  async getSchool() {
    return load().school;
  },

  async createSchool(name) {
    const saved = load();
    save({ ...saved, school: { ...saved.school, name } });
  },

  async addClass(grade, section) {
    const saved = load();
    if (saved.school.classes.some((entry) => entry.grade === grade && entry.section === section)) {
      throw new StoreError("That is already on the list.");
    }
    const id = crypto.randomUUID();
    const entry: StaffClass = { id, grade, section, code: id.slice(0, 8).toUpperCase(), students: [] };
    const classes = [...saved.school.classes, entry].sort(
      (a, b) => a.grade - b.grade || a.section.localeCompare(b.section),
    );
    save({ ...saved, school: { ...saved.school, classes } });
  },

  async addStudents(classId, names) {
    save(
      updateClasses(load(), (entry) => {
        if (entry.id !== classId) return entry;
        const known = new Set(entry.students.map((student) => student.name));
        const added = names
          .filter((name) => !known.has(name))
          .map((name): StaffStudent => ({
            id: crypto.randomUUID(),
            name,
            grade: entry.grade,
            xp: 0,
            sessions: [],
            username: null,
            chatPaused: false,
          }));
        return { ...entry, students: [...entry.students, ...added] };
      }),
    );
  },

  async removeStudent(studentId) {
    save(
      updateClasses(load(), (entry) => ({
        ...entry,
        students: entry.students.filter((student) => student.id !== studentId),
      })),
    );
  },

  async setLogin() {
    throw new StoreError(NO_LOGINS);
  },

  async setChatPaused(studentId, paused) {
    save(
      updateClasses(load(), (entry) => ({
        ...entry,
        students: entry.students.map((student) =>
          student.id === studentId ? { ...student, chatPaused: paused } : student,
        ),
      })),
    );
  },
};

// ---------------------------------------------------------------- chat
// Nobody else is in the sample school, so messages live in memory until the page reloads.

const SCHOOL_ROOM: ChatRoom = { id: "sample-school", name: "Whole School" };
let chat: ChatMessage[] = [SCHOOL_ROOM.id, ...GRADES.map((grade) => `sample-${grade}`)].map((roomId) => ({
  id: `welcome-${roomId}`,
  roomId,
  authorId: "sample-teacher",
  author: "Ms Fatima",
  label: "Teacher",
  kind: "announcement",
  body: "Welcome to the chat. Cheer each other on, and be kind.",
  cheers: 0,
  cheered: false,
  reported: false,
  hidden: false,
  createdAt: new Date(0).toISOString(),
}));
const listeners = new Set<(change: ChatChange) => void>();
let author = { id: "sample-staff", name: "Teacher", label: "Teacher" };

function changeMessage(id: string, patch: (message: ChatMessage) => Partial<ChatMessage>) {
  chat = chat.map((item) => (item.id === id ? { ...item, ...patch(item) } : item));
  const message = chat.find((item) => item.id === id);
  if (message) for (const listener of listeners) listener({ type: "message", message });
}

export const sampleChatStore: ChatStore = {
  async join(role) {
    const { school, seat } = load();
    if (role === "staff") {
      author = { id: "sample-staff", name: "Teacher", label: "Teacher" };
      const rooms = school.classes.map(({ id, grade, section }) => ({ id, name: gradeName(grade, section) }));
      return { id: author.id, role, name: author.name, rooms: [SCHOOL_ROOM, ...rooms] };
    }
    const entry = school.classes.find((item) => item.id === seat?.classId);
    const student = entry?.students.find((item) => item.id === seat?.studentId);
    if (!entry || !student) return null;
    const label = gradeName(entry.grade, entry.section);
    author = { id: student.id, name: student.name, label };
    return {
      id: student.id,
      role,
      name: student.name,
      rooms: [{ id: entry.id, name: label }, SCHOOL_ROOM],
    };
  },

  async history(roomId) {
    return chat.filter((item) => item.roomId === roomId);
  },

  async post(roomId, body, announce) {
    const students = load().school.classes.flatMap((entry) => entry.students);
    if (students.some((student) => student.id === author.id && student.chatPaused)) {
      throw new StoreError("Your teacher has paused chat for you.");
    }
    const id = crypto.randomUUID();
    chat = [
      ...chat,
      {
        id,
        roomId,
        authorId: author.id,
        author: author.name,
        label: author.label,
        kind: announce ? "announcement" : "message",
        body: body.trim(),
        cheers: 0,
        cheered: false,
        reported: false,
        hidden: false,
        createdAt: new Date().toISOString(),
      },
    ];
    changeMessage(id, () => ({}));
  },

  async cheer(messageId, cheering) {
    changeMessage(messageId, () => ({ cheers: cheering ? 1 : 0, cheered: cheering }));
  },

  async report(messageId) {
    changeMessage(messageId, () => ({ reported: true }));
  },

  async moderate(messageId, hide) {
    changeMessage(messageId, () => ({ hidden: hide, reported: false }));
  },

  listen(member, { onChange, onHere, onLive }) {
    listeners.add(onChange);
    for (const room of member.rooms) {
      onHere(room.id, 1);
      onLive(room.id);
    }
    return () => listeners.delete(onChange);
  },
};
