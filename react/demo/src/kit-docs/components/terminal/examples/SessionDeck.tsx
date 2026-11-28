import { useRef, useState } from "react";
import { TerminalTabs } from "@cjlapao/ui-kit";
import type { TerminalHandle, TerminalSession } from "@cjlapao/ui-kit";

const BANNER = (name: string) =>
  `\x1b[1m${name}${"\x1b[0m$ "}npm run lint\r\n\x1b[32m✓ no problems\x1b[0m\r\n`;

let counter = 0;

/**
 * A deck that echoes. Nothing here runs a shell: `onData` writes the bytes straight
 * back, which is what makes the grid visible without a transport. A real application
 * sends those bytes to a PTY and writes the answer in through the handle — and it is
 * `onReady` that hands over the handle to write with, per session.
 *
 * Both sessions stay mounted while one of them is on screen, so switching back shows
 * what left rather than a fresh grid.
 */
export default function SessionDeck() {
  const [sessions, setSessions] = useState<TerminalSession[]>([
    {
      id: "shell",
      label: "shell — ~/code/ui-kit",
      metadata: "zsh",
      initialData: BANNER("cjlapao@dev"),
    },
    {
      id: "logs",
      label: "logs — api",
      metadata: "read-only",
      readOnly: true,
      initialData: BANNER("api"),
    },
  ]);
  const handles = useRef(new Map<string, TerminalHandle>());

  return (
    <TerminalTabs
      height={280}
      tone="blue"
      sessions={sessions}
      addLabel="New shell"
      onAdd={() => {
        counter += 1;
        const id = `shell-${counter}`;
        setSessions((list) => [
          ...list,
          { id, label: `shell ${counter}`, metadata: "zsh", initialData: BANNER("cjlapao@dev") },
        ]);
      }}
      onClose={(id) => {
        handles.current.delete(id);
        setSessions((list) => list.filter((session) => session.id !== id));
      }}
      onReady={(id, terminal) => handles.current.set(id, terminal)}
      onData={(id, data) => handles.current.get(id)?.write(data)}
    />
  );
}
