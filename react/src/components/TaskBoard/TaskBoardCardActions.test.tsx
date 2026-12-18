import { describe, it, expect, vi } from "vitest";
import { render, fireEvent, act } from "@testing-library/react";
import {
  TaskBoard,
  sampleTaskBoard,
  type TaskBoardCard,
  type TaskBoardProps,
} from "./index";
import type { TaskBoardCollabEvent, TaskBoardTransport } from "./index";

/*
 * The actions row is shell, not body: it lives beside the role="button" card,
 * so the suppression claims here are structural — the handlers under test
 * (open, select, grab) never see an action's events, because the action's
 * events never pass through the element they are wired to.
 */

const roadmap = sampleTaskBoard.roadmap();

const shell = (id: string) => document.querySelector(`[data-card-id="${id}"]`)!.closest("[data-card-shell]") as HTMLElement;
const row = (id: string) => shell(id).querySelector("[data-card-actions]");
const action = (id: string, actionId: string) =>
  row(id)!.querySelector(`[data-card-action="${actionId}"]`) as HTMLElement;

function renderBoard(props: Partial<TaskBoardProps> = {}) {
  return render(
    <TaskBoard cards={roadmap.cards} columns={roadmap.columns} onCardsChange={() => {}} title="Board" {...props} />,
  );
}

describe("TaskBoard — cardActions", () => {
  it("no callback and an empty list render no row", () => {
    renderBoard();
    expect(document.querySelector("[data-card-actions]")).toBeNull();
    renderBoard({ cardActions: () => [] });
    expect(document.querySelector("[data-card-actions]")).toBeNull();
  });

  it("one row per card with actions, buttons named by their labels", () => {
    renderBoard({
      cardActions: (card) => (card.column === "ideas" ? [{ id: "archive", label: "Archive" }] : undefined),
    });
    expect(document.querySelectorAll("[data-card-actions]")).toHaveLength(
      roadmap.cards.filter((c) => c.column === "ideas").length,
    );
    expect(document.querySelector('[data-bucket="blocked::"] [data-card-actions]')).toBeNull();
    expect(action("r1", "archive").textContent).toBe("Archive");
  });

  it("an icon action is the kit's ExpandableButton — quiet, named and labelled by the label; danger paints red", () => {
    renderBoard({
      cardActions: () => [
        { id: "clone", label: "Duplicate", icon: "Clone" },
        { id: "archive", label: "Archive", icon: "Archive", danger: true },
      ],
    });
    const dup = action("r1", "clone");
    const archive = action("r1", "archive");
    expect(dup.tagName).toBe("BUTTON");
    // The quiet row paint the old IconButton wore: the kit's ghost default,
    // not the component's own louder defaults.
    expect(dup.getAttribute("data-variant")).toBe("ghost");
    expect(dup.getAttribute("data-color")).toBe("blue");
    expect(archive.getAttribute("data-color")).toBe("red");
    expect(dup.querySelector("svg")).toBeTruthy();
    expect(dup.getAttribute("aria-label")).toBe("Duplicate");
    // The styled tooltip is gone — the reveal is the affordance — and the
    // component's synthesized native title is suppressed so it cannot pop up
    // seconds later repeating the label that just sprang out.
    expect(dup.getAttribute("title") ?? "").toBe("");
    // The label is real text in the DOM (the collapsed track and the pinned
    // measuring pair), so the reveal has something to spring out.
    expect(dup.textContent).toContain("Duplicate");
  });

  it("the default row carries no justify class", () => {
    renderBoard({ cardActions: () => [{ id: "x", label: "X" }] });
    // Byte-identical to the row's own class string — nothing hugs any side.
    expect(row("r1")!.className).not.toMatch(/justify-/);
  });

  it("cardActionsAlign=\"end\" hugs every row to the reading end", () => {
    renderBoard({ cardActions: () => [{ id: "x", label: "X" }], cardActionsAlign: "end" });
    const rows = document.querySelectorAll("[data-card-actions]");
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      expect(r.classList.contains("justify-end")).toBe(true);
    }
  });

  it("the row pins its width so a reveal never resizes the card", () => {
    renderBoard({
      cardActions: () => [
        { id: "clone", label: "Duplicate", icon: "Clone" },
        { id: "x", label: "X" },
      ],
    });
    const r = row("r1") as HTMLElement;
    expect(r.getAttribute("data-actions-width")).toBe("stable");
    // The reserve hook's pinned box: the pool of resting width plus widest
    // single reveal, applied to the row itself.
    expect(r.getAttribute("style") ?? "").toContain("--ca-pool");
  });

  it("disabled actions stay visible and refuse the click", () => {
    const onSelect = vi.fn();
    renderBoard({ cardActions: () => [{ id: "x", label: "X", disabled: true, onSelect }] });
    const btn = action("r1", "x");
    expect(btn.getAttribute("disabled")).not.toBeNull();
    fireEvent.click(btn);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("an action click calls onSelect with the card and fires neither open nor selection", () => {
    const onSelect = vi.fn();
    const onCardOpen = vi.fn();
    const onSelectionChange = vi.fn();
    renderBoard({ cardActions: () => [{ id: "x", label: "X", onSelect }], onCardOpen, onSelectionChange });
    fireEvent.click(action("r1", "x"));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect((onSelect.mock.calls[0] as [TaskBoardCard])[0].id).toBe("r1");
    expect(onCardOpen).not.toHaveBeenCalled();
    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  it("pressing the row never arms the drag", () => {
    renderBoard({ cardActions: () => [{ id: "x", label: "X" }] });
    fireEvent.pointerDown(row("r1")!, { clientX: 10, clientY: 10, button: 0, pointerId: 1 });
    fireEvent(window, new PointerEvent("pointermove", { clientX: 200, clientY: 200 }));
    fireEvent(window, new PointerEvent("pointermove", { clientX: 400, clientY: 200 }));
    expect(document.querySelector("[data-taskboard-clone]")).toBeNull();
    expect(document.querySelector("[data-dragging]")).toBeNull();
    fireEvent(window, new PointerEvent("pointerup", { clientX: 400, clientY: 200 }));
  });

  it("only the roving tab stop's card has tabbable actions", () => {
    renderBoard({ cardActions: () => [{ id: "x", label: "X" }] });
    // Before anything is focused the first card on screen holds the tab stop.
    expect(action("r1", "x").getAttribute("tabindex")).toBe("0");
    expect(action("r5", "x").getAttribute("tabindex")).toBe("-1");
    // Focusing another card moves the row tab stops with it.
    fireEvent.focus(document.querySelector('[data-card-id="r5"]')!);
    expect(action("r1", "x").getAttribute("tabindex")).toBe("-1");
    expect(action("r5", "x").getAttribute("tabindex")).toBe("0");
  });

  it("Space on a focused action button reaches no grab handler", () => {
    renderBoard({ cardActions: () => [{ id: "x", label: "X" }] });
    const btn = action("r1", "x");
    btn.focus();
    fireEvent.keyDown(btn, { key: " " });
    expect(document.querySelector("[data-grabbed]")).toBeNull();
  });

  it("a peer's hold disables the row; a locked card's row stays live", () => {
    const handlers = new Set<(e: TaskBoardCollabEvent) => void>();
    const transport: TaskBoardTransport = {
      publish: () => {},
      subscribe: (h) => {
        handlers.add(h);
        return () => handlers.delete(h);
      },
    };
    const emit = (e: unknown) =>
      act(() => {
        for (const h of handlers) h(e as TaskBoardCollabEvent);
      });
    renderBoard({
      transport,
      currentUser: { id: "me", name: "Me" },
      cardActions: () => [{ id: "x", label: "X" }],
    });
    emit({ type: "presence", user: { id: "ben", name: "Ben Ito" }, at: Date.now() });
    emit({ type: "grab", userId: "ben", cardId: "r1", at: Date.now() });
    expect(action("r1", "x").getAttribute("disabled")).not.toBeNull();
    expect(action("r5", "x").getAttribute("disabled")).toBeNull();

    const locked = roadmap.cards.map((c) => (c.id === "r5" ? { ...c, locked: true } : c));
    renderBoard({ cards: locked, cardActions: () => [{ id: "x", label: "X" }] });
    expect(action("r5", "x").getAttribute("disabled")).toBeNull();
  });

  it("renderCard bodies still get the board's row", () => {
    renderBoard({
      renderCard: (card) => <b>custom {card.id}</b>,
      cardActions: () => [{ id: "x", label: "X" }],
    });
    expect(document.querySelector('[data-card-id="r1"]')!.textContent).toBe("custom r1");
    expect(row("r1")!.querySelector('[data-card-action="x"]')).toBeTruthy();
  });

  it("compact cards get the row too", () => {
    const f = sampleTaskBoard.fieldOps();
    render(
      <TaskBoard
        cards={f.cards}
        columns={f.columns}
        cardLayout="compact"
        cardActions={() => [{ id: "x", label: "X" }]}
      />,
    );
    expect(row("f1")!.querySelector('[data-card-action="x"]')).toBeTruthy();
  });
});
