import { useState } from "react";
import { PanelList, type PanelListItem } from "@cjlapao/ui-kit";
import { TASK_COUNT, taskItems } from "../panelListFixture";

/**
 * A cap turns the list into a viewport, and the viewport is what makes a long
 * list draggable.
 *
 * Without `maxHeight` the list is its own natural height: everything fits,
 * nothing scrolls, and a drag never needs the viewport to move. Capped at
 * 232px here, eight rows no longer fit — and while a row is in the air, a
 * pointer within 48px of the top or bottom edge scrolls the list itself, up
 * to 18px per frame. The edge mask fades rows at both ends so the cap reads
 * as a viewport rather than a cut, and `scrollbarVariant="always"` keeps the
 * bar visible while you drag so the scroll position is legible.
 *
 * Auto-scroll also chases the keyboard ghost: arrow a row toward an edge and
 * the viewport follows it, announcing "Edge of the list" when there is
 * nowhere further to go.
 */
const ROWS: PanelListItem[] = taskItems(TASK_COUNT, false);

export default function EdgeAutoScroll() {
  const [items, setItems] = useState<PanelListItem[]>(ROWS);
  return (
    <div className="w-full max-w-xl">
      <PanelList
        items={items}
        onReorder={setItems}
        maxHeight={232}
        scrollbarVariant="always"
        tone="violet"
      />
    </div>
  );
}
