import type { ChatChange, ChatMember, ChatMessage } from "@/chat/types";

export type ChatState = {
  /** Oldest first, by room. A room is missing until something is known about it. */
  messages: Record<string, ChatMessage[]>;
  unread: Record<string, number>;
  here: Record<string, number>;
};

export type ChatAction =
  | { type: "history"; roomId: string; messages: ChatMessage[] }
  | { type: "change"; change: ChatChange; member: ChatMember; openRoomId: string | null }
  | { type: "patch"; id: string; patch: Partial<ChatMessage> }
  | { type: "read"; roomId: string }
  | { type: "here"; roomId: string; count: number };

export const EMPTY_CHAT: ChatState = { messages: {}, unread: {}, here: {} };

const inOrder = (messages: ChatMessage[]) =>
  [...messages].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));

function applyChange(
  state: ChatState,
  { change, member, openRoomId }: Extract<ChatAction, { type: "change" }>,
): ChatState {
  const roomId = change.type === "hidden" ? change.roomId : change.message.roomId;
  const known = state.messages[roomId] ?? [];
  const setRoom = (messages: ChatMessage[]) => ({ ...state, messages: { ...state.messages, [roomId]: messages } });

  if (change.type === "hidden") {
    return setRoom(
      member.role === "staff"
        ? known.map((item) => (item.id === change.id ? { ...item, hidden: true, reported: false } : item))
        : known.filter((item) => item.id !== change.id),
    );
  }

  const { message } = change;
  const before = known.find((item) => item.id === message.id);
  if (before) return setRoom(known.map((item) => (item === before ? { ...item, ...message } : item)));

  // An old message that changed, such as one that was cheered, is not news.
  const newest = known.at(-1);
  const isNew = !newest || Date.parse(message.createdAt) >= Date.parse(newest.createdAt);
  const counts = isNew && message.kind !== "activity" && message.authorId !== member.id && roomId !== openRoomId;
  const next = setRoom(inOrder([...known, { ...message, cheered: false, reported: false }]));
  return counts ? { ...next, unread: { ...state.unread, [roomId]: (state.unread[roomId] ?? 0) + 1 } } : next;
}

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case "history": {
      const loaded = new Set(action.messages.map((item) => item.id));
      const newest = Date.parse(action.messages.at(-1)?.createdAt ?? "") || 0;
      // Keep anything that arrived live while the history was on its way.
      const later = (state.messages[action.roomId] ?? []).filter(
        (item) => !loaded.has(item.id) && Date.parse(item.createdAt) > newest,
      );
      return { ...state, messages: { ...state.messages, [action.roomId]: inOrder([...action.messages, ...later]) } };
    }
    case "change":
      return applyChange(state, action);
    case "patch":
      return {
        ...state,
        messages: Object.fromEntries(
          Object.entries(state.messages).map(([roomId, messages]) => [
            roomId,
            messages.map((item) => (item.id === action.id ? { ...item, ...action.patch } : item)),
          ]),
        ),
      };
    case "read":
      return state.unread[action.roomId] ? { ...state, unread: { ...state.unread, [action.roomId]: 0 } } : state;
    case "here":
      return { ...state, here: { ...state.here, [action.roomId]: action.count } };
  }
}
