/**
 * The mobile rung — one column at a time: chips controller, stacked cards,
 * and the "…" overflow that is the touch twin of right-click. Desktop's
 * guards live in TaskBoard.test.tsx; the ladder twin checks here are the
 * byte-identity proof for the rungs that share the board composition.
 */

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { TaskBoard, sampleTaskBoard, TASKBOARD_FORMATS, type TaskBoardProps } from "./index";

const roadmap = sampleTaskBoard.roadmap();

function renderMobile(props: Partial<TaskBoardProps> = {}) {
  return render(
    <TaskBoard
      cards={roadmap.cards}
      columns={roadmap.columns}
      priorities={roadmap.priorities}
      title="Horizon Roadmap"
      format="mobile"
      {...props}
    />,
  );
}

const mobile = () => document.querySelector("[data-taskboard-mobile]") as HTMLElement;
const tabs = () => screen.getAllByRole("tab");
const cards = () => [...document.querySelectorAll("[data-card-id]")];

describe("TaskBoard — the mobile rung", () => {
  it("shows one column at a time — the columns row never mounts", () => {
    renderMobile();
    expect(mobile()).toBeTruthy();
    expect(document.querySelector("[data-taskboard-columns]")).toBeNull();
    const first = roadmap.columns[0].id;
    const mounted = cards().map((el) => el.closest("[data-column-target]")?.getAttribute("data-column-target"));
    expect(mounted.length).toBeGreaterThan(0);
    expect(mounted.every((col) => col === first)).toBe(true);
  });

  it("the chips row is a tablist — one tab per column, count in each", () => {
    renderMobile();
    expect(screen.getByRole("tablist", { name: "Columns" })).toBeTruthy();
    const list = tabs();
    expect(list).toHaveLength(roadmap.columns.length);
    roadmap.columns.forEach((col, i) => {
      expect(within(list[i]).getByText(col.title)).toBeTruthy();
    });
    expect(list[0].getAttribute("aria-selected")).toBe("true");
    expect(list[1].getAttribute("aria-selected")).toBe("false");
    // The selected chip wears the column's colour ring — identity, not ink.
    expect(list[0].className).toContain(`ring-${roadmap.columns[0].color ?? "blue"}-500`);
    // An idle chip still speaks its column's colour — the rim only, half-voiced.
    expect(list[1].className).toContain(`ring-${roadmap.columns[1].color ?? "blue"}-500/50`);
    expect(list[1].className).not.toContain(`bg-${roadmap.columns[1].color ?? "blue"}-500/10`);
  });

  it("tapping a chip swaps the feed to that column alone", () => {
    renderMobile();
    const second = roadmap.columns[1];
    fireEvent.click(tabs()[1]);
    expect(tabs()[1].getAttribute("aria-selected")).toBe("true");
    const mounted = cards().map((el) => el.closest("[data-column-target]")?.getAttribute("data-column-target"));
    expect(mounted.length).toBe(roadmap.cards.filter((c) => c.column === second.id).length);
    expect(mounted.every((col) => col === second.id)).toBe(true);
    // The heading line names it and counts it.
    const n2 = roadmap.cards.filter((c) => c.column === second.id).length;
    expect(within(mobile()).getByText(n2 === 1 ? "1 card" : `${n2} cards`)).toBeTruthy();
  });

  it("arrow keys move the selection (roving tab)", () => {
    renderMobile();
    fireEvent.keyDown(tabs()[0], { key: "ArrowRight" });
    expect(tabs()[1].getAttribute("aria-selected")).toBe("true");
    fireEvent.keyDown(tabs()[1], { key: "ArrowLeft" });
    expect(tabs()[0].getAttribute("aria-selected")).toBe("true");
    fireEvent.keyDown(tabs()[0], { key: "End" });
    expect(tabs()[tabs().length - 1].getAttribute("aria-selected")).toBe("true");
  });

  it("the feed keeps the drop contract — the well is the drop zone", () => {
    renderMobile();
    const well = document.querySelector("[data-taskboard-mobile] [data-drop-zone]");
    expect(well).toBeTruthy();
    expect(well!.getAttribute("data-column-target")).toBe(roadmap.columns[0].id);
    const bucket = well!.querySelector("[data-bucket]");
    expect(bucket).toBeTruthy();
    expect(bucket!.getAttribute("data-bucket-column")).toBe(roadmap.columns[0].id);
    expect(bucket!.getAttribute("data-bucket-lane")).toBe("");
  });

  it("the overflow button is the touch twin of right-click — only with a menu", () => {
    const onCardContextMenu = vi.fn();
    renderMobile({ onCardContextMenu });
    const trigger = document.querySelector("[data-taskboard-mobile] [data-card-menu]") as HTMLElement;
    expect(trigger).toBeTruthy();
    fireEvent.click(trigger);
    expect(onCardContextMenu).toHaveBeenCalledTimes(1);
    const payload = onCardContextMenu.mock.calls[0][0];
    expect(payload.card.id).toBe(cards()[0].getAttribute("data-card-id"));
    expect(typeof payload.x).toBe("number");
    expect(typeof payload.y).toBe("number");
  });

  it("no menu, no button", () => {
    renderMobile();
    expect(document.querySelector("[data-taskboard-mobile] [data-card-menu]")).toBeNull();
  });

  it("the Add card footer keeps the desktop column's rules", () => {
    const onAddCard = vi.fn();
    const first = renderMobile({ onAddCard });
    fireEvent.click(within(mobile()).getByRole("button", { name: "Add card" }));
    expect(onAddCard).toHaveBeenCalledWith({ column: roadmap.columns[0].id, lane: null });
    first.unmount();

    const blocked = renderMobile({ onAddCard, canAddCard: () => false });
    expect(within(mobile()).queryByRole("button", { name: "Add card" })).toBeNull();
    blocked.unmount();

    renderMobile({ onAddCard, maxItems: 0 });
    expect(within(mobile()).queryByRole("button", { name: "Add card" })).toBeNull();
  });

  it("a column with nothing in it cedes the chip row", () => {
    const empty = roadmap.columns[1];
    renderMobile({ cards: roadmap.cards.filter((c) => c.column !== empty.id) });
    const list = tabs();
    expect(list).toHaveLength(roadmap.columns.length - 1);
    expect(mobile().querySelector(`[data-column-chip="${empty.id}"]`)).toBeNull();
    // The row holds only columns with something to say — and one of them stands selected.
    expect(list.some((el) => el.getAttribute("data-active") !== null)).toBe(true);
  });

  it("the selection re-parks when the shown column's last card leaves", () => {
    const first = roadmap.columns[0];
    const second = roadmap.columns[1];
    const view = renderMobile();
    expect(mobile().querySelector("[data-column-id]")?.getAttribute("data-column-id")).toBe(first.id);
    view.rerender(
      <TaskBoard
        cards={roadmap.cards.filter((c) => c.column !== first.id)}
        columns={roadmap.columns}
        priorities={roadmap.priorities}
        title="Horizon Roadmap"
        format="mobile"
      />,
    );
    const list = tabs();
    expect(list).toHaveLength(roadmap.columns.length - 1);
    expect(list[0].getAttribute("data-column-chip")).toBe(second.id);
    expect(list[0].getAttribute("data-active")).not.toBeNull();
    expect(mobile().querySelector("[data-column-id]")?.getAttribute("data-column-id")).toBe(second.id);
  });

  it("with every column empty the row is silent, but Add card stays on screen", () => {
    const onAddCard = vi.fn();
    renderMobile({ cards: [], onAddCard });
    expect(mobile().querySelectorAll("[data-column-chip]")).toHaveLength(0);
    expect(within(mobile()).getByText("No cards yet")).toBeTruthy();
    fireEvent.click(within(mobile()).getByRole("button", { name: "Add card" }));
    expect(onAddCard).toHaveBeenCalledWith(expect.objectContaining({ column: roadmap.columns[0].id, lane: null }));
  });

  it("lanes are a desktop composition — the grid never mounts on the phone", () => {
    const f = sampleTaskBoard.fieldOps();
    render(
      <TaskBoard
        cards={f.cards}
        columns={f.columns}
        lanes={f.lanes}
        priorities={f.priorities}
        layout="lanes"
        format="mobile"
      />,
    );
    expect(mobile()).toBeTruthy();
    expect(document.querySelector("[data-taskboard-columns]")).toBeNull();
    expect(document.querySelector("[data-lane-grid]")).toBeNull();
  });

  it("loading swaps in the phone-shaped skeleton", () => {
    renderMobile({ loading: true });
    expect(document.querySelector("[data-taskboard]")!.getAttribute("aria-busy")).toBe("true");
    const skeleton = document.querySelector("[data-taskboard-skeleton]");
    expect(skeleton).toBeTruthy();
    expect(skeleton!.querySelectorAll(".rounded-full").length).toBeGreaterThanOrEqual(3);
    expect(cards()).toHaveLength(0);
  });

  it("the ladder rungs are the shared ones", () => {
    expect(TASKBOARD_FORMATS).toEqual(["desktop", "tablet", "mobile"]);
  });

  // The byte-identity idiom: a rung that claims to share the desktop
  // composition must wear it identically to the explicit twin — class lists
  // and widths of the parts that carry the rung's density, taken from the
  // same fixture (instance ids differ between renders; classes must not).
  const fingerprint = () => {
    const root = document.querySelector("[data-taskboard-columns]");
    const col = document.querySelector("[data-column-id]");
    const card = document.querySelector("[data-card-id]");
    return [root?.className, col?.className, col?.getAttribute("style"), card?.className];
  };
  it("desktop is the untouched board; tablet is it at sm density", () => {
    const plain = render(
      <TaskBoard cards={roadmap.cards} columns={roadmap.columns} priorities={roadmap.priorities} />,
    );
    const baseline = fingerprint();
    plain.unmount();
    render(
      <TaskBoard cards={roadmap.cards} columns={roadmap.columns} priorities={roadmap.priorities} format="desktop" />,
    );
    expect(fingerprint()).toEqual(baseline);
  });

  it("the tablet rung is the board at sm density", () => {
    const pinned = render(
      <TaskBoard cards={roadmap.cards} columns={roadmap.columns} priorities={roadmap.priorities} size="sm" />,
    );
    const baseline = fingerprint();
    pinned.unmount();
    render(
      <TaskBoard cards={roadmap.cards} columns={roadmap.columns} priorities={roadmap.priorities} format="tablet" />,
    );
    expect(fingerprint()).toEqual(baseline);
    expect(document.querySelector("[data-taskboard-columns]")).toBeTruthy();
  });
});
