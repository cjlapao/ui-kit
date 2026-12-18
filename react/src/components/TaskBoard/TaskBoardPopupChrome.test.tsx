import { describe, it, expect, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import {
  TaskBoard,
  sampleTaskBoard,
  type TaskBoardCard,
  type TaskBoardColumn,
  type TaskBoardProps,
} from "./index";

/*
 * The card's two popups — the priority picker and the links popover — wear
 * the board: each chrome knob resolves override → board → its component's
 * own default. Panel stamps the resolved tone and variant as data attributes
 * (and Popover its own), so "what is this popup wearing" is observable
 * without scraping class soup. The invariants: a default board changes
 * nothing (the kit's own popup look survives), a toned board dresses both
 * popups, an override dresses one without touching the other, chrome never
 * breaks behavior, and a plain board has no chrome to lend.
 */

const roadmap = sampleTaskBoard.roadmap();
const columns = roadmap.columns as TaskBoardColumn[];

const CARDS: TaskBoardCard[] = [
  { id: "k1", column: "ideas", title: "Alpha", priority: "p2" },
  { id: "k2", column: "ideas", title: "Beta", priority: "p4" },
];

function renderBoard(props: Partial<TaskBoardProps> = {}) {
  return render(
    <TaskBoard
      cards={CARDS}
      columns={columns}
      onCardsChange={() => {}}
      title="Chrome board"
      renderCardLinks={() => <b>body</b>}
      {...props}
    />,
  );
}

const openMenu = () => {
  fireEvent.click(document.querySelector("[data-card-priority]") as HTMLElement);
  return document.querySelector('[role="menu"]') as HTMLElement;
};
const openPopover = () => {
  fireEvent.click(document.querySelector('[aria-label="Links"]') as HTMLElement);
  return document.querySelector('[role="dialog"]') as HTMLElement;
};
const surfaceOf = (el: Element) => el.closest("[data-tone]") ?? el;
const attr = (el: Element | null, name: string) => el?.getAttribute(name) ?? null;

describe("the popups wear the board", () => {
  it("leaves both popups at the kit's own defaults on a default board", () => {
    renderBoard();
    const menu = openMenu();
    expect(attr(surfaceOf(menu), "data-tone")).toBe("none");
    expect(attr(surfaceOf(menu), "data-variant")).toBe("outlined");
    const popover = openPopover();
    expect(attr(popover, "data-tone")).toBe("none");
    expect(attr(popover, "data-variant")).toBe("elevated");
  });

  it("dresses both popups in a toned board's tone", () => {
    renderBoard({ tone: "emerald" });
    expect(attr(surfaceOf(openMenu()), "data-tone")).toBe("emerald");
    expect(attr(openPopover(), "data-tone")).toBe("emerald");
  });

  it("follows the board's variant into both popups", () => {
    renderBoard({ variant: "subtle" });
    expect(attr(surfaceOf(openMenu()), "data-variant")).toBe("subtle");
    expect(attr(openPopover(), "data-variant")).toBe("subtle");
  });

  it("lends a plain board no chrome — the popups keep their own variants", () => {
    renderBoard({ variant: "plain" });
    expect(attr(surfaceOf(openMenu()), "data-variant")).toBe("outlined");
    expect(attr(openPopover(), "data-variant")).toBe("elevated");
  });

  it("carries the board's size into the picker's rows", () => {
    renderBoard({ size: "xs" });
    const row = openMenu().querySelector("[data-menu-action]") as HTMLElement;
    expect(row.className).toContain("text-xs");
  });

  it("lets the popup's own knobs beat the board, each popup separately", () => {
    renderBoard({
      tone: "emerald",
      priorityMenuProps: { tone: "amber" },
      linksPopoverProps: { variant: "outlined", arrow: false },
    });
    expect(attr(surfaceOf(openMenu()), "data-tone")).toBe("amber");
    const popover = openPopover();
    expect(attr(popover, "data-tone")).toBe("emerald"); // still follows the board
    expect(attr(popover, "data-variant")).toBe("outlined"); // but this knob was overridden
  });

  it("cannot break the picker with chrome — the write survives the wardrobe", () => {
    const onCardsChange = vi.fn();
    renderBoard({
      tone: "emerald",
      variant: "subtle",
      priorityMenuProps: { tone: "amber", washSelected: true },
      onCardsChange,
    });
    const menu = openMenu();
    const rows = Array.from(menu.querySelectorAll<HTMLElement>("[data-menu-action]"));
    fireEvent.click(rows.find((r) => r.textContent === "P5")!);
    expect(onCardsChange).toHaveBeenCalledTimes(1);
    const [next, move] = onCardsChange.mock.calls[0];
    expect(next.find((c: TaskBoardCard) => c.id === "k1").priority).toBe("p5");
    expect(move.from).toEqual(move.to);
  });
});
