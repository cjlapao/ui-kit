import { useMemo, useState } from "react";
import { BacklogTable, DEFAULT_BACKLOG_SCHEMA, type BacklogItem, type BacklogTableProps } from "@cjlapao/ui-kit";
import { Playground, usePlayground } from "../../shared/playground";
import type { PlaygroundCodeContext, PlaygroundConfig, PlaygroundPreviewProps } from "../../shared/playground";
import { initialItems, schema } from "./fixture";
import { backlogItemMenuFields, backlogItemMenuProps } from "./backlogItemMenuPlayground";
import { backlogItemActions, backlogItemActionsFields, backlogItemActionProps } from "./backlogItemActionsPlayground";
import { backlogFilterBarFields, backlogFilterBarGroups, backlogFilterBarProps } from "./backlogFilterBarPlayground";
import { panelCornerOptions, panelLoaderTypeOptions, surfaceVariantOptions, tableDensityOptions, trueColorOptions } from "../../shared/options";

export const backlogPlaygroundConfig: PlaygroundConfig = {
  groups: [{ id: "content", title: "Content", defaultOpen: true }, { id: "surface", title: "Appearance", defaultOpen: true }, { id: "toolbar", title: "Toolbar" }, { id: "hierarchy", title: "Hierarchy and movement", defaultOpen: true }, { id: "itemMenu", title: "Item menu" }, { id: "itemActions", title: "Quick actions" }, { id: "loading", title: "Loading" }, ...backlogFilterBarGroups],
  fields: [
    { id: "showTitle", label: "Show title", group: "content", kind: "toggle", default: true },
    { id: "title", label: "Title", group: "content", kind: "text", default: "Backlog" },
    { id: "showSubtitle", label: "Show subtitle", group: "content", kind: "toggle", default: true },
    { id: "subtitle", label: "Subtitle", group: "content", kind: "text", default: "Platform team" },
    { id: "showItemType", label: "Show item type labels", group: "content", kind: "toggle", default: false },
    { id: "showItemMenu", label: "Show item menus", group: "content", kind: "toggle", default: true },
    { id: "showItemActions", label: "Show quick actions", group: "content", kind: "toggle", default: true },
    { id: "showItemIds", label: "Show item IDs", group: "content", kind: "toggle", default: false },
    { id: "showTypeIcons", label: "Show type icons", group: "content", kind: "toggle", default: true },
    { id: "showItemPopovers", label: "Enable item popovers", group: "content", kind: "toggle", default: true },
    { id: "popoverDelay", label: "Popover delay (ms)", group: "content", kind: "number", default: 1000, min: 0, max: 10000, step: 100, when: state => state.showItemPopovers !== false },
    { id: "popoverPlacement", label: "Popover placement", group: "content", kind: "choice", default: "auto", options: ["auto", "top", "bottom", "left", "right"].map(value => ({ label: value, value })), control: "select", when: state => state.showItemPopovers !== false },
    { id: "variant", label: "Variant", group: "surface", kind: "choice", default: "outlined", options: surfaceVariantOptions, control: "select" },
    { id: "density", label: "Density", group: "surface", kind: "choice", default: "compact", options: tableDensityOptions },
    { id: "tone", label: "Surface tone", group: "surface", kind: "choice", default: "none", options: [{ label: "None", value: "none" }, ...trueColorOptions], control: "select" },
    { id: "color", label: "Control color", group: "surface", kind: "choice", default: "auto", options: [{ label: "Auto", value: "auto" }, ...trueColorOptions], control: "select" },
    { id: "corner", label: "Corner", group: "surface", kind: "choice", default: "auto", options: [{ label: "Default", value: "auto" }, ...panelCornerOptions], control: "select" },
    { id: "fullHeight", label: "Fill available height", group: "surface", kind: "toggle", default: false },
    { id: "striped", label: "Striped rows", group: "surface", kind: "toggle", default: false },
    { id: "bordered", label: "Cell borders", group: "surface", kind: "toggle", default: false },
    { id: "noBorders", label: "No borders", group: "surface", kind: "toggle", default: false },
    { id: "hoverable", label: "Row hover", group: "surface", kind: "toggle", default: true },
    { id: "stickyHeader", label: "Sticky header", group: "surface", kind: "toggle", default: false },
    { id: "resizableColumns", label: "Resizable columns", group: "surface", kind: "toggle", default: false },
    { id: "showSearch", label: "Show search", group: "toolbar", kind: "toggle", default: true },
    { id: "showFilter", label: "Show filter", group: "toolbar", kind: "toggle", default: true },
    { id: "showColumnSelector", label: "Show column selector", group: "toolbar", kind: "toggle", default: true },
    { id: "expanded", label: "Initially expanded", group: "hierarchy", kind: "toggle", default: true, prop: null },
    { id: "editable", label: "Enable drag and drop", group: "hierarchy", kind: "toggle", default: true, prop: null },
    { id: "customSchema", label: "Use custom schema", group: "hierarchy", kind: "toggle", default: true, prop: null },
    { id: "loading", label: "Loading", group: "loading", kind: "toggle", default: false },
    { id: "loaderType", label: "Loader", group: "loading", kind: "choice", default: "skeleton", options: panelLoaderTypeOptions, control: "select", prop: null, when: state => state.loading === true },
    { id: "loaderProgress", label: "Progress (0–100)", group: "loading", kind: "number", default: 40, min: 0, max: 100, prop: null, when: state => state.loading === true && state.loaderType === "progress" },
    { id: "loadingMessage", label: "Loading message", group: "loading", kind: "text", default: "", prop: null, when: state => state.loading === true },
    { id: "skeletonRows", label: "Skeleton rows", group: "loading", kind: "number", default: 6, min: 1, max: 12, prop: null, when: state => state.loading === true && (state.loaderType ?? "skeleton") === "skeleton" },
    ...backlogFilterBarFields,
    ...backlogItemMenuFields,
    ...backlogItemActionsFields,
    { id: "itemsJson", label: "Items", group: "hierarchy", kind: "custom", default: JSON.stringify(initialItems), prop: null, when: () => false, render: () => null },
  ],
};

function Stage({ state, set }: PlaygroundPreviewProps) {
  const [menuSelection, setMenuSelection] = useState("");
  const items = useMemo(() => JSON.parse(String(state.itemsJson)) as BacklogItem[], [state.itemsJson]);
  return <div className={state.fullHeight ? "h-96 w-full min-w-0" : "w-full min-w-0"}>
    <BacklogTable key={`${state.expanded}-${state.fb_search_initialValue ?? ""}`} items={items} schema={state.customSchema ? schema : DEFAULT_BACKLOG_SCHEMA} title={String(state.title)} subtitle={String(state.subtitle)} showTitle={state.showTitle !== false} showSubtitle={state.showSubtitle !== false} showItemIds={state.showItemIds === true} showItemType={state.showItemType === true} showItemMenu={state.showItemMenu === true} itemMenuProps={backlogItemMenuProps(state)} getItemMenu={() => [{ id: "inspect", label: "Inspect item" }]} onItemMenuSelect={(_action, item) => setMenuSelection(`Selected ${item.title}`)} getItemActions={() => backlogItemActions(state)} itemActionProps={backlogItemActionProps(state)} onItemActionSelect={(action, item) => setMenuSelection(`${action.label} ${item.title}`)} showTypeIcons={state.showTypeIcons !== false} showItemPopovers={state.showItemPopovers !== false} popoverDelay={Number(state.popoverDelay ?? 1000)} popoverPlacement={state.popoverPlacement as BacklogTableProps["popoverPlacement"]} variant={state.variant as BacklogTableProps["variant"]} density={state.density as BacklogTableProps["density"]} tone={state.tone === "none" ? undefined : state.tone as BacklogTableProps["tone"]} color={state.color === "auto" ? undefined : state.color as BacklogTableProps["color"]} corner={state.corner === "auto" ? undefined : state.corner as BacklogTableProps["corner"]} fullHeight={state.fullHeight === true} loading={state.loading === true} loaderType={(state.loaderType ?? "skeleton") as BacklogTableProps["loaderType"]} loaderProgress={state.loaderType === "progress" ? Number(state.loaderProgress ?? 40) : undefined} loadingMessage={state.loading === true && String(state.loadingMessage ?? "").trim() ? String(state.loadingMessage) : undefined} skeletonRows={Number(state.skeletonRows ?? 6)} striped={state.striped === true} bordered={state.bordered === true} noBorders={state.noBorders === true} hoverable={state.hoverable !== false} stickyHeader={state.stickyHeader === true} resizableColumns={state.resizableColumns === true} showSearch={state.showSearch !== false} showFilter={state.showFilter !== false} showColumnSelector={state.showColumnSelector !== false} filterBarProps={backlogFilterBarProps(state)} defaultExpandedIds={state.expanded ? ["101", "128"] : []} onItemsChange={state.editable ? next => set("itemsJson", JSON.stringify(next)) : undefined} />
    {(state.showItemMenu === true || state.showItemActions !== false) && menuSelection && <p role="status" className="mt-2 text-sm text-neutral-500">{menuSelection}</p>}
  </div>;
}

export function backlogCode({ state, h }: PlaygroundCodeContext): string {
  const attributes = ["items={items}", `title=${h.lit(state.title)}`, `subtitle=${h.lit(state.subtitle)}`];
  for (const key of ["showTitle", "showSubtitle", "showSearch", "showFilter", "showColumnSelector", "hoverable", "showTypeIcons", "showItemPopovers"]) if (state[key] === false) attributes.push(`${key}={false}`);
  for (const key of ["striped", "bordered", "noBorders", "stickyHeader", "resizableColumns", "showItemIds", "showItemType", "showItemMenu", "fullHeight"]) if (state[key] === true) attributes.push(key);
  for (const [key, defaultValue] of [["variant", "outlined"], ["density", "compact"], ["tone", "none"], ["color", "auto"], ["corner", "auto"]]) if (state[key] !== undefined && state[key] !== defaultValue) attributes.push(`${key}=${h.lit(state[key])}`);
  if (state.loading === true) {
    attributes.push("loading");
    const loader = state.loaderType ?? "skeleton";
    if (loader !== "skeleton") attributes.push(`loaderType=${h.lit(loader)}`);
    if (loader === "progress") attributes.push(`loaderProgress={${Number(state.loaderProgress ?? 40)}}`);
    if (String(state.loadingMessage ?? "").trim()) attributes.push(`loadingMessage=${h.lit(state.loadingMessage)}`);
    if (Number(state.skeletonRows ?? 6) !== 6) attributes.push(`skeletonRows={${Number(state.skeletonRows ?? 6)}}`);
  }
  if (state.showItemPopovers !== false) {
    if (state.popoverPlacement !== undefined && state.popoverPlacement !== "auto") attributes.push(`popoverPlacement=${h.lit(state.popoverPlacement)}`);
    if (state.popoverDelay !== undefined && state.popoverDelay !== 1000) attributes.push(`popoverDelay={${Number(state.popoverDelay)}}`);
  }
  const filterBarProps = backlogFilterBarProps(state);
  if (Object.keys(filterBarProps).length) attributes.push(`filterBarProps={${h.lit(filterBarProps)}}`);
  if (state.showItemMenu === true) {
    const menuProps = backlogItemMenuProps(state);
    if (Object.keys(menuProps).length) attributes.push(`itemMenuProps={${h.lit(menuProps)}}`);
    attributes.push('getItemMenu={() => [{ id: "inspect", label: "Inspect item" }]}');
    attributes.push('onItemMenuSelect={(action, item) => console.log(action.id, item.id)}');
  }
  if (state.showItemActions !== false) {
    const actionProps = backlogItemActionProps(state);
    if (Object.keys(actionProps).length) attributes.push(`itemActionProps={${h.lit(actionProps)}}`);
    attributes.push(`getItemActions={() => ${h.lit(backlogItemActions(state))}}`);
    attributes.push('onItemActionSelect={(action, item) => console.log(action.id, item.id)}');
  }
  if (state.customSchema) attributes.push("schema={schema}");
  if (state.expanded) attributes.push('defaultExpandedIds={["101", "128"]}');
  if (state.editable) attributes.push("onItemsChange={setItems}");
  const table = h.element("BacklogTable", attributes);
  const preview = state.fullHeight ? `<div className="h-96">\n${h.indent(table, 2)}\n</div>` : table;
  const body = `export default function Demo() {\n  const [items, setItems] = useState(initialItems);\n  return (\n${h.indent(preview, 4)}\n  );\n}`;
  const snippet = h.snippet({ imports: ["BacklogTable"], decls: [h.const("initialItems", { value: JSON.parse(String(state.itemsJson)) }), ...(state.customSchema ? [h.const("schema", { value: schema })] : [])], body });
  return `import { useState } from "react";\n${snippet}`;
}

export function BacklogTablePlayground() {
  const playground = usePlayground(backlogPlaygroundConfig);
  return <Playground playground={playground} preview={Stage} code={backlogCode} filename="BacklogTable.tsx" previewClassName="w-full" hint="Drag a handle onto a row to nest it, or between rows to reorder. The clone follows your pointer and a dashed space marks a valid drop. Pause over a collapsed parent to expand it. On the handle, press Space, use the arrow keys to choose a valid position, and press Space again to drop. Escape cancels. The custom schema disallows tasks inside user stories; the default allows them." />;
}
