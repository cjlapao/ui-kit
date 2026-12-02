import { useState } from "react";
import { Button, IconButton, Inspector } from "@cjlapao/ui-kit";

/** The header cluster (extra actions, center, close), the padded variants
 * and the pinned footer — the dock's chrome, driven by the host. */
export default function DockChrome() {
  const [open, setOpen] = useState(true);
  const [centered, setCentered] = useState(0);
  return (
    <div className="w-full max-w-3xl">
      <Inspector
        open={open}
        onClose={() => setOpen(false)}
        bodyAriaLabel="Shipment"
        inspectorTitle="Shipment FY-8841"
        inspectorHeaderExtra={
          <IconButton
            icon="Copy"
            size="sm"
            variant="ghost"
            aria-label="Copy tracking number"
            tooltip="Copy tracking number"
            onClick={() => {}}
          />
        }
        onInspectorCenter={() => setCentered((n) => n + 1)}
        inspectorCenterLabel="Center the map on this stop"
        inspectorPadding="md"
        inspectorButtonVariant="soft"
        inspectorButtonTone="blue"
        inspectorActions={
          <Button size="sm" fullWidth variant="soft" onClick={() => {}}>
            Open tracking page
          </Button>
        }
        inspectorContent={
          <div className="space-y-2 px-4 py-3 text-sm">
            <p>
              The header keeps the <code>md</code> inset while the body runs
              edge-to-edge; the footer below the scroll is pinned.
            </p>
            <p className="text-neutral-500">
              Center pressed {centered} × — the component just calls back, the
              host decides what “center” means.
            </p>
          </div>
        }
      >
        <div className="space-y-3 text-sm">
          <p>Two packages on the morning van, first stop 08:10.</p>
          <Button size="sm" variant="soft" onClick={() => setOpen(true)}>
            Open inspector
          </Button>
        </div>
      </Inspector>
    </div>
  );
}
