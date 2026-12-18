import { Tree } from "@cjlapao/ui-kit";
import type { TreeItem } from "@cjlapao/ui-kit";

/** Two things the page owes and the component cannot supply. The container is a
 *  `role="tree"`, which a screen reader announces by name — `ariaLabel` is that name, and in
 *  dev its absence earns a console warning. And an empty tree has no word of its own: with no
 *  `emptyMessage` the region is rendered with nothing inside it, which reads as a broken
 *  component rather than an empty one. */
const ITEMS: TreeItem[] = [
  {
    id: "content",
    label: "Content",
    children: [{ id: "home", label: "Home.mdx" }],
  },
];

const Caption = ({ children }: { children: string }) => (
  <p className="text-xs text-neutral-500 dark:text-neutral-400">{children}</p>
);

export default function Naming() {
  return (
    <div className="flex flex-wrap items-start gap-6">
      <div className="flex w-56 flex-col gap-2">
        <Caption>Named, and told what to say when empty</Caption>
        <div className="rounded-lg border border-neutral-200 p-1 dark:border-neutral-800">
          <Tree items={ITEMS} ariaLabel="Site export" emptyMessage="Nothing exported yet" />
        </div>
      </div>
      <div className="flex w-56 flex-col gap-2">
        <Caption>Empty, with no message handed over</Caption>
        <div className="min-h-16 rounded-lg border border-dashed border-neutral-300 p-1 dark:border-neutral-700">
          <Tree items={[]} ariaLabel="Site export" />
        </div>
      </div>
    </div>
  );
}
