import { useState } from "react";
import { Inspector, ScrollArea } from "@cjlapao/ui-kit";

/** Full height inside a fixed-height stage, a resizable dock that reports
 * its width, and the stacking fallback once the stage gets narrow. */
export default function ResizableStacking() {
  const [width, setWidth] = useState(260);
  const [open, setOpen] = useState(true);
  return (
    <div className="flex w-full max-w-3xl flex-col gap-2">
      <div className="h-80 w-full">
        <Inspector
          open={open}
          onClose={() => setOpen(false)}
          bodyAriaLabel="Build log"
          inspectorTitle="Build #2291"
          fullHeight
          inspectorResizable
          inspectorWidth={260}
          inspectorMinWidth={220}
          inspectorMaxWidth={420}
          onInspectorWidthChange={setWidth}
          stackBelow={520}
          inspectorContent={
            <div className="space-y-2 px-4 py-3 text-sm">
              <p>
                Drag the handle (or focus it and use the arrow keys): the dock
                clamps between 220 and 420 px and reports each change.
              </p>
              <p className="tabular-nums text-neutral-500">
                width: {width} px
              </p>
            </div>
          }
        >
          <ScrollArea className="h-full" aria-label="Build log lines">
            <ul className="space-y-1 font-mono text-xs">
              {Array.from({ length: 40 }, (_, i) => (
                <li key={i} className="text-neutral-500">
                  <span className="text-neutral-400">
                    {String(i).padStart(2, "0")}
                  </span>{" "}
                  step {i}: ok
                </li>
              ))}
            </ul>
          </ScrollArea>
        </Inspector>
      </div>
      <p className="text-xs text-neutral-500">
        Narrow this example below 520 px (shrink the window) and the dock
        stacks under the body; the handle only renders side-by-side.
      </p>
    </div>
  );
}
