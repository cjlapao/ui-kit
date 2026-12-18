import { useState } from "react";
import { FileTree } from "@cjlapao/ui-kit";
import type { TreeItem } from "@cjlapao/ui-kit";

/** A project folder whose files hide one level deeper than the eye scans:
 *  `mascot.svg` lives under `assets/`, the migration under `db/`. The search
 *  reaches them anyway — `Tree.filter` matches recursively, keeps the ancestors
 *  of a hit and forces the branch holding one open, so a folder nobody
 *  unfolded surfaces its own contents. Nothing here re-implements that: the
 *  field hands the term over and the tree decides what survives. */
const ITEMS: TreeItem[] = [
  {
    id: "src",
    label: "src",
    icon: "Folder",
    children: [
      { id: "button", label: "Button.tsx", icon: "Code" },
      { id: "tree", label: "Tree.tsx", icon: "Code" },
      { id: "file-tree", label: "FileTree.tsx", icon: "Code" },
      {
        id: "styles",
        label: "styles",
        icon: "Folder",
        children: [
          { id: "tokens", label: "tokens.css", icon: "FileText" },
          { id: "theme", label: "theme.ts", icon: "Code" },
        ],
      },
    ],
  },
  {
    id: "assets",
    label: "assets",
    icon: "Folder",
    children: [
      { id: "mascot", label: "mascot.svg", icon: "Image" },
      { id: "logo", label: "logo.png", icon: "Image" },
    ],
  },
  {
    id: "db",
    label: "db",
    icon: "Folder",
    children: [{ id: "migration", label: "0007_add_owner.sql", icon: "File" }],
  },
  { id: "readme", label: "README.md", icon: "Book" },
];

/** Counted off the data rather than typed in, so the sentence under the
 *  browser cannot drift from what the browser was handed. */
const countNames = (nodes: TreeItem[]): number =>
  nodes.reduce((total, node) => total + 1 + countNames(node.children ?? []), 0);

/** The example&rsquo;s own tally, so the number is a fact the reader can check
 *  against the rows rather than a claim the component makes about itself. */
const countMatching = (nodes: TreeItem[], needle: string): number => {
  const q = needle.trim().toLowerCase();
  if (!q) return 0;
  return nodes.reduce(
    (hits, node) =>
      hits +
      (node.label.toLowerCase().includes(q) ? 1 : 0) +
      countMatching(node.children ?? [], q),
    0,
  );
};

const KBD =
  "rounded border border-neutral-300 px-1.5 py-0.5 font-mono text-[11px] dark:border-neutral-700";

export default function FindInFolder() {
  const [term, setTerm] = useState("");
  const hits = countMatching(ITEMS, term);

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <div className="h-80 rounded-lg border border-neutral-200 dark:border-neutral-800">
        <FileTree
          items={ITEMS}
          rootLabel="Project"
          ariaLabel="Project files"
          selectionMode="single"
          showSearch
          searchLabel="Find a file"
          searchEmptyMessage="Nothing here answers that name"
          searchProps={{
            variant: "flat",
            placeholder: "Type a name, then press Enter",
          }}
          onSearchTermChange={setTerm}
        />
      </div>
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        {term ? (
          <>
            <b>{hits}</b> of {countNames(ITEMS)} names answer <b>{term}</b>.{" "}
            <kbd className={KBD}>Enter</kbd> is what committed it — until then the
            field holds whatever is being typed and the folder stays as it was. ✕
            or Escape empties the field and the whole folder returns in one step: a
            box the reader has cleared is not still filtering.
          </>
        ) : (
          <>
            Search waits at the end of the header, on the up button&rsquo;s own
            neutral treatment. Typing is not a search — the term lands on{" "}
            <kbd className={KBD}>Enter</kbd>, which is why the button stays plain
            while a draft sits in the field and fills only once a term is
            committed. <b>assets</b> is closed, so search for <b>mascot</b> and it
            opens itself: a match carries its ancestors onto the screen with it.
          </>
        )}
      </p>
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        Enter <b>db</b> and search for <b>mascot</b> to see the other empty: the
        folder has a file, it just answers nothing, so the rows area says{" "}
        <i>Nothing here answers that name</i> — <code>searchEmptyMessage</code>. A
        folder with no children at all says <code>emptyMessage</code>&rsquo;s words
        whatever the term claims, because an empty folder and a folder the term
        none of are two different facts. The field here wears{" "}
        <code>variant: &quot;flat&quot;</code> through <code>searchProps</code>;
        FileTree ships it bordered, in the tree&rsquo;s tone and one step below the
        rows&rsquo; density, and hands the page everything <code>SearchBar</code>{" "}
        accepts except the one prop that would fork who owns the term.
      </p>
    </div>
  );
}
