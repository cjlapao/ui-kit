import { FileTree } from "@cjlapao/ui-kit";
import type { TreeItem } from "@cjlapao/ui-kit";

/** `tagPlacement="below"` is what a narrow browser asks for when a row carries
 *  two pieces of state: `pending` and `agent:brainstormer` together take more
 *  room than the filename has left, so every name on the page comes home as
 *  `B…`. Placement is the only thing that differs from the git example — the
 *  tags, their tones, their tooltips and the decoration contract are still
 *  `TreeItem.trailing`'s. The name keeps the whole first line and the pills get
 *  a line of their own under it, in a strip that scrolls sideways rather than
 *  wrapping, so `accessibility-audit.md`'s five tags are one short scroll and
 *  not a second paragraph of chrome. */
const ITEMS: TreeItem[] = [
  {
    id: "docs",
    label: "Documents",
    icon: "Folder",
    children: [
      {
        id: "brainstorm",
        label: "brainstorm-notes.md",
        icon: "Book",
        trailing: [
          { label: "pending", tone: "amber", title: "Awaiting a review" },
          { label: "agent:brainstormer", title: "Owned by an agent" },
        ],
      },
      {
        id: "plan",
        label: "plan-for-the-drawer-redesign.md",
        icon: "Book",
        trailing: [
          { label: "pending", tone: "amber", title: "Awaiting a review" },
          { label: "agent:brainstormer", title: "Owned by an agent" },
        ],
      },
      {
        id: "qa",
        label: "qa-hello-note.md",
        icon: "Book",
        trailing: [
          { label: "ready", tone: "green", title: "Reviewed and merged" },
          { label: "user:3002", tone: "blue", title: "Owned by a person" },
        ],
      },
      {
        id: "scrollbars",
        label: "something-about-scrollbars.md",
        icon: "Book",
        trailing: [
          { label: "ready", tone: "green", title: "Reviewed and merged" },
          { label: "user:3002", tone: "blue", title: "Owned by a person" },
        ],
      },
      {
        id: "audit",
        label: "accessibility-audit.md",
        icon: "Book",
        trailing: [
          { label: "ready", tone: "green", title: "Reviewed and merged" },
          { label: "user:3002", tone: "blue", title: "Owned by a person" },
          { label: "a11y", title: "Flagged for the audit" },
          { label: "+18", tone: "green", title: "18 lines added" },
          { label: "−3", tone: "red", title: "3 lines removed" },
        ],
      },
      { id: "readme", label: "README.md", icon: "Book" },
    ],
  },
];

export default function BelowTags() {
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <div className="h-80 rounded-lg border border-neutral-200 dark:border-neutral-800">
        <FileTree
          items={ITEMS}
          topId="docs"
          ariaLabel="Workspace documents"
          selectionMode="single"
          tagPlacement="below"
        />
      </div>
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        Read the names: none of them lost a letter to a pill. A name longer than
        the line still truncates — that is what a line is — but it no longer
        competes with the row&rsquo;s state for it.{" "}
        <b>accessibility-audit.md</b> carries five tags, so its strip scrolls
        sideways on the trackpad or a drag; the fade at an edge is the cue that
        more waits there, and a row whose pills all fit shows no fade at all.{" "}
        <b>README.md</b> has no tags, so it stays one line high: placement is a
        question only a tagged row answers.
      </p>
    </div>
  );
}
