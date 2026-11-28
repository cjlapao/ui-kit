import { Tree } from "@cjlapao/ui-kit";
import type { TreeItem } from "@cjlapao/ui-kit";

/** The nesting of the list is the whole hierarchy: no prop declares a level, a row count or
 *  a column. A root without children is a plain row with no chevron, and `defaultExpandedIds`
 *  only names branches — the tree reads it once and then keeps the open list itself. */
const ITEMS: TreeItem[] = [
  {
    id: "content",
    label: "Content",
    icon: "Library",
    children: [
      { id: "home", label: "Home.mdx", icon: "File" },
      { id: "pricing", label: "Pricing.mdx", icon: "File" },
    ],
  },
  {
    id: "assets",
    label: "Assets",
    icon: "Image",
    children: [{ id: "logo", label: "logo.svg", icon: "Image" }],
  },
  { id: "readme", label: "README.md", icon: "File" },
];

export default function Shape() {
  return (
    <div className="max-w-sm rounded-lg border border-neutral-200 p-1 dark:border-neutral-800">
      <Tree items={ITEMS} ariaLabel="Site export" defaultExpandedIds={["content"]} />
    </div>
  );
}
