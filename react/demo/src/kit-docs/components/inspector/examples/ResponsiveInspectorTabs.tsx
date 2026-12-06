import { useState } from "react";
import { Button, ResponsiveTabs, type ResponsiveTabItem } from "@cjlapao/ui-kit";

/** Resize the strip independently of the browser, as a docked inspector does. */
export default function ResponsiveInspectorTabs() {
  const [width, setWidth] = useState(380);
  const [selected, setSelected] = useState("step");
  const [count, setCount] = useState(1);
  const [long, setLong] = useState(false);
  const [open, setOpen] = useState(true);
  const [scale, setScale] = useState(100);
  const items: ResponsiveTabItem[] = [
    { id: "step", label: "Step" },
    { id: "files", label: "Files" },
    { id: "changes", label: "Changes", badge: count || undefined },
    { id: "documents", label: long ? "Project documents" : "Documents" },
    { id: "tasks", label: "Tasks", attention: true },
    { id: "agents", label: "Agents" },
  ];
  return <div className="space-y-4 text-sm">
    <div className="flex flex-wrap items-center gap-3">
      <label>Width: {width}px <input aria-label="Inspector width" type="range" min="180" max="800" value={width} onChange={event => setWidth(Number(event.target.value))} /></label>
      <label>Text: {scale}% <input aria-label="Text scale" type="range" min="100" max="150" step="10" value={scale} onChange={event => setScale(Number(event.target.value))} /></label>
      <Button size="xs" variant="soft" onClick={() => setCount(value => value === 1 ? 120 : value === 120 ? 0 : 1)}>Change badge ({count})</Button>
      <Button size="xs" variant="soft" onClick={() => setLong(value => !value)}>Toggle long label</Button>
      <Button size="xs" variant="soft" onClick={() => setOpen(value => !value)}>{open ? "Collapse" : "Reopen"}</Button>
    </div>
    <div className="max-w-full rounded-lg border border-neutral-200 p-3 dark:border-neutral-700" style={{ width }}>
      {open ? <div style={{ zoom: scale / 100 }}><ResponsiveTabs items={items} value={selected} onChange={setSelected} tabsProps={{ variant: "underline", size: "sm" }}>
        <p className="py-4">{items.find(item => item.id === selected)?.label} content</p>
      </ResponsiveTabs></div> : <p>Inspector collapsed</p>}
    </div>
  </div>;
}
