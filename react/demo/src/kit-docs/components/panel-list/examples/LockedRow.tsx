import { useState } from "react";
import { PanelList, type PanelListItem } from "@cjlapao/ui-kit";
import { taskRow } from "../panelListFixture";

/**
 * `draggable: false` is a wall, not a greyed-out row.
 *
 * The deploy queue keeps its head pinned: the first row carries
 * `draggable: false`, and the component treats it as a boundary from both
 * sides — a row dragged from above stops in front of it, a row dragged from
 * below stops behind it, and the keyboard ghost clamps to the same slot. The
 * locked row grows no grip and gets no tab stop of its own, because there is
 * nothing for either to do.
 *
 * Locking travels with the item, not the position: nothing here is pinned to
 * *row one* — it is pinned to *this item*, wherever the reader drags the
 * others around it.
 */
const ROWS: PanelListItem[] = [
  {
    id: "deploy",
    label: "Deploy the API",
    body: taskRow(
      "Deploy the API",
      "Migrations, then a rolling restart",
      "Ready",
      "emerald",
    ),
    draggable: false,
  },
  {
    id: "review",
    label: "Review PR #482",
    body: taskRow("Review PR #482", "Two files, +214 −38", "Waiting", "amber"),
  },
  {
    id: "triage",
    label: "Triage the 5xx spike",
    body: taskRow(
      "Triage the 5xx spike",
      "p95 up 40% since 14:02",
      "Urgent",
      "rose",
    ),
  },
  {
    id: "backup",
    label: "Verify the nightly backup",
    body: taskRow(
      "Verify the nightly backup",
      "Snapshot 2026-06-11, 12.4 GB",
      "Queued",
      "sky",
    ),
  },
];

export default function LockedRow() {
  const [items, setItems] = useState<PanelListItem[]>(ROWS);
  return (
    <div className="w-full max-w-xl">
      <PanelList items={items} onReorder={setItems} />
    </div>
  );
}
