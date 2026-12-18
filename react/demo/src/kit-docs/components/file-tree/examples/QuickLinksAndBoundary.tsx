import { FileTree } from "@cjlapao/ui-kit";
import type { FileTreeQuickLink, TreeItem } from "@cjlapao/ui-kit";

/** topId is the ceiling of the whole component: this browser may never show above
 *  `user`, so `/` and `home` are never rendered and ↑ starts disabled there. The
 *  start is deliberately set above the ceiling — `defaultCurrentId` "home" is
 *  clamped down to the boundary and a dev warning says so once. Quick links name
 *  nodes by id, and the chip whose id the data does not have renders disabled
 *  rather than broken; the one that names the folder already open re-roots nowhere
 *  and reports nothing. */
const ITEMS: TreeItem[] = [
  {
    id: "root",
    label: "/",
    icon: "Server",
    children: [
      {
        id: "home",
        label: "home",
        icon: "Home",
        children: [
          {
            id: "user",
            label: "user",
            icon: "User",
            children: [
              {
                id: "documents",
                label: "Documents",
                icon: "Folder",
                children: [
                  { id: "readme", label: "README.md", icon: "File" },
                  { id: "notes", label: "notes.txt", icon: "File" },
                ],
              },
              {
                id: "pictures",
                label: "Pictures",
                icon: "Image",
                children: [{ id: "logo", label: "logo.png", icon: "Image" }],
              },
            ],
          },
        ],
      },
      {
        id: "etc",
        label: "etc",
        icon: "Settings",
        children: [{ id: "config", label: "config", icon: "File" }],
      },
    ],
  },
];

const QUICK_LINKS: FileTreeQuickLink[] = [
  { id: "user", label: "Home", icon: "Home" },
  { id: "documents", label: "Documents", icon: "Folder" },
  { id: "downloads", label: "Downloads", icon: "Download" },
];

export default function QuickLinksAndBoundary() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="rounded-lg border border-neutral-200 dark:border-neutral-800">
        <FileTree
          items={ITEMS}
          topId="user"
          defaultCurrentId="home"
          quickLinks={QUICK_LINKS}
          ariaLabel="Workspace files"
          selectionMode="single"
        />
      </div>
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        The header opens at “user”: the start above the ceiling was clamped down.
        Home names the folder already open, so clicking it does nothing; Downloads
        names an id the data does not have, so its chip is disabled.
      </p>
    </div>
  );
}
