import { useState } from "react";
import { PanelList, type PanelListItem } from "@cjlapao/ui-kit";
import { TASK_COUNT, taskItems } from "../panelListFixture";

/**
 * `sortable={false}` is not a disabled list — it is a different component.
 *
 * The grips are not hidden but never rendered, and the grip is where the
 * pointer drag, the keyboard control and the focus stops all live. What is
 * left is a stack of `Panel`s with your bodies in them, on the same surface
 * language — the read-only view of the same queue, wearing the same clothes
 * as the editable one above it.
 *
 * The list is still fully controlled — `onReorder` is required by the type,
 * so the read-only view passes the handler it knows will never be called:
 * with the gesture gone, there is nothing left that could ask for a new
 * order.
 */
const QUEUE: PanelListItem[] = taskItems(TASK_COUNT - 2, false);

export default function ReadOnlyList() {
  const [items] = useState<PanelListItem[]>(QUEUE);
  return (
    <div className="w-full max-w-xl">
      <PanelList items={items} onReorder={() => {}} sortable={false} gap="sm" />
    </div>
  );
}
