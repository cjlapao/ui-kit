import { useState } from "react";
import { FileTree } from "@cjlapao/ui-kit";
import type { TreeItem } from "@cjlapao/ui-kit";

/** The browser is a header over one folder at a time: the bold name says where you
 *  are, ↑ climbs one level, and double-click — or Enter on a focused row — enters a
 *  folder. Entering is a re-root, not a fold: the rows swap to the folder's own
 *  contents and nothing above it is rendered at all. `rootLabel` names the implicit
 *  top, which is no node and so has no label to read; with no `onActivate`, the
 *  activation gesture belongs to the browser — folders enter, files report nothing. */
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

export default function Browsing() {
  const [reported, setReported] = useState("nothing has moved yet");

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="rounded-lg border border-neutral-200 dark:border-neutral-800">
        <FileTree
          items={ITEMS}
          rootLabel="My Files"
          ariaLabel="Workspace files"
          onCurrentChange={(id) =>
            setReported(id === null ? "back at the top" : `now browsing ${id}`)
          }
        />
      </div>
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        onCurrentChange last reported: {reported}
      </p>
    </div>
  );
}
