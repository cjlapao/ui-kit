import { useRef, useState } from "react";
import { Button, Terminal } from "@cjlapao/ui-kit";
import type { TerminalHandle } from "@cjlapao/ui-kit";

const LINES = [
  "\x1b[36m$ git status\x1b[0m\r\n",
  "On branch main\r\n",
  "Changes not staged for commit:\r\n",
  "\t\x1b[31mmodified:   src/index.ts\x1b[0m\r\n",
  "\x1b[32mnothing added to commit\x1b[0m\r\n",
];

/**
 * Everything after the first write comes through the handle, and the handle only
 * exists once the engine has mounted — which is what `onReady` is for. `write` takes
 * the bytes a transport would send; `writeln` adds the line break; `clear` wipes the
 * visible grid and `reset` returns the emulator to power-on state, colours included.
 */
export default function StreamingHandle() {
  const terminal = useRef<TerminalHandle | null>(null);
  const [mounted, setMounted] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      <Terminal
        height={220}
        ariaLabel="Repository status"
        onReady={(handle) => {
          terminal.current = handle;
          setMounted(true);
        }}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={!mounted}
          onClick={() => terminal.current?.write(LINES.join(""))}
        >
          Write a status
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!mounted}
          onClick={() => terminal.current?.writeln("\x1b[33m$ \x1b[0m")}
        >
          Write a prompt
        </Button>
        <Button size="sm" variant="ghost" disabled={!mounted} onClick={() => terminal.current?.clear()}>
          Clear
        </Button>
        <Button size="sm" variant="ghost" disabled={!mounted} onClick={() => terminal.current?.reset()}>
          Reset
        </Button>
      </div>
    </div>
  );
}
