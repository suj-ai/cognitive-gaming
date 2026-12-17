"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import { Button, Choice, DotsLoader, Field, IconButton, Notice, StatusPill, Tabs } from "@/brand";
import { MAX_MESSAGE_LENGTH, type ChatMember, type ChatMessage } from "@/chat/types";
import type { Chat } from "@/chat/useChat";
import { gameTitle } from "@/games/catalog";

const ACTION = "body-sm min-h-11 font-semibold text-violet-600 hover:text-violet-700 disabled:text-ink-muted";
const time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const day = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });

const when = (createdAt: string) => {
  const date = new Date(createdAt);
  if (date.getTime() === 0) return "";
  return date.toDateString() === new Date().toDateString() ? time.format(date) : day.format(date);
};

/** The rooms, the messages and the box to write in. Fills the height it is given. */
export function ChatPanel({ chat, onClose }: { chat: Chat; onClose?: () => void }) {
  const { member, messages, openRoomId } = chat;
  const list = useRef<HTMLOListElement>(null);
  const newest = messages?.at(-1)?.id;

  useEffect(() => {
    const element = list.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [newest, openRoomId]);

  if (!member || !openRoomId) return null;
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="heading-sm text-ink">Chat</h2>
          <p className="body-sm text-ink-muted">
            {chat.here === 1 ? "Only you are here now" : chat.here > 1 ? `${chat.here} people here now` : "Joining the chat"}
          </p>
        </div>
        {onClose ? <IconButton icon="close" label="Close chat" onClick={onClose} /> : null}
      </div>
      <div className="shrink-0 overflow-x-auto pb-1">
        <Tabs
          label="Rooms"
          items={member.rooms.map((room) => ({
            id: room.id,
            label: chat.unread[room.id] ? `${room.name} (${chat.unread[room.id]})` : room.name,
          }))}
          value={openRoomId}
          onChange={chat.show}
        />
      </div>
      {chat.error ? (
        <Notice status="needs-attention" title="That did not work" onClose={chat.clearError}>
          {chat.error}
        </Notice>
      ) : null}
      <ol ref={list} role="log" aria-label="Messages" className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
        {messages === null ? (
          <li className="flex justify-center py-8">
            <DotsLoader label="Loading messages" />
          </li>
        ) : messages.length === 0 ? (
          <li className="body-sm py-8 text-center text-ink-muted">No messages yet. Say hello.</li>
        ) : (
          messages.map((message) => <Message key={message.id} message={message} member={member} chat={chat} />)
        )}
      </ol>
      <Composer key={openRoomId} member={member} onSend={chat.post} />
    </div>
  );
}

function Message({ message, member, chat }: { message: ChatMessage; member: ChatMember; chat: Chat }) {
  const mine = message.authorId === member.id;
  const staff = member.role === "staff";
  const cheers = message.cheers > 0 ? ` (${message.cheers})` : "";
  const cheer = mine ? (
    message.cheers > 0 ? <span className="body-sm text-ink-muted">Cheers{cheers}</span> : null
  ) : (
    <button
      type="button"
      className={ACTION}
      aria-pressed={message.cheered}
      aria-label={`Cheer ${message.author}${cheers}`}
      onClick={() => void chat.cheer(message)}
    >
      {message.cheered ? "Cheered" : "Cheer"}
      {cheers}
    </button>
  );

  if (message.kind === "activity") {
    return (
      <li className="flex flex-wrap items-center justify-center gap-x-3 text-center">
        <span className="body-sm text-ink-secondary">
          {mine ? "You" : message.author} finished {gameTitle(message.body)}
        </span>
        {cheer}
      </li>
    );
  }

  const ground =
    message.kind === "announcement" ? "border border-violet-300 bg-violet-100" : mine ? "ml-8 bg-violet-100" : "mr-8 bg-pill-ground";
  return (
    <li className={`rounded-md px-4 py-2 ${ground}`}>
      <p className="body-sm flex flex-wrap items-baseline gap-x-2 text-ink-muted">
        <span className="font-semibold text-ink">{mine ? "You" : message.author}</span>
        <span>{message.kind === "announcement" ? `${message.label}, announcement` : message.label}</span>
        <time dateTime={message.createdAt}>{when(message.createdAt)}</time>
      </p>
      <p className={`whitespace-pre-wrap break-words ${message.hidden ? "text-ink-muted line-through" : "text-ink"}`}>
        {message.body}
      </p>
      <div className="flex flex-wrap items-center gap-x-4">
        {message.hidden ? null : cheer}
        {staff && message.reported ? <StatusPill status="needs-attention">Reported</StatusPill> : null}
        {staff && message.reported ? (
          <button type="button" className={ACTION} onClick={() => void chat.moderate(message, false)}>
            Keep
          </button>
        ) : null}
        {staff ? (
          <button type="button" className={ACTION} onClick={() => void chat.moderate(message, !message.hidden)}>
            {message.hidden ? "Show Again" : "Hide"}
          </button>
        ) : mine || message.kind === "announcement" ? null : (
          <button
            type="button"
            className={ACTION}
            disabled={message.reported}
            aria-label={`Report message from ${message.author}`}
            onClick={() => void chat.report(message)}
          >
            {message.reported ? "Reported" : "Report"}
          </button>
        )}
      </div>
    </li>
  );
}

function Composer({ member, onSend }: { member: ChatMember; onSend: Chat["post"] }) {
  const [text, setText] = useState("");
  const [announce, setAnnounce] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    if (await onSend(text, announce)) {
      setText("");
      setAnnounce(false);
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="shrink-0 space-y-2">
      <div className="flex items-end gap-3">
        <Field
          className="min-w-0 flex-1"
          label="Message"
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={MAX_MESSAGE_LENGTH}
          autoComplete="off"
        />
        <Button type="submit" variant="charcoal" className="mb-1" loading={busy} loadingLabel="Sending">
          Send
        </Button>
      </div>
      {member.role === "staff" ? (
        <Choice
          label="Send as an announcement"
          checked={announce}
          onChange={(event) => setAnnounce(event.target.checked)}
        />
      ) : (
        <p className="body-sm text-ink-muted">Be kind. Teachers can read everything here.</p>
      )}
    </form>
  );
}
