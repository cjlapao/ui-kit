import type {
  PlaygroundConfig,
  PlaygroundOption,
  PlaygroundValue,
} from "../../shared/playground/schema";
import {
  panelPaddingOptions,
  surfaceVariantOptions,
  trueColorOptions,
} from "../../shared/options";

/**
 * Inspector's controls.
 *
 * The whole component is one decision with three knobs around it: a host-owned
 * `open`, a body the host brings, and a dock whose chrome is configured
 * prop-by-prop. Two rules shape what prints:
 *
 *   1. **`open` always prints.** It is the one required, controlled prop — a
 *      snippet that omits it would not compile, so it bypasses the
 *      omit-the-default rule entirely.
 *   2. **`auto` is the absent prop.** `inspectorVariant`/`inspectorTone` and
 *      the body surface props have no component-level default: leaving them
 *      out hands the answer to Panel. `auto` emits nothing; any other value
 *      emits the literal.
 *
 * Callbacks are verbatim source the reader has to wire themselves:
 * `onInspectorCenter` and `onInspectorWidthChange` print as named handlers
 * declared next to the snippet, never as no-op lies.
 */

const options = (list: readonly { label: string; value: string }[]): PlaygroundOption[] =>
  list as PlaygroundOption[];

const withAuto = (list: readonly { label: string; value: string }[]) =>
  options([{ label: "Auto", value: "auto" }, ...list]);

/** `auto` = don't send the prop at all. */
const autoEmit =
  (name: string) =>
  (value: PlaygroundValue): string | null =>
    value === "auto" ? null : `${name}=${JSON.stringify(value)}`;

export const inspectorConfig: PlaygroundConfig = {
  groups: [
    { id: "layout", title: "Split", defaultOpen: true },
    { id: "body", title: "Body", defaultOpen: true },
    { id: "inspector", title: "Inspector", defaultOpen: true },
    { id: "resize", title: "Resize" },
  ],
  fields: [
    // ── Split ────────────────────────────────────────────────────────────────
    {
      id: "open",
      label: "Open",
      group: "layout",
      kind: "toggle",
      default: true,
      prop: "open",
      alwaysEmit: true,
      emit: (value) => `open=${String(value)}`,
    },
    {
      id: "fullHeight",
      label: "Full height",
      group: "layout",
      kind: "toggle",
      default: false,
      docDefault: false,
    },
    {
      id: "fullWidth",
      label: "Full width",
      group: "layout",
      kind: "toggle",
      default: true,
      docDefault: true,
    },
    {
      id: "stackBelow",
      label: "Stack below (px)",
      group: "layout",
      kind: "number",
      default: 480,
      min: 0,
      max: 1600,
      step: 20,
    },
    // ── Body ─────────────────────────────────────────────────────────────────
    {
      id: "bodyVariant",
      label: "Body variant",
      group: "body",
      kind: "choice",
      control: "select",
      default: "none",
      docDefault: "none",
      options: options(surfaceVariantOptions),
    },
    {
      id: "bodyTone",
      label: "Body tone",
      group: "body",
      kind: "choice",
      control: "select",
      default: "auto",
      options: withAuto([{ label: "None", value: "none" }, ...trueColorOptions]),
      emit: autoEmit("bodyTone"),
    },
    {
      id: "bodyPadding",
      label: "Body padding",
      group: "body",
      kind: "choice",
      default: "sm",
      docDefault: "sm",
      options: options(panelPaddingOptions),
    },
    // ── Inspector ────────────────────────────────────────────────────────────
    {
      id: "inspectorTitle",
      label: "Title",
      group: "inspector",
      kind: "text",
      default: "Order 1042",
      emit: (value) =>
        String(value).trim() === "" ? null : `inspectorTitle=${JSON.stringify(String(value))}`,
    },
    {
      id: "showHeaderExtra",
      label: "Header extra action",
      group: "inspector",
      kind: "toggle",
      default: true,
      prop: null,
      emit: (value) =>
        value === true
          ? `inspectorHeaderExtra={<IconButton icon="Copy" size="sm" variant="ghost" aria-label="Copy tracking number" onClick={() => {}} />}`
          : null,
    },
    {
      id: "showCenter",
      label: "Center button",
      group: "inspector",
      kind: "toggle",
      default: false,
      prop: null,
      emit: (value) => (value === true ? "onInspectorCenter={handleCenter}" : null),
    },
    {
      id: "showActions",
      label: "Pinned footer",
      group: "inspector",
      kind: "toggle",
      default: true,
      prop: null,
      emit: (value) =>
        value === true
          ? `inspectorActions={<Button size="sm" fullWidth variant="soft" onClick={() => {}}>Archive order</Button>}`
          : null,
    },
    {
      id: "longDetails",
      label: "Long dock content",
      group: "inspector",
      kind: "toggle",
      default: false,
      prop: null,
    },
    {
      id: "inspectorPadding",
      label: "Dock padding",
      group: "inspector",
      kind: "choice",
      default: "sm",
      docDefault: "sm",
      options: options(panelPaddingOptions),
    },
    {
      id: "inspectorVariant",
      label: "Dock variant",
      group: "inspector",
      kind: "choice",
      control: "select",
      default: "auto",
      options: withAuto(surfaceVariantOptions),
      emit: autoEmit("inspectorVariant"),
    },
    {
      id: "inspectorTone",
      label: "Dock tone",
      group: "inspector",
      kind: "choice",
      control: "select",
      default: "auto",
      options: withAuto([{ label: "None", value: "none" }, ...trueColorOptions]),
      emit: autoEmit("inspectorTone"),
    },
    // ── Resize ───────────────────────────────────────────────────────────────
    {
      id: "inspectorResizable",
      label: "Resizable",
      group: "resize",
      kind: "toggle",
      default: true,
      docDefault: false,
    },
    {
      id: "inspectorWidth",
      label: "Width (px)",
      group: "resize",
      kind: "number",
      default: 280,
      min: 180,
      max: 900,
      step: 10,
      when: (state) => state.inspectorResizable === true,
    },
    {
      id: "inspectorMinWidth",
      label: "Min width (px)",
      group: "resize",
      kind: "number",
      default: 180,
      min: 120,
      max: 900,
      step: 10,
      when: (state) => state.inspectorResizable === true,
    },
    {
      id: "inspectorMaxWidth",
      label: "Max width (px)",
      group: "resize",
      kind: "number",
      default: 900,
      min: 180,
      max: 1200,
      step: 10,
      when: (state) => state.inspectorResizable === true,
    },
    {
      id: "reportWidth",
      label: "Report width changes",
      group: "resize",
      kind: "toggle",
      default: false,
      prop: null,
      when: (state) => state.inspectorResizable === true,
      emit: (value) => (value === true ? "onInspectorWidthChange={handleWidthChange}" : null),
    },
    {
      id: "disabled",
      label: "Disabled",
      group: "resize",
      kind: "toggle",
      default: false,
      docDefault: false,
    },
  ],
  data: [
    {
      id: "bodyTable",
      label: "The host's own list — the component only frames it",
      note: "Rows are demo data from inspectorFixture; clicking one selects it and opens the dock.",
      prop: null,
      emit: "source",
      value: () => null,
      source: () =>
        `<table className="w-full text-left text-sm">
  <tbody>
    {ORDERS.map((order) => (
      <tr key={order.id} onClick={() => setSelected(order)} className="cursor-pointer border-b border-neutral-100 last:border-0 dark:border-neutral-800">
        <td className="py-2 pr-3 font-medium">#{order.id}</td>
        <td className="py-2 pr-3">{order.customer}</td>
        <td className="py-2 pr-3">{order.status}</td>
        <td className="py-2 text-right">{order.total}</td>
      </tr>
    ))}
  </tbody>
</table>`,
    },
    {
      id: "dockDetails",
      label: "The dock's scroll body, supplied by the host",
      note: "Rendered only while an order is selected; the short variant on screen, the long one with the toggle.",
      prop: null,
      emit: "source",
      value: () => null,
      source: (state) =>
        state.longDetails === true
          ? `selected && (
  <div className="space-y-2 px-4 py-3 text-sm">
    <p className="text-base font-semibold">{selected.customer}</p>
    {selected.items.map((item) => (
      <p key={item.name} className="flex justify-between gap-3 text-xs">
        <span>{item.qty} × {item.name}</span>
        <span className="text-neutral-500">{item.price}</span>
      </p>
    ))}
    <p className="text-xs text-neutral-500">The dock scrolls; the header and footer stay pinned.</p>
  </div>
)`
          : `selected && (
  <div className="px-4 py-3 text-sm">
    <p className="text-base font-semibold">{selected.customer}</p>
    <p className="mt-2 text-xs text-neutral-500">{selected.status} · {selected.total}</p>
  </div>
)`,
    },
  ],
};
