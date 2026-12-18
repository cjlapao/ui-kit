import { useState } from "react";
import { TerminalTabs } from "@cjlapao/ui-kit";
import type { TerminalSession } from "@cjlapao/ui-kit";

/**
 * A deck with nothing in it is not an error, and it is not blank either: the card, its
 * header row and the add button all still render, and the body says one sentence —
 * the kit's own English unless `emptyState` replaces it. `onAdd` matters most exactly
 * here, because an empty deck with no way to make a session is a dead end.
 */
export default function EmptyDeck() {
  const [sessions, setSessions] = useState<TerminalSession[]>([]);

  return (
    <TerminalTabs
      height={200}
      sessions={sessions}
      emptyState="Attach a transport to open a session"
      addLabel="Attach"
      onAdd={() =>
        setSessions((list) => [
          ...list,
          { id: `pty-${list.length + 1}`, label: `pty ${list.length + 1}` },
        ])
      }
      onClose={(id) => setSessions((list) => list.filter((session) => session.id !== id))}
    />
  );
}
