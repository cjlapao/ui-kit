import { useState } from "react";
import { Button, Tree, collectExpandableIds } from "@cjlapao/ui-kit";
import type { TreeItem } from "@cjlapao/ui-kit";

/** With `expandedIds` present the tree never opens or shuts anything by itself: the chevron
 *  and the arrow keys only report through `onExpandedChange`, so a page that passes the list
 *  and drops the callback has a tree nobody can open. `onToggle` is the single-row view of the
 *  same event — the row that moved and where it went. `collectExpandableIds` is the kit's own
 *  helper for "every branch, in tree order", which is what an open-everything button needs. */
const ITEMS: TreeItem[] = [
  {
    id: "content",
    label: "Content",
    children: [
      { id: "pages", label: "Pages", children: [{ id: "home", label: "Home.mdx" }] },
      { id: "blog", label: "Blog", children: [{ id: "notes", label: "Release notes.mdx" }] },
    ],
  },
  {
    id: "assets",
    label: "Assets",
    children: [
      { id: "images", label: "Images", children: [{ id: "logo", label: "logo.svg" }] },
    ],
  },
];

const EVERY = collectExpandableIds(ITEMS);

export default function Controlled() {
  const [open, setOpen] = useState<string[]>(["content"]);
  const [last, setLast] = useState("nothing has moved yet");

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => setOpen(EVERY)}>
          Open every branch
        </Button>
        <Button size="sm" variant="outline" onClick={() => setOpen([])}>
          Shut them all
        </Button>
      </div>
      <div className="rounded-lg border border-neutral-200 p-1 dark:border-neutral-800">
        <Tree
          items={ITEMS}
          ariaLabel="Site export"
          expandedIds={open}
          onExpandedChange={setOpen}
          onToggle={(node, expanded) =>
            setLast(`${node.label} ${expanded ? "opened" : "shut"}`)
          }
        />
      </div>
      <p className="text-xs text-neutral-500">last movement: {last}</p>
    </div>
  );
}
