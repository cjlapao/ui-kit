import { useState } from "react";
import { Tabs } from "@cjlapao/ui-kit";
import type { TabItem } from "@cjlapao/ui-kit";

const ITEMS: TabItem[] = [
  {
    id: "overview",
    label: "Overview",
    panel: <p className="text-sm text-neutral-600 dark:text-neutral-300">Uptime, saturation and the last deploy.</p>,
  },
  { id: "network", label: "Network", disabled: true },
  { id: "storage", label: "Storage" },
  { id: "logs", label: "Logs" },
];

/**
 * The keyboard contract, on screen. Focus the bar and press `→`: the selection
 * moves with the arrow — automatic activation, not a focus-movement-only
 * pattern — and `onChange` fires, which is what the live line below counts.
 *
 * `Network` is `disabled`, so the arrows step over it and a click does nothing.
 * `allowReselect` is on, so wrapping onto the tab you are already on reports
 * again; without it the wrap is silent and the counter stays put.
 */
export default function Keyboard() {
  const [active, setActive] = useState("overview");
  const [reports, setReports] = useState(0);

  return (
    <div className="flex h-64 w-full flex-col">
      <Tabs
        items={ITEMS}
        value={active}
        onChange={(id) => {
          setActive(id);
          setReports((n) => n + 1);
        }}
        variant="minimal"
        allowReselect
      />
      <p
        aria-live="polite"
        className="mt-3 text-xs text-neutral-500 dark:text-neutral-400"
      >
        {reports} report{reports === 1 ? "" : "s"} — “{active}” is selected. Try{" "}
        <kbd className="rounded border border-neutral-300 px-1 font-mono text-[10px] dark:border-neutral-600">
          End
        </kbd>{" "}
        to jump last, then{" "}
        <kbd className="rounded border border-neutral-300 px-1 font-mono text-[10px] dark:border-neutral-600">
          →
        </kbd>{" "}
        to wrap around the disabled tab.
      </p>
    </div>
  );
}
