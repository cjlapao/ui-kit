import { useState } from "react";
import { FileTree } from "@cjlapao/ui-kit";
import type { TreeItem } from "@cjlapao/ui-kit";

/** The bold header name is a button showing the joined label path of the folder
 *  being browsed. Click it — or press Enter on it — and it swaps for an input
 *  (named by pathLabel): type a chain of labels, Enter visits if it lands on a
 *  browsable node, Escape backs out unchanged, and clicking away reverts too. The
 *  leading root word is optional and case does not matter, so "home/user/Documents",
 *  "/home/user/Documents" and "HOME/User/DOCUMENTS" all agree. A chain that lands on
 *  a file or a missing segment keeps the field open with a red ring and aria-invalid
 *  — navigation only ever happens on a good Enter. */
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

export default function TypingPath() {
  const [visited, setVisited] = useState("no jump yet");

  return (
    <div className="flex h-64 w-full max-w-sm flex-col gap-3">
      <div className="min-h-0 flex-1 rounded-lg border border-neutral-200 dark:border-neutral-800">
        <FileTree
          items={ITEMS}
          defaultCurrentId="documents"
          ariaLabel="Workspace files"
          onCurrentChange={(id) =>
            setVisited(id === null ? "back at the top" : `now browsing ${id}`)
          }
        />
      </div>
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        Click the bold “Documents”, type home/user/Documents — or etc — and
        Enter visits; Escape reverts. {visited}
      </p>
    </div>
  );
}
