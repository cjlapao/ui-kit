import { useState } from "react";
import { FileTree } from "@cjlapao/ui-kit";
import type { TreeItem } from "@cjlapao/ui-kit";

/** With `locked` the page pins the browser to the root it chose: double-click
 *  and Enter no longer enter a folder, ↑ is dark, the quick links are dark,
 *  and the bold name no longer opens the address bar. Single click still
 *  selects and opens folders in place, so the tree stays browsable — it just
 *  never leaves home. The lock is on the pointer, not the page: a controlled
 *  `currentId` change would still re-root, and `onActivate` still reports. */
const ITEMS: TreeItem[] = [
  {
    id: "src",
    label: "src",
    icon: "Folder",
    children: [
      {
        id: "components",
        label: "components",
        icon: "Folder",
        children: [
          { id: "tree", label: "Tree.tsx", icon: "Code" },
          { id: "filetree", label: "FileTree.tsx", icon: "Code" },
        ],
      },
      { id: "index", label: "index.ts", icon: "Code" },
    ],
  },
  {
    id: "docs",
    label: "docs",
    icon: "Folder",
    children: [{ id: "readme", label: "README.md", icon: "Book" }],
  },
];

export default function Locked() {
  const [log, setLog] = useState<string[]>([]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="rounded-lg border border-neutral-200 dark:border-neutral-800">
        <FileTree
          items={ITEMS}
          rootLabel="Project"
          ariaLabel="Pinned project files"
          locked
          quickLinks={[{ id: "docs", label: "Docs", icon: "Book" }]}
          onActivate={(node) =>
            setLog((previous) =>
              [
                `“${node.label}” reported — the browser stayed put`,
                ...previous,
              ].slice(0, 3),
            )
          }
        />
      </div>
      <ul className="w-full space-y-1">
        {log.length === 0 && (
          <li className="text-xs text-neutral-500 dark:text-neutral-400">
            The root is pinned: double-click no longer enters, ↑ and the chip
            are dark, and the bold name opens nothing. Single-click still
            opens folders, and activation still reaches the page.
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
