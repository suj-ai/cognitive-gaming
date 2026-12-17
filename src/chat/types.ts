export type ChatRoom = { id: string; name: string };

/** The signed-in person as chat sees them. */
export type ChatMember = {
  /** The student id, or the user id for staff. */
  id: string;
  role: "student" | "staff";
  name: string;
  rooms: ChatRoom[];
};

export type ChatMessage = {
  id: string;
  roomId: string;
  authorId: string;
  author: string;
  /** Such as "Grade 8 A" or "Teacher". */
  label: string;
  kind: "message" | "announcement" | "activity";
  /** For an activity, the id of the game that was finished. */
  body: string;
  cheers: number;
  /** Whether this person cheered it. */
  cheered: boolean;
  /** For staff, whether anyone reported it. For students, whether they did. */
  reported: boolean;
  hidden: boolean;
  createdAt: string;
};

/** What arrives live. It cannot know what this person cheered or reported. */
export type ChatChange =
  | { type: "message"; message: Omit<ChatMessage, "cheered" | "reported"> }
  | { type: "hidden"; id: string; roomId: string };

export type ChatEvents = {
  onChange: (change: ChatChange) => void;
  onReport: (messageId: string) => void;
  /** How many people have this room open now. */
  onHere: (roomId: string, count: number) => void;
  /** The room is live. Called again after a dropped connection, when messages may have been missed. */
  onLive: (roomId: string) => void;
};

export const MAX_MESSAGE_LENGTH = 500;
