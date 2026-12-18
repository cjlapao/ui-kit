import { useState } from "react";
import { Input, Tree } from "@cjlapao/ui-kit";
import type { TreeItem } from "@cjlapao/ui-kit";

/** The filter is a case-insensitive substring of the label, and nothing else: neither the
 *  icon name nor the id is searched. A branch survives because something below it matches,
 *  and a kept row is open exactly when the filter kept a row under it — type a branch's own
 *  name and it comes back as a plain row, no chevron, nothing beneath it. Clear the box and
 *  the rows the reader had opened come back, because the filter never wrote to the open list. */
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
    children: [{ id: "logo", label: "logo.svg" }],
  },
  { id: "readme", label: "README.md" },
];

export default function Filtering() {
  const [query, setQuery] = useState("md");

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <Input
        size="sm"
        leadingIcon="Search"
        placeholder="Search labels…"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="rounded-lg border border-neutral-200 p-1 dark:border-neutral-800">
        <Tree
          items={ITEMS}
          filter={query}
          ariaLabel="Site export"
          emptyMessage="No label holds that fragment"
        />
      </div>
      <p className="text-xs text-neutral-500">
        {query.trim()
          ? `rows kept for “${query}” — try “assets”, a branch that matches only itself`
          : "no filter — the whole tree, as folded"}
      </p>
    </div>
  );
}
