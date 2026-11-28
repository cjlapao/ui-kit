import { useState } from "react";
import { Tree } from "@cjlapao/ui-kit";
import type { TreeItem } from "@cjlapao/ui-kit";

/** Three trees, three modes. `single` replaces, so clicking a row twice keeps it chosen;
 *  `multiple` adds and removes with no modifier key; `checkbox` publishes `aria-checked`
 *  instead of `aria-selected` and derives a branch from its files — the branch below reads
 *  as checked because both of its files are listed, and its own id never enters the value. */
const ITEMS: TreeItem[] = [
  {
    id: "content",
    label: "Content",
    children: [
      { id: "home", label: "Home.mdx" },
      { id: "pricing", label: "Pricing.mdx" },
    ],
  },
  {
    id: "assets",
    label: "Assets",
    children: [{ id: "logo", label: "logo.svg" }],
  },
];

const OPEN = ["content", "assets"];

const Caption = ({ children }: { children: string }) => (
  <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">{children}</p>
);

export default function Choosing() {
  const [picked, setPicked] = useState<string[]>([]);

  return (
    <div className="flex flex-wrap items-start gap-6">
      <div className="flex flex-col gap-2">
        <Caption>One at a time</Caption>
        <div className="max-w-[14rem] rounded-lg border border-neutral-200 p-1 dark:border-neutral-800">
          <Tree items={ITEMS} selectionMode="single" ariaLabel="Single" defaultExpandedIds={OPEN} />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Caption>Any number</Caption>
        <div className="max-w-[14rem] rounded-lg border border-neutral-200 p-1 dark:border-neutral-800">
          <Tree
            items={ITEMS}
            selectionMode="multiple"
            ariaLabel="Multiple"
            defaultExpandedIds={OPEN}
            selectedIds={picked}
            onSelectionChange={setPicked}
          />
        </div>
        <p className="text-xs text-neutral-500">
          {picked.length ? picked.join(", ") : "nothing chosen yet"}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Caption>Checkboxes</Caption>
        <div className="max-w-[14rem] rounded-lg border border-neutral-200 p-1 dark:border-neutral-800">
          <Tree
            items={ITEMS}
            selectionMode="checkbox"
            ariaLabel="Checkboxes"
            defaultExpandedIds={OPEN}
            defaultSelectedIds={["home", "pricing"]}
          />
        </div>
        <p className="text-xs text-neutral-500">
          Content is checked although only its two files were ever chosen
        </p>
      </div>
    </div>
  );
}
