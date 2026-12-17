import { describe, expect, it } from "vitest";

import { chatReducer, EMPTY_CHAT, type ChatState } from "@/chat/state";
import type { ChatMember, ChatMessage } from "@/chat/types";

const ROOM = "room";
const at = (second: number) => `2026-12-17T10:00:${String(second).padStart(2, "0")}.5+00:00`;
const message = (id: string, second: number, extra: Partial<ChatMessage> = {}): ChatMessage => ({
  id,
  roomId: ROOM,
  authorId: "riya",
  author: "Riya",
  label: "Grade 8 A",
  kind: "message",
  body: id,
  cheers: 0,
  cheered: false,
  reported: false,
  hidden: false,
  createdAt: at(second),
  ...extra,
});
const me: ChatMember = { id: "dev", role: "student", name: "Dev", rooms: [{ id: ROOM, name: "Grade 8 A" }] };
const teacher: ChatMember = { ...me, id: "teacher", role: "staff" };

const loaded = (...messages: ChatMessage[]) => chatReducer(EMPTY_CHAT, { type: "history", roomId: ROOM, messages });
const arrive = (state: ChatState, next: ChatMessage, openRoomId: string | null = null, member = me) =>
  chatReducer(state, { type: "change", change: { type: "message", message: next }, member, openRoomId });
const ids = (state: ChatState) => state.messages[ROOM].map((item) => item.id);

describe("chat state", () => {
  it("counts a new message as unread unless its room is open or it is mine", () => {
    const state = loaded(message("a", 1));
    expect(arrive(state, message("b", 2)).unread[ROOM]).toBe(1);
    expect(arrive(state, message("b", 2), ROOM).unread[ROOM]).toBeUndefined();
    expect(arrive(state, message("b", 2, { authorId: "dev" })).unread[ROOM]).toBeUndefined();
    expect(arrive(state, message("b", 2, { kind: "activity" })).unread[ROOM]).toBeUndefined();
  });

  it("updates a cheered message in place and remembers that I cheered it", () => {
    // What arrives live says nothing about me.
    const { cheered: _cheered, reported: _reported, ...live } = message("a", 1, { cheers: 3 });
    const state = chatReducer(loaded(message("a", 1, { cheered: true }), message("b", 2)), {
      type: "change",
      change: { type: "message", message: live },
      member: me,
      openRoomId: null,
    });
    expect(state.messages[ROOM][0]).toMatchObject({ cheers: 3, cheered: true });
    expect(ids(state)).toEqual(["a", "b"]);
    expect(state.unread[ROOM]).toBeUndefined();
  });

  it("keeps a message that arrived while the history was loading", () => {
    const state = arrive(EMPTY_CHAT, message("late", 9));
    const merged = chatReducer(state, { type: "history", roomId: ROOM, messages: [message("a", 1), message("b", 2)] });
    expect(ids(merged)).toEqual(["a", "b", "late"]);
  });

  it("takes a hidden message away from students and marks it for staff", () => {
    const change = { type: "hidden", id: "a", roomId: ROOM } as const;
    const state = loaded(message("a", 1), message("b", 2));
    expect(ids(chatReducer(state, { type: "change", change, member: me, openRoomId: null }))).toEqual(["b"]);
    const seen = chatReducer(state, { type: "change", change, member: teacher, openRoomId: null });
    expect(seen.messages[ROOM][0]).toMatchObject({ id: "a", body: "a", hidden: true });
  });

  it("clears the count when a room is read", () => {
    const state = arrive(loaded(message("a", 1)), message("b", 2));
    expect(chatReducer(state, { type: "read", roomId: ROOM }).unread[ROOM]).toBe(0);
  });
});
