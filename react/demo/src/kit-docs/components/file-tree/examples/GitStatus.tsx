import { FileTree } from "@cjlapao/ui-kit";
import type { TreeItem } from "@cjlapao/ui-kit";

/** `trailing` turns rows into the git panel's vocabulary: small right-aligned
 *  pills the truncating label pushes to the edge — a `modified` badge, a
 *  `+1` / `−1` pair, a `new` marker, a `conflict` warning. They are decoration
 *  only: the filter reads labels alone, and the row's accessible name stays
 *  the bare label, so a screen reader is never asked to parse a pill. The
 *  same field lives on plain Tree rows; here it rides the file browser. */
const ITEMS: TreeItem[] = [
  {
    id: "repo",
    label: "ui-kit",
    icon: "Folder",
    children: [
      {
        id: "review",
        label: "qa/review.md",
        icon: "Book",
        trailing: [
          { label: "modified", title: "Modified in working tree" },
          { label: "+1", tone: "green", title: "1 line added" },
          { label: "−1", tone: "red", title: "1 line removed" },
        ],
      },
      {
        id: "tree",
        label: "react/src/components/Tree.tsx",
        icon: "Code",
        trailing: [
          { label: "modified", title: "Modified in working tree" },
          { label: "+96", tone: "green", title: "96 lines added" },
          { label: "−2", tone: "red", title: "2 lines removed" },
        ],
      },
      {
        id: "lock",
        label: "react/src/components/Lock.tsx",
        icon: "Code",
        trailing: [{ label: "new", tone: "blue", title: "Untracked file" }],
      },
      {
        id: "merge",
        label: "common/i18n/messages.ts",
        icon: "Code",
        trailing: [
          { label: "conflict", tone: "amber", title: "Unmerged paths" },
        ],
      },
      { id: "readme", label: "README.md", icon: "Book" },
      { id: "pkg", label: "package.json", icon: "Code" },
    ],
  },
];

export default function GitStatus() {
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <div className="h-72 rounded-lg border border-neutral-200 dark:border-neutral-800">
        <FileTree
          items={ITEMS}
          topId="repo"
          ariaLabel="Working tree"
          selectionMode="single"
        />
      </div>
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        Rows without pills — README.md, package.json — are untouched rows:
        no trailing field, no extra markup. Filter for “modified” and the
        pills will not answer; only labels do.
      </p>
    </div>
  );
}
