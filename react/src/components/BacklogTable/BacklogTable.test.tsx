import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { BacklogTable, canMoveBacklogItem, moveBacklogItem, DEFAULT_HIDDEN_COLUMNS, type BacklogItem, type BacklogItemAction, type BacklogSchema } from ".";
import { IconProvider } from "../../contexts/IconContext";
const schema: BacklogSchema = { root: ["epic"], types: {
  epic: { label: "Epic", children: ["feature", "story"] }, feature: { label: "Feature", children: ["task"] },
  story: { label: "Story", children: ["task"] }, task: { label: "Task", children: [] },
} };
const items: BacklogItem[] = [
  { id: "e", type: "epic", title: "Epic", children: [
    { id: "f", type: "feature", title: "Feature", children: [{ id: "t", type: "task", title: "Task" }] },
    { id: "s", type: "story", title: "Story" },
  ] }, { id: "e2", type: "epic", title: "Other epic" },
];
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });
describe("backlog hierarchy", () => {
  it("renders configured type icons and per-item popovers without changing plain items", () => {
    const richSchema: BacklogSchema = { ...schema, types: { ...schema.types, epic: { ...schema.types.epic, icon: "Rocket" } } };
    const richItems: BacklogItem[] = [{ ...items[0], popover: "Epic details" }, items[1]];
    const renderIcon = vi.fn((name: unknown) => <span data-testid={`icon-${String(name)}`} />);
    render(<IconProvider renderIcon={renderIcon}><BacklogTable items={richItems} schema={richSchema} /></IconProvider>);
    expect(screen.getAllByTestId("icon-Rocket")).toHaveLength(2);
    expect(renderIcon).toHaveBeenCalledWith("Rocket", "xs", "h-3 w-3");
    const badge = screen.getAllByTestId("icon-Rocket")[0].closest("[data-backlog-type-icon]");
    expect(badge?.className).toContain("place-items-center");
    expect(badge?.className).not.toContain("badge-count");
    const trigger = screen.getByRole("button", { name: "Epic" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("button", { name: "Other epic" })).toBeNull();
  });
  it("opens a custom item preview after the configured hover delay; clicks remain separate", () => {
    vi.useFakeTimers();
    const richItems: BacklogItem[] = [{ ...items[0], popover: "Original" }];
    const richSchema: BacklogSchema = { ...schema, types: { ...schema.types, epic: { ...schema.types.epic, icon: "Rocket" } } };
    const clicked = vi.fn();
    const { rerender } = render(<BacklogTable items={richItems} schema={richSchema} renderItemPopover={item => `Details ${item.id}`} onItemClick={clicked} />);
    const trigger = screen.getByRole("button", { name: "Epic" });
    fireEvent.click(trigger);
    expect(clicked).toHaveBeenCalledWith(richItems[0]);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    fireEvent.mouseEnter(trigger);
    act(() => vi.advanceTimersByTime(999));
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    act(() => vi.advanceTimersByTime(1));
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("Details e")).toBeTruthy();
    rerender(<BacklogTable items={richItems} schema={richSchema} showTypeIcons={false} showItemPopovers={false} />);
    expect(screen.queryByRole("button", { name: "Epic" })).toBeNull();
    expect(screen.queryByText("Details e")).toBeNull();
    vi.useRealTimers();
  });
  it("activates an item from any row cell without activating its controls twice", () => {
    const clicked = vi.fn();
    const data = [{ ...items[0], state: "Active", assignee: { name: "Alex" }, iteration: "Sprint 1" }];
    const { container } = render(<BacklogTable items={data} schema={schema} onItemClick={clicked} onItemsChange={vi.fn()} />);
    const row = container.querySelector('[data-backlog-row="e"]')!.closest("tr")!;
    // The cell count follows the columns on show, not a hard-coded table shape.
    const cells = Array.from(row.querySelectorAll("td"));
    expect(cells).toHaveLength(screen.getAllByRole("columnheader").length);
    for (const cell of cells) fireEvent.click(cell);
    expect(clicked).toHaveBeenCalledTimes(cells.length);
    expect(clicked).toHaveBeenLastCalledWith(data[0]);
    fireEvent.click(screen.getByRole("button", { name: "Expand Epic" }));
    fireEvent.click(screen.getByRole("button", { name: "Move Epic" }));
    expect(clicked).toHaveBeenCalledTimes(cells.length);
    fireEvent.click(screen.getByRole("button", { name: "Epic" }));
    expect(clicked).toHaveBeenCalledTimes(cells.length + 1);
  });
  it("hides type labels and IDs by default, and enables each independently", () => {
    const { rerender } = render(<BacklogTable items={items} schema={schema} />);
    expect(screen.queryByText("Epic", { selector: "span.text-xs" })).toBeNull();
    expect(screen.queryByText("e", { selector: "span.text-xs" })).toBeNull();
    rerender(<BacklogTable items={items} schema={schema} showItemIds />);
    expect(screen.getByText("e", { selector: "span.text-xs" })).toBeTruthy();
    rerender(<BacklogTable items={items} schema={schema} showItemType />);
    expect(screen.getAllByText("Epic", { selector: "span.text-xs" })).toHaveLength(2);
    rerender(<BacklogTable items={items} schema={schema} showItemType showItemIds />);
    expect(screen.getByText("Epic e")).toBeTruthy();
    expect(screen.getByText("Epic e2")).toBeTruthy();
  });
  it("opens a row's item menu and reports the action without activating the row", () => {
    const clicked = vi.fn();
    const selected = vi.fn();
    const { rerender } = render(<BacklogTable items={items} schema={schema} onItemClick={clicked} />);
    expect(screen.queryByRole("button", { name: "More options for Epic" })).toBeNull();
    rerender(<BacklogTable items={items} schema={schema} onItemClick={clicked} showItemMenu getItemMenu={item => [{ id: "inspect", label: `Inspect ${item.title}` }]} onItemMenuSelect={selected} />);
    const trigger = screen.getByRole("button", { name: "More options for Epic" });
    const menu = trigger.closest("[data-backlog-item-menu]")!;
    expect(menu.className).toContain("group-hover/backlog-row:opacity-100");
    expect(menu.className).toContain("group-focus-within/backlog-row:opacity-100");
    fireEvent.click(trigger);
    expect(clicked).not.toHaveBeenCalled();
    expect(menu.className).toContain("opacity-100");
    const entry = screen.getByRole("menuitem", { name: "Inspect Epic" });
    expect(entry.className).toContain("text-xs");
    expect(entry.className).toContain("p-1");
    expect(entry.closest("[data-menu-padding]")?.className).toContain("p-1");
    fireEvent.click(entry);
    expect(selected).toHaveBeenCalledWith(expect.objectContaining({ id: "inspect" }), items[0]);
    expect(clicked).not.toHaveBeenCalled();
  });
  it("applies item menu overrides and composes menu callbacks", () => {
    const onSelect = vi.fn(), onOpenChange = vi.fn(), onItemMenuSelect = vi.fn();
    render(<BacklogTable items={items} schema={schema} showItemMenu getItemMenu={() => [{ id: "inspect", label: "Inspect" }]} itemMenuProps={{ size: "lg", padding: "lg", itemPadding: "md", onSelect, onOpenChange }} onItemMenuSelect={onItemMenuSelect} />);
    fireEvent.click(screen.getByRole("button", { name: "More options for Epic" }));
    const entry = screen.getByRole("menuitem", { name: "Inspect" });
    expect(entry.className).toContain("text-base");
    expect(entry.className).toContain("p-3");
    expect(entry.closest("[data-menu-padding]")?.className).toContain("p-4");
    fireEvent.click(entry);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "inspect" }));
    expect(onItemMenuSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "inspect" }), items[0]);
  });
  it("reveals a row's quick actions with the row, reports them with their item, and leaves activation alone", () => {
    const clicked = vi.fn();
    const performed = vi.fn();
    const actions: BacklogItemAction[] = [{ id: "reassign", label: "Reassign", icon: "Users" }, { id: "snooze", label: "Snooze", icon: "Clock", disabled: true }];
    const { rerender } = render(<BacklogTable items={items} schema={schema} onItemClick={clicked} />);
    expect(screen.queryByRole("button", { name: "Reassign for Epic" })).toBeNull();
    expect(document.querySelector("[data-backlog-item-actions]")).toBeNull();
    rerender(<BacklogTable items={items} schema={schema} onItemClick={clicked} getItemActions={item => item.id === "e" ? actions : []} onItemActionSelect={performed} />);
    const reassign = screen.getByRole("button", { name: "Reassign for Epic" });
    expect(screen.queryByRole("button", { name: "Reassign for Other epic" })).toBeNull();
    const cluster = reassign.closest("[data-backlog-item-actions]")!;
    expect(cluster.getAttribute("data-backlog-item-actions")).toBe("e");
    expect(cluster.className).toContain("group-hover/backlog-row:opacity-100");
    expect(cluster.className).toContain("group-focus-within/backlog-row:opacity-100");
    expect(cluster.className).toContain("opacity-0");
    fireEvent.click(reassign);
    expect(performed).toHaveBeenCalledWith(expect.objectContaining({ id: "reassign" }), items[0]);
    expect(clicked).not.toHaveBeenCalled();
    expect((screen.getByRole("button", { name: "Snooze for Epic" }) as HTMLButtonElement).disabled).toBe(true);
  });
  it("keeps the quick actions beside the kebab under one auto margin and lets the consumer's props win", () => {
    render(<BacklogTable items={[items[0]]} schema={schema} showItemMenu getItemMenu={() => [{ id: "inspect", label: "Inspect" }]} itemActionProps={{ size: "sm", color: "red" }} getItemActions={() => [{ id: "star", label: "Star", icon: "Star", triggerProps: { size: "md" } }]} />);
    const star = screen.getByRole("button", { name: "Star for Epic" });
    const cluster = star.closest("[data-backlog-item-actions]")!;
    const kebab = screen.getByRole("button", { name: "More options for Epic" }).closest("[data-backlog-item-menu]")!;
    // One element owns the push to the right edge, and the actions read first.
    expect(cluster.parentElement).toBe(kebab.parentElement);
    expect(cluster.nextElementSibling).toBe(kebab);
    expect(cluster.parentElement!.className).toContain("ml-auto");
    expect(star.getAttribute("type")).toBe("button");
    expect(star.getAttribute("data-variant")).toBe("ghost");
    expect(star.getAttribute("data-size")).toBe("md");
    expect(star.getAttribute("data-color")).toBe("red");
  });
  it("cancels a pending preview when the pointer leaves and supports a custom delay", () => {
    vi.useFakeTimers();
    render(<BacklogTable items={[{ ...items[0], popover: "Details" }]} schema={schema} popoverDelay={200} />);
    const trigger = screen.getByRole("button", { name: "Epic" });
    fireEvent.mouseEnter(trigger);
    act(() => vi.advanceTimersByTime(100));
    fireEvent.mouseLeave(trigger);
    act(() => vi.advanceTimersByTime(500));
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    fireEvent.focus(trigger);
    act(() => vi.advanceTimersByTime(199));
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    act(() => vi.advanceTimersByTime(1));
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
  });
  it("keeps handles in one column and reserves equal disclosure slots at every level", () => {
    render(<BacklogTable items={items} schema={schema} defaultExpandedIds={["e", "f"]} onItemsChange={vi.fn()} />);
    const parent = screen.getByRole("button", { name: "Move Epic" }).parentElement!;
    const leaf = screen.getByRole("button", { name: "Move Task" }).parentElement!;
    expect(parent.style.paddingLeft).toBe("");
    expect(leaf.style.paddingLeft).toBe("");
    expect((leaf.children[1] as HTMLElement).style.marginInlineStart).toBe("56px");
    expect(leaf.children[1].querySelector("button")).toBeNull();
    expect(parent.children[1].querySelector('button[aria-expanded="true"]')).toBeTruthy();
    const rootLeaf = screen.getByRole("button", { name: "Move Other epic" }).parentElement!;
    const disclosureSlot = (row: Element) => row.children[1].firstElementChild!;
    expect(disclosureSlot(rootLeaf).getAttribute("aria-hidden")).toBe("true");
    expect(disclosureSlot(rootLeaf).className).toContain("w-5");
    expect(disclosureSlot(parent).className).toContain("w-5");
    expect(rootLeaf.children[1].children[1].hasAttribute("data-backlog-type-icon")).toBe(true);
    expect(parent.children[1].children[1].hasAttribute("data-backlog-type-icon")).toBe(true);
  });
  it("can hide header content and toolbar controls independently", () => {
    const { rerender } = render(<BacklogTable items={items} title="Heading" subtitle="Team" showTitle={false} showSubtitle={false} showSearch={false} showFilter={false} showColumnSelector={false} />);
    expect(screen.queryByText("Heading")).toBeNull();
    expect(screen.queryByText("Team")).toBeNull();
    expect(screen.queryByLabelText("Search work items")).toBeNull();
    expect(screen.queryByLabelText("Filter by state")).toBeNull();
    rerender(<BacklogTable items={items} title="Heading" subtitle="Team" showSearch={false} showFilter={false} showColumnSelector={false} />);
    expect(screen.getByText("Heading")).toBeTruthy();
    expect(screen.getByText("Team")).toBeTruthy();
  });
  it("hides the filter count by default and supports FilterBar overrides and slots", () => {
    const { rerender } = render(<BacklogTable items={items} schema={schema} />);
    expect(screen.queryByText("5 of 5 work items")).toBeNull();
    rerender(<BacklogTable items={items} schema={schema} filterBarProps={{ showResultCount: true, itemLabel: "issues", filteredCount: 7, totalCount: 9, leading: <span>Custom lead</span>, trailing: <span>Custom action</span>, disabled: true, "aria-label": "Custom filters" }} />);
    const bar = screen.getByRole("group", { name: "Custom filters" });
    expect(screen.getByText("7 of 9 issues")).toBeTruthy();
    expect(bar.contains(screen.getByText("Custom lead"))).toBe(true);
    expect(bar.contains(screen.getByText("Custom action"))).toBe(true);
    expect(bar.contains(screen.getByRole("button", { name: "Toggle column visibility" }))).toBe(true);
    expect((screen.getByRole("button", { name: "Add filter" }) as HTMLButtonElement).disabled).toBe(true);
  });
  it("fills a height-constrained parent and confines scrolling to the table viewport", () => {
    const { container, rerender } = render(<BacklogTable items={items} schema={schema} fullHeight />);
    const viewport = container.querySelector<HTMLElement>("[data-backlog-viewport]")!;
    const panel = viewport.closest("section")!;
    expect(panel.className).toContain("h-full");
    expect(panel.parentElement?.className).toContain("h-full");
    expect(viewport.className).toContain("flex-1");
    expect(viewport.className).toContain("min-h-0");
    expect(viewport.className).toContain("overflow-auto");
    expect(viewport.previousElementSibling?.className).toContain("shrink-0");
    rerender(<BacklogTable items={items} schema={schema} />);
    expect(viewport.className).not.toContain("flex-1");
    expect(panel.className).not.toContain("h-full");
  });
  it("keeps a flexible space between the header text and the filter bar", () => {
    const { rerender } = render(<BacklogTable items={items} schema={schema} title="Backlog" subtitle="Team" />);
    const title = screen.getByText("Backlog");
    const bar = screen.getByRole("group", { name: "Backlog filters" });
    const titleGroup = title.parentElement!;
    expect(titleGroup.parentElement).toBe(bar.parentElement);
    const spacer = titleGroup.nextElementSibling!;
    expect(spacer.nextElementSibling).toBe(bar);
    expect(spacer.className).toContain("flex-1");
    rerender(<BacklogTable items={items} schema={schema} filterBarProps={{ fullWidth: true, className: "custom-bar" }} />);
    expect(bar.className).toContain("custom-bar");
    expect(bar.className).toContain("flex-1");
  });
  it("hides the filter label by default but allows it to be enabled", () => {
    const { rerender } = render(<BacklogTable items={items} schema={schema} />);
    const bar = screen.getByRole("group", { name: "Backlog filters" });
    expect(bar.textContent).not.toContain("Filters");
    rerender(<BacklogTable items={items} schema={schema} filterBarProps={{ showFilterLabel: true }} />);
    expect(bar.textContent).toContain("Filters");
  });
  it("defaults the filter bar to scrolling and content width, with overrides", () => {
    const { rerender } = render(<BacklogTable items={items} schema={schema} />);
    const bar = screen.getByRole("group", { name: "Backlog filters" });
    expect(bar.getAttribute("data-fb-overflow")).toBe("scroll");
    expect(bar.getAttribute("data-fb-width")).toBe("fit");
    rerender(<BacklogTable items={items} schema={schema} filterBarProps={{ filtersOverflow: "wrap", fullWidth: true }} />);
    expect(bar.getAttribute("data-fb-overflow")).toBe("wrap");
    expect(bar.hasAttribute("data-fb-width")).toBe(false);
  });
  it("composes search and filter callbacks with backlog filtering", () => {
    vi.useFakeTimers();
    const onSearch = vi.fn();
    const onChange = vi.fn();
    const data: BacklogItem[] = [{ ...items[0], state: "Active" }, { ...items[1], state: "Done" }];
    render(<BacklogTable items={data} schema={schema} filterBarProps={{ onChange, searchProps: { placeholder: "Find work", debounceMs: 0, onSearch } }} />);
    fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "State" }));
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Done" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onChange).toHaveBeenCalledWith({ state: ["Done"] });
    expect(screen.queryByText("Epic", { selector: "span.text-sm" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    fireEvent.change(screen.getByPlaceholderText("Find work"), { target: { value: "Other" } });
    act(() => vi.advanceTimersByTime(0));
    expect(onSearch).toHaveBeenCalledWith("Other", expect.any(AbortSignal));
    expect(screen.getByText("Other epic", { selector: "span" })).toBeTruthy();
  });
  it("uses controlled FilterBar values without applying changes until the parent updates", () => {
    const onChange = vi.fn();
    const data: BacklogItem[] = [{ ...items[0], state: "Active" }, { ...items[1], state: "Done" }];
    const { rerender } = render(<BacklogTable items={data} schema={schema} filterBarProps={{ value: { state: ["Active"] }, onChange }} />);
    expect(screen.queryByText("Other epic", { selector: "span" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(onChange).toHaveBeenCalledWith({});
    expect(screen.queryByText("Other epic", { selector: "span" })).toBeNull();
    rerender(<BacklogTable items={data} schema={schema} filterBarProps={{ value: {}, onChange }} />);
    expect(screen.getByText("Other epic", { selector: "span" })).toBeTruthy();
  });
  it("shows a native table and allows the reader to hide and restore columns", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ top: 100, left: 100, right: 400, bottom: 140, width: 300, height: 40, x: 100, y: 100, toJSON() {} });
    render(<BacklogTable items={items} schema={schema} />);
    expect(screen.getByRole("table").tagName).toBe("TABLE");
    fireEvent.click(screen.getByRole("button", { name: "Toggle column visibility" }));
    const stateOption = screen.getByRole("checkbox", { name: "State" });
    fireEvent.click(stateOption);
    expect(screen.queryByRole("columnheader", { name: "State" })).toBeNull();
    fireEvent.click(stateOption);
    expect(screen.getByRole("columnheader", { name: "State" })).toBeTruthy();
  });
  it("resizes a column by keyboard when enabled", () => {
    render(<BacklogTable items={items} schema={schema} resizableColumns />);
    const resize = screen.getByRole("button", { name: "Resize State column" });
    fireEvent.keyDown(resize, { key: "ArrowRight" });
    const col = screen.getByRole("table").querySelectorAll("col")[1];
    expect(col.style.width).toBe("160px");
    fireEvent.keyDown(resize, { key: "ArrowLeft" });
    expect(col.style.width).toBe("150px");
  });
  it("resizes columns by dragging the header handle", () => {
    render(<BacklogTable items={items} schema={schema} resizableColumns />);
    const resize = screen.getByRole("button", { name: "Resize State column" });
    fireEvent.pointerDown(resize, { pointerId: 7, button: 0, clientX: 100 });
    fireEvent.pointerMove(window, { pointerId: 7, clientX: 135 });
    fireEvent.pointerUp(window, { pointerId: 7, clientX: 135 });
    expect(screen.getByRole("table").querySelectorAll("col")[1].style.width).toBe("185px");
  });
  it("enforces configured types, root rules and cycles", () => {
    expect(canMoveBacklogItem(items, schema, "s", "e2")).toBe(true);
    expect(canMoveBacklogItem(items, schema, "t", "s")).toBe(true);
    expect(canMoveBacklogItem(items, schema, "t", "e2")).toBe(false);
    expect(canMoveBacklogItem(items, schema, "t", null)).toBe(false);
    expect(canMoveBacklogItem(items, schema, "e", "f")).toBe(false);
    const cyclicSchema: BacklogSchema = { ...schema, types: { ...schema.types, feature: { label: "Feature", children: ["epic", "task"] } } };
    expect(canMoveBacklogItem(items, cyclicSchema, "e", "f")).toBe(false);
    expect(canMoveBacklogItem(items, schema, "missing", "e")).toBe(false);
  });
  it("moves subtrees immutably and leaves invalid moves untouched", () => {
    const moved = moveBacklogItem(items, schema, "f", "e2")!;
    expect(moved[0].children?.map(i => i.id)).toEqual(["s"]);
    expect(moved[1].children?.[0].children?.[0].id).toBe("t");
    expect(items[0].children?.[0].id).toBe("f");
    expect(moveBacklogItem(items, schema, "t", "e2")).toBeNull();
  });
  it("reorders siblings and preserves the subtree at an explicit index", () => {
    const moved = moveBacklogItem(items, schema, "e2", null, 0)!;
    expect(moved.map(item => item.id)).toEqual(["e2", "e"]);
    expect(moved[1].children?.[0].children?.[0].id).toBe("t");
  });
  it("moves by keyboard without exposing invalid destinations and can cancel", () => {
    const changed = vi.fn();
    function Example() {
      const [value, setValue] = useState(items);
      return <BacklogTable items={value} schema={schema} defaultExpandedIds={["e", "f"]} onItemsChange={(next, move) => { changed(move); setValue(next); }} />;
    }
    render(<Example />);
    const handle = screen.getByRole("button", { name: "Move Task" });
    fireEvent.keyDown(handle, { key: " " });
    fireEvent.keyDown(handle, { key: "ArrowDown" });
    expect(screen.getAllByRole("status").some(status => status.textContent?.includes("inside Story"))).toBe(true);
    fireEvent.keyDown(handle, { key: "Escape" });
    expect(changed).not.toHaveBeenCalled();
    fireEvent.keyDown(handle, { key: " " });
    fireEvent.keyDown(handle, { key: "ArrowDown" });
    fireEvent.keyDown(handle, { key: " " });
    expect(changed).toHaveBeenCalledWith({ itemId: "t", parentId: "s", index: 0 });
    expect(screen.getByText("Task", { selector: "span.text-sm" })).toBeTruthy();
    expect(screen.queryByLabelText("Move Task to")).toBeNull();
  });
  it("validates pointer destinations and drops on a permitted row", () => {
    const changed = vi.fn();
    render(<BacklogTable items={items} schema={schema} defaultExpandedIds={["e", "f"]} onItemsChange={changed} />);
    const handle = screen.getByRole("button", { name: "Move Task" });
    const epic = screen.getByText("Other epic", { selector: "span" }).closest("tr")!;
    const story = screen.getByText("Story", { selector: "span.text-sm" }).closest("tr")!;
    const rect = { top: 0, height: 100, bottom: 100, left: 0, right: 100, width: 100, x: 0, y: 0, toJSON() {} };
    vi.spyOn(epic, "getBoundingClientRect").mockReturnValue(rect);
    vi.spyOn(story, "getBoundingClientRect").mockReturnValue(rect);
    const originalHit = document.elementFromPoint;
    const hit = vi.fn().mockReturnValue(epic);
    document.elementFromPoint = hit;
    fireEvent.pointerDown(handle, { pointerId: 1, button: 0, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 50, clientY: 50 });
    expect(document.querySelector<HTMLElement>('[data-backlog-drag-clone="true"]')?.style.backgroundColor).toBe("rgb(159, 18, 57)");
    expect(document.querySelector('[data-backlog-ghost="true"]')).toBeNull();
    hit.mockReturnValue(story);
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 51, clientY: 51 });
    expect(document.querySelector<HTMLElement>('[data-backlog-drag-clone="true"]')?.style.backgroundColor).toBe("");
    hit.mockReturnValue(epic);
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 50, clientY: 50 });
    expect(document.querySelector<HTMLElement>('[data-backlog-drag-clone="true"]')?.style.backgroundColor).toBe("rgb(159, 18, 57)");
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 50, clientY: 50 });
    expect(changed).not.toHaveBeenCalled();
    hit.mockReturnValue(story);
    fireEvent.pointerDown(screen.getByRole("button", { name: "Move Task" }), { pointerId: 2, button: 0, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(window, { pointerId: 2, clientX: 50, clientY: 50 });
    fireEvent.pointerUp(window, { pointerId: 2, clientX: 50, clientY: 50 });
    expect(changed).toHaveBeenCalledWith(expect.any(Array), { itemId: "t", parentId: "s", index: 0 });
    document.elementFromPoint = originalHit;
  });
  it("lifts the visible subtree into a clone and shows a full-size ghost at a valid destination", () => {
    const changed = vi.fn();
    const { container } = render(<BacklogTable items={items} schema={schema} defaultExpandedIds={["e", "f"]} onItemsChange={changed} />);
    const handle = screen.getByRole("button", { name: "Move Feature" });
    const target = screen.getByText("Other epic", { selector: "span" }).closest("tr")!;
    vi.spyOn(target, "getBoundingClientRect").mockReturnValue({ top: 0, height: 100, bottom: 100, left: 0, right: 100, width: 100, x: 0, y: 0, toJSON() {} });
    const originalHit = document.elementFromPoint;
    const hit = vi.fn().mockReturnValue(target);
    document.elementFromPoint = hit;
    fireEvent.pointerDown(handle, { pointerId: 3, button: 0, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(window, { pointerId: 3, clientX: 50, clientY: 50 });
    const clone = document.querySelector<HTMLElement>('[data-backlog-drag-clone="true"]')!;
    expect(clone.className).toContain("bg-white/95");
    expect(clone.style.backgroundColor).toBe("");
    expect(clone.parentElement).toBe(document.body);
    expect(clone.getAttribute("aria-hidden")).toBe("true");
    expect(Array.from(clone.querySelectorAll("[data-backlog-clone-row]")).map(row => row.getAttribute("data-backlog-clone-row"))).toEqual(["f", "t"]);
    const clonedTreeRows = clone.querySelectorAll<HTMLElement>('[data-backlog-clone-row] td:first-child > div > div');
    expect(Array.from(clonedTreeRows, row => row.style.marginInlineStart)).toEqual(["28px", "56px"]);
    expect(clonedTreeRows[1].firstElementChild?.className).toContain("w-5");
    const ghost = container.querySelector<HTMLElement>('[data-backlog-ghost="true"]')!;
    expect(target.nextElementSibling).toBe(ghost);
    expect(ghost.querySelector("div")?.style.height).toBe("80px");
    expect(container.querySelector('[data-backlog-row="f"]')).toBeNull();
    expect(container.querySelector('[data-backlog-row="t"]')).toBeNull();
    expect(changed).not.toHaveBeenCalled();
    hit.mockReturnValue(ghost);
    fireEvent.pointerMove(window, { pointerId: 3, clientX: 55, clientY: 55 });
    expect(container.querySelector('[data-backlog-ghost="true"]')).toBeTruthy();
    fireEvent.pointerUp(window, { pointerId: 3, clientX: 55, clientY: 55 });
    expect(changed).toHaveBeenCalledWith(expect.any(Array), { itemId: "f", parentId: "e2", index: 0 });
    expect(document.querySelector('[data-backlog-drag-clone="true"]')).toBeNull();
    expect(container.querySelector('[data-backlog-ghost="true"]')).toBeNull();
    document.elementFromPoint = originalHit;
  });
  it("removes the clone and ghost and restores the source when a pointer drag is cancelled", () => {
    const changed = vi.fn();
    const { container } = render(<BacklogTable items={items} schema={schema} defaultExpandedIds={["e", "f"]} onItemsChange={changed} />);
    const target = screen.getByText("Story", { selector: "span.text-sm" }).closest("tr")!;
    vi.spyOn(target, "getBoundingClientRect").mockReturnValue({ top: 0, height: 100, bottom: 100, left: 0, right: 100, width: 100, x: 0, y: 0, toJSON() {} });
    const originalHit = document.elementFromPoint;
    document.elementFromPoint = vi.fn().mockReturnValue(target);
    fireEvent.pointerDown(screen.getByRole("button", { name: "Move Task" }), { pointerId: 4, button: 0, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(window, { pointerId: 4, clientX: 50, clientY: 50 });
    expect(container.querySelector('[data-backlog-ghost="true"]')).toBeTruthy();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(document.querySelector('[data-backlog-drag-clone="true"]')).toBeNull();
    expect(container.querySelector('[data-backlog-ghost="true"]')).toBeNull();
    expect(container.querySelector('[data-backlog-row="t"]')).toBeTruthy();
    expect(changed).not.toHaveBeenCalled();
    document.elementFromPoint = originalHit;
  });
  it("expands a collapsed valid parent during a drag and places the ghost after its children", () => {
    vi.useFakeTimers();
    const changed = vi.fn();
    const source = items[0];
    const nested: BacklogItem[] = [{ ...source, children: [source.children![0], { ...source.children![1], children: [{ id: "s1", type: "task", title: "Existing task" }] }] }];
    const { container } = render(<BacklogTable items={nested} schema={schema} defaultExpandedIds={["e", "f"]} onItemsChange={changed} />);
    const expand = screen.getByRole("button", { name: "Expand Story" });
    const target = expand.closest("tr")!;
    vi.spyOn(target, "getBoundingClientRect").mockReturnValue({ top: 0, height: 100, bottom: 100, left: 0, right: 100, width: 100, x: 0, y: 0, toJSON() {} });
    const originalHit = document.elementFromPoint;
    document.elementFromPoint = vi.fn().mockReturnValue(target);
    fireEvent.pointerDown(screen.getByRole("button", { name: "Move Task" }), { pointerId: 5, button: 0, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(window, { pointerId: 5, clientX: 50, clientY: 50 });
    act(() => vi.advanceTimersByTime(599));
    expect(screen.queryByText("Existing task")).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    const child = screen.getByText("Existing task").closest("tr")!;
    expect(screen.getByRole("button", { name: "Collapse Story" })).toBeTruthy();
    expect(child.nextElementSibling).toBe(container.querySelector('[data-backlog-ghost="true"]'));
    fireEvent.pointerUp(window, { pointerId: 5, clientX: 50, clientY: 50 });
    expect(changed).toHaveBeenCalledWith(expect.any(Array), { itemId: "t", parentId: "s", index: 1 });
    document.elementFromPoint = originalHit;
  });
  it("does not expand a collapsed parent after the drag leaves it", () => {
    vi.useFakeTimers();
    const source = items[0];
    const nested: BacklogItem[] = [{ ...source, children: [source.children![0], { ...source.children![1], children: [{ id: "s1", type: "task", title: "Existing task" }] }] }];
    render(<BacklogTable items={nested} schema={schema} defaultExpandedIds={["e", "f"]} onItemsChange={vi.fn()} />);
    const target = screen.getByRole("button", { name: "Expand Story" }).closest("tr")!;
    vi.spyOn(target, "getBoundingClientRect").mockReturnValue({ top: 0, height: 100, bottom: 100, left: 0, right: 100, width: 100, x: 0, y: 0, toJSON() {} });
    const originalHit = document.elementFromPoint;
    const hit = vi.fn().mockReturnValue(target);
    document.elementFromPoint = hit;
    fireEvent.pointerDown(screen.getByRole("button", { name: "Move Task" }), { pointerId: 6, button: 0, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(window, { pointerId: 6, clientX: 50, clientY: 50 });
    act(() => vi.advanceTimersByTime(300));
    hit.mockReturnValue(null);
    fireEvent.pointerMove(window, { pointerId: 6, clientX: 110, clientY: 110 });
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByRole("button", { name: "Expand Story" })).toBeTruthy();
    expect(screen.queryByText("Existing task")).toBeNull();
    fireEvent.pointerUp(window, { pointerId: 6, clientX: 110, clientY: 110 });
    document.elementFromPoint = originalHit;
  });
  it("combines state and assignee filters while retaining matching ancestors", () => {
    const withValues: BacklogItem[] = [{ ...items[0], children: [
      { ...items[0].children![0], state: "Active", assignee: { name: "Alex" } },
      { ...items[0].children![1], state: "Active", assignee: { name: "Sam" } },
    ] }, { ...items[1], state: "Done", assignee: { name: "Alex" } }];
    render(<BacklogTable items={withValues} schema={schema} filterBarProps={{ showResultCount: true }} />);
    const bar = screen.getByRole("group", { name: "Backlog filters" });
    expect(bar.contains(screen.getByRole("button", { name: "Toggle column visibility" }))).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "State" }));
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Active" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.getByText("Feature", { selector: "span.text-sm" })).toBeTruthy();
    expect(screen.getByText("Story", { selector: "span.text-sm" })).toBeTruthy();
    expect(screen.queryByText("Other epic", { selector: "span" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Assigned to" }));
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Alex" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.getByText("Feature", { selector: "span.text-sm" })).toBeTruthy();
    expect(screen.getByText("Epic", { selector: "span.text-sm" })).toBeTruthy();
    expect(screen.queryByText("Story", { selector: "span.text-sm" })).toBeNull();
    expect(screen.getByText("1 of 5 work items")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(screen.getByText("Other epic", { selector: "span" })).toBeTruthy();
  });
  it("can filter for unassigned work and clear the filter when hidden", () => {
    const data: BacklogItem[] = [{ ...items[0], assignee: { name: "Alex" } }, { ...items[1], assignee: { name: "Unassigned" } }];
    const { rerender } = render(<BacklogTable items={data} schema={schema} />);
    fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Assigned to" }));
    expect(screen.getByRole("menuitemcheckbox", { name: "Unassigned" })).toBeTruthy();
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "No assignee" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.getByText("Feature", { selector: "span.text-sm" })).toBeTruthy();
    expect(screen.queryByText("Other epic", { selector: "span" })).toBeNull();
    rerender(<BacklogTable items={data} schema={schema} showFilter={false} />);
    expect(screen.queryByRole("button", { name: "Add filter" })).toBeNull();
    expect(screen.getByText("Other epic", { selector: "span" })).toBeTruthy();
  });
  it("searches through the filter bar and clears the hidden search", () => {
    vi.useFakeTimers();
    const { rerender } = render(<BacklogTable items={items} schema={schema} filterBarProps={{ showResultCount: true }} />);
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    const input = screen.getByRole("textbox", { name: "Search work items" });
    fireEvent.change(input, { target: { value: "Task" } });
    act(() => vi.advanceTimersByTime(0));
    expect(screen.getByText("Task", { selector: "span.text-sm" })).toBeTruthy();
    expect(screen.getByText("Feature", { selector: "span.text-sm" })).toBeTruthy();
    expect(screen.queryByText("Other epic", { selector: "span" })).toBeNull();
    expect(screen.getByText("1 of 5 work items")).toBeTruthy();
    rerender(<BacklogTable items={items} schema={schema} showSearch={false} />);
    expect(screen.getByText("Other epic", { selector: "span" })).toBeTruthy();
    rerender(<BacklogTable items={items} schema={schema} />);
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect((screen.getByRole("textbox", { name: "Search work items" }) as HTMLInputElement).value).toBe("");
  });
  it("keeps an applied assignee filter visible when refreshed data has no matching owner", () => {
    const data: BacklogItem[] = [{ ...items[1], assignee: { name: "Alex" } }];
    const { rerender } = render(<BacklogTable items={data} schema={schema} filterBarProps={{ showResultCount: true }} />);
    fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Assigned to" }));
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Alex" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    rerender(<BacklogTable items={[{ ...items[1], assignee: { name: "Sam" } }]} schema={schema} filterBarProps={{ showResultCount: true }} />);
    expect(screen.getByRole("button", { name: "Assigned to: Alex" })).toBeTruthy();
    expect(screen.getByText("No work items found")).toBeTruthy();
    expect(screen.getByText("0 of 1 work items")).toBeTruthy();
  });
  it("keeps priority and iteration out of the way until the reader asks for them", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ top: 100, left: 100, right: 400, bottom: 140, width: 300, height: 40, x: 100, y: 100, toJSON() {} });
    render(<BacklogTable items={[{ ...items[0], priority: "urgent", iteration: "Sprint 04" }]} schema={schema} />);
    expect(DEFAULT_HIDDEN_COLUMNS).toEqual(["iteration", "priority"]);
    expect(screen.queryByRole("columnheader", { name: "Priority" })).toBeNull();
    expect(screen.queryByRole("columnheader", { name: "Iteration" })).toBeNull();
    expect(screen.queryByText("Urgent")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Toggle column visibility" }));
    const priority = screen.getByRole("checkbox", { name: "Priority" });
    expect((priority as HTMLInputElement).checked).toBe(false);
    fireEvent.click(priority);
    expect(screen.getByRole("columnheader", { name: "Priority" })).toBeTruthy();
    // The tone belongs to the kit, so the rung alone decides the colour.
    expect(screen.getByText("Urgent").parentElement!.className).toMatch(/red-/);
  });
  it("leaves an unranked item without a badge, whether it says none or says nothing", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ top: 100, left: 100, right: 400, bottom: 140, width: 300, height: 40, x: 100, y: 100, toJSON() {} });
    render(<BacklogTable items={[{ id: "a", type: "epic", title: "Explicit none", priority: "none" }, { id: "b", type: "epic", title: "Silent" }]} schema={schema} />);
    fireEvent.click(screen.getByRole("button", { name: "Toggle column visibility" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Priority" }));
    const priorityIndex = screen.getAllByRole("columnheader").findIndex(header => header.textContent === "Priority");
    for (const title of ["Explicit none", "Silent"]) expect(screen.getByText(title, { selector: "span" }).closest("tr")!.cells[priorityIndex].textContent).toBe("—");
    expect(screen.queryByText("None")).toBeNull();
  });
  it("filters work by priority and counts the unranked as no priority", () => {
    const ranked: BacklogItem[] = [{ id: "a", type: "epic", title: "Ranked", priority: "urgent" }, { id: "b", type: "epic", title: "Explicit none", priority: "none" }, { id: "c", type: "epic", title: "Unranked" }];
    render(<BacklogTable items={ranked} schema={schema} filterBarProps={{ showResultCount: true }} />);
    fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Priority" }));
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Urgent" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.getByText("Ranked", { selector: "span" })).toBeTruthy();
    expect(screen.queryByText("Unranked", { selector: "span" })).toBeNull();
    expect(screen.getByText("1 of 3 work items")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Priority" }));
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "No priority" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.getByText("Explicit none", { selector: "span" })).toBeTruthy();
    expect(screen.getByText("Unranked", { selector: "span" })).toBeTruthy();
    expect(screen.queryByText("Ranked", { selector: "span" })).toBeNull();
    expect(screen.getByText("2 of 3 work items")).toBeTruthy();
  });

  it("skeletons the whole card while loading, leaving nothing stale or reachable", () => {
    const { container } = render(<BacklogTable items={[]} schema={schema} loading onItemsChange={() => {}} getItemActions={() => [{ id: "reassign", label: "Reassign", icon: "User" }]} />);
    // The placeholder owns both blocks, and the table's lives inside the scroller.
    expect(container.querySelector("[data-backlog-skeleton]")).toBeTruthy();
    expect(container.querySelector("[data-backlog-viewport] [data-backlog-skeleton]")).toBeTruthy();
    // Nothing of the real card survives: no rows, no empty state, no column header, no filter affordance.
    expect(container.querySelector("[data-backlog-row]")).toBeNull();
    expect(screen.queryByText("No work items found")).toBeNull();
    expect(screen.queryByText("Work item")).toBeNull();
    expect(screen.queryByRole("button", { name: "Add filter" })).toBeNull();
    // The placeholder is decoration: no bar is a control, whatever the row would have had.
    expect(container.querySelectorAll("[data-backlog-skeleton] button, [data-backlog-skeleton] a, [data-backlog-skeleton] input")).toHaveLength(0);
    // Panel's own busy flag is withheld in skeleton mode, so the region carries it.
    expect((container.firstElementChild as HTMLElement).getAttribute("aria-busy")).toBe("true");
    expect(container.querySelector("section")?.getAttribute("aria-busy")).not.toBe("true");
    // And PanelSkeleton must not nest inside a placeholder already shaped like a table.
    expect(container.querySelector("section [role='status']")).toBeNull();
  });

  it("draws skeletonRows rows in the hierarchy pattern, for the visible columns only", () => {
    const { container } = render(<BacklogTable items={items} schema={schema} loading skeletonRows={3} onItemsChange={() => {}} />);
    const rows = Array.from(container.querySelectorAll("[data-backlog-skeleton] tbody tr"));
    expect(rows).toHaveLength(3);
    // item, state, assignee: priority and iteration start hidden and draw no bars for themselves.
    expect(container.querySelectorAll("[data-backlog-skeleton] thead th")).toHaveLength(3);
    // The tree keeps its rail: the pattern's second row is a child, indented by the real 28px.
    expect(rows[1].querySelector("[style*='margin-inline-start: 28px']")).toBeTruthy();
    expect(rows[0].querySelector("[style*='margin-inline-start: 28px']")).toBeNull();
    // The drag handle is the one slot whose presence is conditional in real rows.
    expect(rows[0].querySelector(".h-5.w-4")).toBeTruthy();
    const { container: still } = render(<BacklogTable items={items} schema={schema} loading skeletonRows={1} />);
    expect(still.querySelector("[data-backlog-skeleton] tbody tr .h-5.w-4")).toBeNull();
  });

  it("keeps the rows on screen under a spinner, so a refresh does not pull them away", () => {
    const { container } = render(<BacklogTable items={items} schema={schema} loading loaderType="spinner" loadingMessage="Loading the backlog" />);
    expect(container.querySelector("[data-backlog-skeleton]")).toBeNull();
    expect(container.querySelectorAll("[data-backlog-row]").length).toBeGreaterThan(0);
    expect(container.querySelector("section")?.getAttribute("aria-busy")).toBe("true");
    expect(container.querySelector("section [role='status']")).toBeTruthy();
    expect(screen.getByText("Loading the backlog")).toBeTruthy();
  });
});
