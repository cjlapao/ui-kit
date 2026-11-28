import { useState } from "react";
import { KnowledgeExplorer } from "@cjlapao/ui-kit";
import type { MemoryRecord } from "@cjlapao/ui-kit";

const RECORDS: MemoryRecord[] = [
  { id: "tokens", title: "Design tokens are the only colour source", summary: "A hex outside the token file is a colour nobody can theme away.", kind: "convention", topic: "Theming", status: "active" },
  { id: "contrast", title: "Contrast is measured, not assumed", summary: "A tint that reads on white can fail on its own surface colour.", kind: "lesson", topic: "Theming", status: "active" },
  { id: "motion", title: "Motion answers prefers-reduced-motion", summary: "The canvas skips its easing when the reader asks for none.", kind: "code", topic: "Theming", status: "active" },
];

const WIDTHS = [280, 420, 560, 760];

/**
 * Where the inspector goes is a measurement, and this example lets you set the ruler.
 *
 * The detail column appears only while a memory is selected, then docks beside the view while
 * the measured width reaches `inspectorMinMainWidth + 16 + inspectorWidth` and moves under the
 * view below that. Widen the host past the switch and the grid drops its stacked class; shrink
 * it and the inspector keeps its width while the view gives up its second column.
 *
 * `inspectorWidth` never moves that switch — only the main column's floor does — and
 * `inspectorStackBelow` replaces the comparison outright when you want to decide for the
 * component instead of measuring it.
 */
export default function DockAndStack() {
  const [width, setWidth] = useState(560);

  return (
    <div className="w-full space-y-3">
      <div className="flex flex-wrap gap-1">
        {WIDTHS.map((each) => (
          <button
            key={each}
            type="button"
            aria-pressed={width === each}
            className="rounded-md border px-2 py-1 text-xs aria-pressed:border-blue-500 aria-pressed:text-blue-600 dark:aria-pressed:text-blue-400"
            onClick={() => setWidth(each)}
          >
            {each}px host
          </button>
        ))}
      </div>
      <div className="overflow-hidden" data-host={width} style={{ width }}>
        <KnowledgeExplorer
          memories={RECORDS}
          defaultSelectedId="tokens"
          inspectorWidth={200}
          inspectorMinMainWidth={240}
        />
      </div>
    </div>
  );
}
