import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { BacklogTable, canMoveBacklogItem, moveBacklogItem, type BacklogItem, type BacklogSchema } from ".";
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
afterEach(() => vi.useRealTimers());
describe("backlog hierarchy", () => {
  it("renders configured type icons and per-item popovers without changing plain items", () => {
    const richSchema: BacklogSchema = { ...schema, types: { ...schema.types, epic: { ...schema.types.epic, icon: "Rocket" } } };
    const richItems: BacklogItem[] = [{ ...items[0], popover: "Epic details" }, items[1]];
    const renderIcon = vi.fn((name: unknown) => <span data-testid={`icon-${String(name)}`} />);
    render(<IconProvider renderIcon={renderIcon}><BacklogTable items={richItems} schema={richSchema} /></IconProvider>);
    expect(screen.getAllByTestId("icon-Rocket")).toHaveLength(2);
    expect(renderIcon).toHaveBeenCalledWith("Rocket", "xs", "h-3 w-3");
    const badge = screen.getAllByTestId("icon-Rocket")[0].parentElement;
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
  it("keeps handles in one column and omits the disclosure slot for leaves", () => {
    render(<BacklogTable items={items} schema={schema} defaultExpandedIds={["e", "f"]} onItemsChange={vi.fn()} />);
    const parent = screen.getByRole("button", { name: "Move Epic" }).parentElement!;
    const leaf = screen.getByRole("button", { name: "Move Task" }).parentElement!;
    expect(parent.style.paddingLeft).toBe("");
    expect(leaf.style.paddingLeft).toBe("");
    expect((leaf.children[1] as HTMLElement).style.marginInlineStart).toBe("48px");
    expect(leaf.children[1].querySelector("button")).toBeNull();
    expect(parent.children[1].querySelector('button[aria-expanded="true"]')).toBeTruthy();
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
    expect(screen.getByRole("status").textContent).toContain("inside Story");
    fireEvent.keyDown(handle, { key: "Escape" });
    expect(changed).not.toHaveBeenCalled();
    fireEvent.keyDown(handle, { key: " " });
    fireEvent.keyDown(handle, { key: "ArrowDown" });
    fireEvent.keyDown(handle, { key: " " });
    expect(changed).toHaveBeenCalledWith({ itemId: "t", parentId: "s", index: 0 });
    expect(screen.getByText("Task", { selector: "span" })).toBeTruthy();
    expect(screen.queryByLabelText("Move Task to")).toBeNull();
  });
  it("validates pointer destinations and drops on a permitted row", () => {
    const changed = vi.fn();
    render(<BacklogTable items={items} schema={schema} defaultExpandedIds={["e", "f"]} onItemsChange={changed} />);
    const handle = screen.getByRole("button", { name: "Move Task" });
    const epic = screen.getByText("Other epic", { selector: "span" }).closest("tr")!;
    const story = screen.getByText("Story", { selector: "span" }).closest("tr")!;
    const rect = { top: 0, height: 100, bottom: 100, left: 0, right: 100, width: 100, x: 0, y: 0, toJSON() {} };
    vi.spyOn(epic, "getBoundingClientRect").mockReturnValue(rect);
    vi.spyOn(story, "getBoundingClientRect").mockReturnValue(rect);
    const originalHit = document.elementFromPoint;
    const hit = vi.fn().mockReturnValue(epic);
    document.elementFromPoint = hit;
    fireEvent.pointerDown(handle, { pointerId: 1, button: 0, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 50, clientY: 50 });
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 50, clientY: 50 });
    expect(changed).not.toHaveBeenCalled();
    hit.mockReturnValue(story);
    fireEvent.pointerDown(handle, { pointerId: 2, button: 0, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(window, { pointerId: 2, clientX: 50, clientY: 50 });
    fireEvent.pointerUp(window, { pointerId: 2, clientX: 50, clientY: 50 });
    expect(changed).toHaveBeenCalledWith(expect.any(Array), { itemId: "t", parentId: "s", index: 0 });
    document.elementFromPoint = originalHit;
  });
  it("keeps ancestors visible when filtering by state", () => {
    const withStates: BacklogItem[] = [{ ...items[0], children: [{ ...items[0].children![0], state: "Active" }, items[0].children![1]] }, items[1]];
    render(<BacklogTable items={withStates} schema={schema} />);
    expect(screen.getByLabelText("Filter by state").classList.contains("ui-select")).toBe(true);
    fireEvent.change(screen.getByLabelText("Filter by state"), { target: { value: "Active" } });
    expect(screen.getByText("Feature", { selector: "span" })).toBeTruthy();
    expect(screen.getByText("Epic", { selector: "span" })).toBeTruthy();
    expect(screen.queryByText("Other epic", { selector: "span" })).toBeNull();
  });
});
