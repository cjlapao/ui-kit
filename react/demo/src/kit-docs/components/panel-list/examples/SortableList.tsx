import { useState } from "react";
import { PanelList, type PanelListItem } from "@cjlapao/ui-kit";
import { taskRow } from "../panelListFixture";

/**
 * The smallest list that reorders: `items` and `onReorder`, and nothing else.
 *
 * `PanelList` is fully controlled — it never mutates the array it is handed
 * and only reports a new order through `onReorder`, so the `useState` here is
 * the order. A list without the callback renders like this one and reports
 * nothing: rows that cannot move.
 *
 * Nothing is styled and the rows still pop off the floor: the list resolves
 * to the flat `none` it is (:129-135,:696) while untouched items resolve to
 * their own `tonal`/`neutral` defaults (:763-764) — a paintable surface, so
 * the raised-surface wash they are given by default has a fill to sit on.
 *
 * Every draggable row grows a grip inside it, at the body's leading edge.
 * A press that begins on the grip arms the whole row for dragging — the
 * row itself is the draggable surface, so the floating drag image is a full
 * clone of the item, exactly like SmartGridLayout's tiles. The original row
 * leaves the flow and a dashed ghost takes its place at the live insertion
 * point, wearing the dragged row's resolved tone — `neutral` here, the
 * ladder's terminal, matching the rows it sits among (:659-660,:764).
 * `Enter` on a focused grip lifts the row for the keyboard.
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
    id: "changelog",
    label: "Write the changelog",
    body: taskRow(
      "Write the changelog",
      "v0.2.9 → v0.3.0 highlights",
      "Draft",
      "slate",
    ),
  },
];

export default function SortableList() {
  const [items, setItems] = useState<PanelListItem[]>(ROWS);
  return (
    <div className="w-full max-w-xl">
      <PanelList items={items} onReorder={setItems} />
    </div>
  );
}
