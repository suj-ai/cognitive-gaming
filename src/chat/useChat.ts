"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";

import { chatReducer, EMPTY_CHAT } from "@/chat/state";
import type { ChatMember, ChatMessage } from "@/chat/types";
import { chatStore, errorMessage } from "@/data";

const SPEECH_MS = 7000;

/**
 * Joins every room this person has and keeps them up to date.
 * Pass a null key to stay out, and change the key to join again.
 */
export function useChat(role: ChatMember["role"], key: string | null) {
  const [joined, setJoined] = useState<{ key: string; member: ChatMember } | null>(null);
  const [state, dispatch] = useReducer(chatReducer, EMPTY_CHAT);
  const [openRoomId, setOpenRoomId] = useState<string | null>(null);
  const [speech, setSpeech] = useState<Readonly<Record<string, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const openRoom = useRef<string | null>(null);

  const member = joined && joined.key === key ? joined.member : null;

  const load = useCallback(
    (roomId: string) =>
      chatStore.history(roomId).then(
        (messages) => dispatch({ type: "history", roomId, messages }),
        (caught: unknown) => setError(errorMessage(caught)),
      ),
    [],
  );

  useEffect(() => {
    if (key === null) return;
    let live = true;
    let stop = () => {};
    const timers = new Set<number>();

    chatStore.join(role).then(
      (next) => {
        if (!live || !next) return;
        setJoined({ key, member: next });
        for (const room of next.rooms) void load(room.id);
        stop = chatStore.listen(next, {
          onChange: (change) => {
            dispatch({ type: "change", change, member: next, openRoomId: openRoom.current });
            if (change.type !== "message") return;
            const { authorId, body, kind, createdAt } = change.message;
            // Cheering an old message sends it again, and that is not somebody speaking.
            if (kind !== "message" || Date.now() - Date.parse(createdAt) > SPEECH_MS) return;
            setSpeech((current) => ({ ...current, [authorId]: body }));
            const timer = window.setTimeout(() => {
              timers.delete(timer);
              setSpeech(({ [authorId]: said, ...rest }) => (said === undefined || said === body ? rest : { ...rest, [authorId]: said }));
            }, SPEECH_MS);
            timers.add(timer);
          },
          onReport: (id) => dispatch({ type: "patch", id, patch: { reported: true } }),
          onHere: (roomId, count) => dispatch({ type: "here", roomId, count }),
          onLive: (roomId) => void load(roomId),
        });
      },
      (caught: unknown) => live && setError(errorMessage(caught)),
    );
    return () => {
      live = false;
      stop();
      for (const timer of timers) window.clearTimeout(timer);
      setSpeech({});
    };
  }, [key, load, role]);

  /** Opens a room, or closes chat with null. */
  const show = useCallback((roomId: string | null) => {
    openRoom.current = roomId;
    setOpenRoomId(roomId);
    setError(null);
    if (roomId) dispatch({ type: "read", roomId });
  }, []);

  /** True when it worked. */
  const attempt = async (work: () => Promise<void>) => {
    setError(null);
    try {
      await work();
      return true;
    } catch (caught) {
      setError(errorMessage(caught));
      return false;
    }
  };

  return {
    member,
    openRoomId: member ? openRoomId : null,
    messages: (openRoomId && state.messages[openRoomId]) || null,
    here: (openRoomId && state.here[openRoomId]) || 0,
    unread: state.unread,
    unreadTotal: (member?.rooms ?? []).reduce((sum, room) => sum + (state.unread[room.id] ?? 0), 0),
    /** What students just said in any room, by student id. */
    speech,
    error,
    clearError: () => setError(null),
    show,
    post: (body: string, announce: boolean) =>
      attempt(async () => {
        if (openRoomId) await chatStore.post(openRoomId, body, announce);
      }),
    cheer: ({ id, cheered }: ChatMessage) =>
      attempt(async () => {
        await chatStore.cheer(id, !cheered);
        dispatch({ type: "patch", id, patch: { cheered: !cheered } });
      }),
    report: ({ id }: ChatMessage) =>
      attempt(async () => {
        await chatStore.report(id);
        dispatch({ type: "patch", id, patch: { reported: true } });
      }),
    moderate: ({ id }: ChatMessage, hide: boolean) =>
      attempt(async () => {
        await chatStore.moderate(id, hide);
        dispatch({ type: "patch", id, patch: { hidden: hide, reported: false } });
      }),
  };
}

export type Chat = ReturnType<typeof useChat>;
