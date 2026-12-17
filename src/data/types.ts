import type { ChatEvents, ChatMember, ChatMessage } from "@/chat/types";
import type { Grade, Room, Session, Student, Trial } from "@/lib/training/types";

/** An error whose message can be shown to the person using the app. */
export class StoreError extends Error {}

/** Someone in a seat. Login is false when they only used the class code. */
export type Seated = { room: Room; student: Student; login: boolean };

export type StaffStudent = Student & {
  /** Null until a teacher gives them a login. */
  username: string | null;
  chatPaused: boolean;
};

export type StaffClass = {
  id: string;
  grade: Grade;
  section: string;
  code: string;
  students: StaffStudent[];
};

export type StaffSchool = { name: string; classes: StaffClass[] };

/** Everything the student screens read and write. */
export type StudentStore = {
  signIn(username: string, password: string): Promise<Seated>;
  openClass(code: string): Promise<Room>;
  takeSeat(room: Room, studentId: string): Promise<Student>;
  /** The seat this browser last took, or null. */
  resume(): Promise<Seated | null>;
  /** Signs out a student who has a login. */
  leaveSeat(): Promise<void>;
  /** Safe to call again with the same session after a failure. */
  saveSession(student: Student, session: Session, trials: Trial[]): Promise<Student>;
  /** Ids of the bank questions this student had lately in one game, newest first. */
  seenQuestions(studentId: string, gameId: string): Promise<string[]>;
};

/** Everything the staff room reads and writes. */
export type StaffStore = {
  /** Null until the teacher has set up a school. */
  getSchool(): Promise<StaffSchool | null>;
  createSchool(name: string): Promise<void>;
  addClass(grade: Grade, section: string): Promise<void>;
  addStudents(classId: string, names: string[]): Promise<void>;
  removeStudent(studentId: string): Promise<void>;
  /** Makes a login, or changes the password of the one they have. Answers with the username. */
  setLogin(studentId: string, password: string): Promise<string>;
  setChatPaused(studentId: string, paused: boolean): Promise<void>;
};

/** Realtime chat, for students and staff. */
export type ChatStore = {
  /** Null when this person cannot chat, such as a student without a login. */
  join(role: ChatMember["role"]): Promise<ChatMember | null>;
  /** The latest messages, oldest first. */
  history(roomId: string): Promise<ChatMessage[]>;
  post(roomId: string, body: string, announce: boolean): Promise<void>;
  cheer(messageId: string, cheering: boolean): Promise<void>;
  report(messageId: string): Promise<void>;
  /** Staff only. Hiding and keeping both clear the reports. */
  moderate(messageId: string, hide: boolean): Promise<void>;
  /** Listens to every room at once. Call the answer to stop. */
  listen(member: ChatMember, events: ChatEvents): () => void;
};
