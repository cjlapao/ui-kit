import { useState } from "react";
import {
  Chat,
  createLocalChatStorage,
  type ChatEvent,
  type ChatMessage,
} from "@cjlapao/ui-kit";

/**
 * The two extension seams, together: `renderMessage` takes the bubble over and
 * `onEvent` writes down what the component does around it. Everything else — the
 * rail, the folders, the paging, the streaming — keeps running underneath the
 * element you drew, which is the whole point of a seam that replaces one thing
 * rather than the whole card.
 */
const storage = createLocalChatStorage({ prefix: "demo.chat.bubble" });

function Bubble({ message, streaming }: { message: ChatMessage; streaming: boolean }) {
  const mine = message.role === "user";
  return (
    <div
      className={
        mine
          ? "max-w-[80%] rounded-lg border border-blue-300 bg-blue-50 px-3 py-2 text-sm text-blue-900"
          : "max-w-[80%] rounded-lg border border-neutral-200 px-3 py-2 text-sm"
      }
    >
      <span className="whitespace-pre-wrap">{message.content}</span>
      {message.error && (
        <span className="mt-1 block text-xs text-red-600">{message.error}</span>
      )}
      {streaming && <span className="ms-1 opacity-60">…</span>}
    </div>
  );
}

export default function CustomBubble() {
  const [events, setEvents] = useState<string[]>([]);
  const record = (event: ChatEvent) =>
    setEvents((prev) => [...prev.slice(-4), event.type]);

  return (
    <div className="flex w-full flex-col gap-3">
      <Chat
        storage={storage}
        height={380}
        onEvent={record}
        renderMessage={(message, state) => (
          <Bubble message={message} streaming={state.streaming} />
        )}
      />
      <ul className="flex flex-col gap-1 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
        {events.map((line, index) => (
          <li key={`${index}:${line}`}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
