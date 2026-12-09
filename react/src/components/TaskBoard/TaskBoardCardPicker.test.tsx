import { describe, it, expect, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import {
  TaskBoard,
  sampleTaskBoard,
  DEFAULT_TASKBOARD_PRIORITIES,
  type TaskBoardCard,
  type TaskBoardColumn,
  type TaskBoardProps,
  type TaskBoardPriority,
} from "./index";

/*
 * The meta row grew two interactive members: the priority chip, which is a
 * Menu trigger writing through the board's own `onCardsChange`, and the links
 * popover, whose body is the app's. They live INSIDE the role="button" body —
 * the documented exception — so the heart of this file is containment: an
 * opened picker or popover never opens the card, and the board's roving tab
 * stop still decides which card's controls take part in the tab order.
 */

const roadmap = sampleTaskBoard.roadmap();
const columns = roadmap.columns as TaskBoardColumn[];

const CARDS: TaskBoardCard[] = [
  { id: "k1", column: "ideas", title: "Alpha", priority: "p2", assignees: [{ id: "u1", name: "Ada" }] },
  { id: "k2", column: "ideas", title: "Beta", priority: "p4" },
];

function renderBoard(props: Partial<TaskBoardProps> = {}) {
  return render(
    <TaskBoard
      cards={CARDS}
      columns={columns}
      onCardsChange={() => {}}
      title="Picker board"
      {...props}
    />,
  );
}

const shell = (id: string) =>
  document.querySelector(`[data-card-id="${id}"]`)!.closest("[data-card-shell]") as HTMLElement;
const chip = (id: string) => shell(id).querySelector("[data-card-priority]") as HTMLElement;
const linksTrigger = (id: string) =>
  shell(id).querySelector('[aria-label="Links"]') as HTMLElement;
/** Menu rows and popover bodies portal to the page, not the card. */
const menuRows = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="menu"] [data-menu-action]'));

describe("TaskBoard — priority picker", () => {
  it("omitting priorities gives the built-in six, index 0 highest", () => {
    expect(DEFAULT_TASKBOARD_PRIORITIES.map((p) => p.label)).toEqual(["P0", "P1", "P2", "P3", "P4", "P5"]);
    renderBoard();
    // "P4" resolves against the built-in set now — the chip shows where it
    // once rendered nothing.
    expect(chip("k2").tagName).toBe("BUTTON");
    expect(chip("k2").textContent).toContain("P4");
    expect(chip("k2").className).toContain("bg-blue-100");
  });

  it("the picker lists the vocabulary in array order and checks the card's own", () => {
    const priorities: TaskBoardPriority[] = [
      { id: "hot", label: "Hot", color: "rose", icon: "Star" },
      { id: "warm", label: "Warm", color: "amber" },
      { id: "cold", label: "Cold", color: "blue" },
    ];
    renderBoard({
      cards: [{ id: "k1", column: "ideas", title: "Alpha", priority: "warm" }],
      priorities,
    });
    fireEvent.click(chip("k1"));
    const rows = menuRows();
    expect(rows.map((r) => r.textContent)).toEqual(["Hot", "Warm", "Cold"]);
    expect(rows[1].getAttribute("aria-checked")).toBe("true");
    expect(rows[0].getAttribute("aria-checked")).toBeNull();
    // The priority's icon rides the chip, not just the row.
    expect(chip("k1").querySelector("svg")).toBeTruthy();
  });

  it("picking writes through onCardsChange with a zero-distance move", () => {
    const onCardsChange = vi.fn();
    renderBoard({ onCardsChange });
    fireEvent.click(chip("k1"));
    fireEvent.click(menuRows().find((r) => r.textContent === "P5")!);
    expect(onCardsChange).toHaveBeenCalledTimes(1);
    const [next, move] = onCardsChange.mock.calls[0];
    expect(next.find((c: TaskBoardCard) => c.id === "k1").priority).toBe("p5");
    expect(next.find((c: TaskBoardCard) => c.id === "k2").priority).toBe("p4");
    expect(move).toEqual({
      cardId: "k1",
      from: { column: "ideas", lane: null, index: 0 },
      to: { column: "ideas", lane: null, index: 0 },
    });
  });

  it("a read-only board still opens the picker and changes nothing", () => {
    expect(() => {
      renderBoard({ onCardsChange: undefined });
      fireEvent.click(chip("k1"));
      expect(menuRows().length).toBeGreaterThan(0);
      fireEvent.click(menuRows().find((r) => r.textContent === "P5")!);
    }).not.toThrow();
    expect(chip("k1").textContent).toContain("P2");
  });

  it("opening or picking never opens the card", () => {
    const onCardOpen = vi.fn();
    renderBoard({ onCardOpen });
    fireEvent.click(chip("k1"));
    fireEvent.click(menuRows().find((r) => r.textContent === "P0")!);
    expect(onCardOpen).not.toHaveBeenCalled();
  });

  it("the chip follows the board's roving tab stop", () => {
    renderBoard();
    expect(chip("k1").getAttribute("tabindex")).toBe("0");
    expect(chip("k2").getAttribute("tabindex")).toBe("-1");
    fireEvent.focus(document.querySelector('[data-card-id="k2"]')!);
    expect(chip("k1").getAttribute("tabindex")).toBe("-1");
    expect(chip("k2").getAttribute("tabindex")).toBe("0");
  });

  it("the compact layout wears the same picker", () => {
    renderBoard({
      cardLayout: "compact",
      cards: [{ id: "k1", column: "ideas", title: "Alpha", priority: "p2" }],
    });
    expect(chip("k1").tagName).toBe("BUTTON");
    fireEvent.click(chip("k1"));
    expect(menuRows().length).toBeGreaterThan(0);
  });
});

describe("TaskBoard — links popover", () => {
  it("no body for a card, no trigger", () => {
    renderBoard({ renderCardLinks: (card) => (card.id === "k1" ? <b>body-{card.id}</b> : undefined) });
    expect(linksTrigger("k1")).toBeTruthy();
    expect(linksTrigger("k2")).toBeNull();
  });

  it("the trigger opens the app's own body, and clicking inside never opens the card", () => {
    const onCardOpen = vi.fn();
    renderBoard({
      renderCardLinks: (card) => <b>body-{card.id}</b>,
      onCardOpen,
    });
    fireEvent.click(linksTrigger("k1"));
    const body = Array.from(document.querySelectorAll("b")).find((el) => el.textContent === "body-k1");
    expect(body).toBeTruthy();
    fireEvent.click(body!);
    fireEvent.click(linksTrigger("k1")); // close again
    expect(onCardOpen).not.toHaveBeenCalled();
  });

  it("the trigger follows the roving tab stop", () => {
    renderBoard({ renderCardLinks: () => <i>x</i> });
    expect(linksTrigger("k1").getAttribute("tabindex")).toBe("0");
    expect(linksTrigger("k2").getAttribute("tabindex")).toBe("-1");
  });

  it("the compact layout carries the trigger too", () => {
    renderBoard({
      cardLayout: "compact",
      cards: [{ id: "k1", column: "ideas", title: "Alpha" }],
      renderCardLinks: () => <i>x</i>,
    });
    expect(linksTrigger("k1")).toBeTruthy();
  });
});

describe("TaskBoard — assignee alignment", () => {
  it("the detailed layout pulls the avatar strip onto the labels' baseline", () => {
    // The sm group seats 24px circles in a 36px viewport — 6px of pad below
    // each circle. The strip carries exactly that pull, and only on the
    // detailed card: the compact one keeps the strip in the title row.
    renderBoard();
    expect(shell("k1").querySelector("[data-card-avatars]")!.className).toContain("-mb-1.5");
  });

  it("the compact layout leaves the strip alone", () => {
    renderBoard({ cardLayout: "compact" });
    expect(shell("k1").querySelector("[data-card-avatars]")!.className).not.toContain("-mb-1.5");
  });
});
