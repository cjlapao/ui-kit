import { useState } from "react";
import { Tree } from "@cjlapao/ui-kit";
import type { TreeItem } from "@cjlapao/ui-kit";

/** One row is ever a tab stop, and `Tab` therefore leaves the tree after a single press.
 *  Everything else happens on the arrows: down and up walk the rows that are drawn, right
 *  opens a branch and then walks into it, left shuts one and climbs back to the parent, and
 *  Enter or Space chooses the row under focus. The chevron is `aria-hidden` and out of the tab
 *  order, so the arrows are not an alternative to it — they are the only keyboard way in. */
const ITEMS: TreeItem[] = [
  {
    id: "content",
    label: "Content",
    children: [
      { id: "pages", label: "Pages", children: [{ id: "home", label: "Home.mdx" }] },
      { id: "blog", label: "Blog", children: [{ id: "notes", label: "Release notes.mdx" }] },
    ],
  },
  { id: "readme", label: "README.md" },
];

const KEYS: { keys: string; action: string }[] = [
  { keys: "Tab", action: "in and out — one row holds the stop" },
  { keys: "↓ ↑", action: "move through what is drawn" },
  { keys: "Home End", action: "first row, last row" },
  { keys: "→", action: "open a branch, then enter it" },
  { keys: "←", action: "shut a branch, then climb out" },
  { keys: "Enter / Space", action: "choose the focused row" },
];

export default function Keyboard() {
  const [focus, setFocus] = useState("no row has focus yet");

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div
        className="rounded-lg border border-neutral-200 p-1 dark:border-neutral-800"
        onFocusCapture={(event) => {
          const row = (event.target as HTMLElement).closest<HTMLElement>("[data-tree-id]");
          if (row) setFocus(`${row.dataset.treeId ?? "?"} holds focus`);
        }}
      >
        <Tree
          items={ITEMS}
          selectionMode="multiple"
          ariaLabel="Site export"
          defaultExpandedIds={["content"]}
        />
      </div>
      <p className="text-xs text-neutral-500">{focus}</p>
      <dl className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-neutral-400 dark:text-neutral-500">
        {KEYS.map((entry) => (
          <span key={entry.keys} className="inline-flex items-center gap-1.5">
            <kbd className="rounded border border-neutral-300 bg-neutral-50 px-1.5 py-0.5 font-sans text-[10px] font-medium text-neutral-600 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
              {entry.keys}
            </kbd>
            {entry.action}
          </span>
        ))}
      </dl>
    </div>
  );
}
