import { useState } from "react";
import { FileTree } from "@cjlapao/ui-kit";
import type { TreeItem } from "@cjlapao/ui-kit";

/** With `onActivate` the page owns the activation gesture: double-click and Enter
 *  report the node and nothing re-roots — the folder you double-clicked is still
 *  on screen, its fold left exactly where it started because the double-click
 *  pairing undoes the first click's open. Files take the same call: the page
 *  is the file-open callback now. Browsing continues the pointer way: single-click
 *  selects and opens a folder in place, the chevron opens without selecting. */
const ITEMS: TreeItem[] = [
  {
    id: "root",
    label: "/",
    icon: "Server",
    children: [
      {
        id: "home",
        label: "home",
        icon: "Home",
        children: [
          {
            id: "user",
            label: "user",
            icon: "User",
            children: [
              {
                id: "documents",
                label: "Documents",
                icon: "Folder",
                children: [
                  { id: "readme", label: "README.md", icon: "File" },
                  { id: "notes", label: "notes.txt", icon: "File" },
                ],
              },
              {
                id: "pictures",
                label: "Pictures",
                icon: "Image",
                children: [{ id: "logo", label: "logo.png", icon: "Image" }],
              },
            ],
          },
        ],
      },
      {
        id: "etc",
        label: "etc",
        icon: "Settings",
        children: [{ id: "config", label: "config", icon: "File" }],
      },
    ],
  },
];

export default function Activations() {
  const [log, setLog] = useState<string[]>([]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="rounded-lg border border-neutral-200 dark:border-neutral-800">
        <FileTree
          items={ITEMS}
          rootLabel="My Files"
          ariaLabel="Workspace files"
          selectionMode="single"
          onActivate={(node) =>
            setLog((previous) =>
              [
                node.children?.length
                  ? `folder “${node.label}” — reported; the browser did not move`
                  : `file “${node.label}” — this is where the page opens it`,
                ...previous,
              ].slice(0, 4),
            )
          }
        />
      </div>
      <ul className="w-full space-y-1">
        {log.length === 0 && (
          <li className="text-xs text-neutral-500 dark:text-neutral-400">
            Double-click or press Enter on a row — the header never changes; the
            log records what the page was told instead.
          </li>
        )}
        {log.map((line, lineIndex) => (
          <li
            key={`${lineIndex}-${line}`}
            className="rounded-md bg-neutral-50 px-2 py-1 font-mono text-[11px] text-neutral-600 dark:bg-neutral-800/60 dark:text-neutral-300"
          >
            {line}
          </li>
        ))}
      </ul>
    </div>
  );
}
